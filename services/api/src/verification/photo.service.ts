import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'node:crypto';

const bucket = process.env.MINIO_BUCKET ?? 'dubaimatcher';

function s3Client() {
  const endpoint = process.env.MINIO_ENDPOINT;
  const accessKeyId = process.env.MINIO_ACCESS_KEY;
  const secretAccessKey = process.env.MINIO_SECRET_KEY;
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error('Missing MINIO_* env');
  }

  return new S3Client({
    region: 'us-east-1',
    endpoint: `http://${endpoint}`,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });
}

@Injectable()
export class PhotoVerificationService {
  constructor(private readonly prisma: PrismaService) {}

  async createSelfieUpload(userId: string, contentType: string) {
    if (!['image/jpeg', 'image/png'].includes(contentType)) {
      throw new BadRequestException('Unsupported content type');
    }

    const key = `photo-verification/${userId}/${crypto.randomUUID()}.jpg`;
    const client = s3Client();

    const url = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: 60 * 10 },
    );

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        photoVerificationStatus: 'pending',
        photoVerificationKey: key,
      },
    });

    return { uploadUrl: url, objectKey: key };
  }

  async getMyBadges(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return {
      smsVerified: !!user?.smsVerifiedAt,
      photoVerified: user?.photoVerificationStatus === 'approved',
      photoStatus: user?.photoVerificationStatus ?? 'none',
    };
  }

  async adminReview(userId: string, status: 'approved' | 'rejected') {
    const now = new Date();
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        photoVerificationStatus: status,
        photoVerifiedAt: status === 'approved' ? now : null,
      },
    });
  }

  async adminQueue(limit = 50) {
    const users = await this.prisma.user.findMany({
      where: {
        role: 'woman',
        photoVerificationStatus: 'pending',
        photoVerificationKey: { not: null },
      },
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: { profile: true },
    });

    const client = s3Client();
    const items = await Promise.all(
      users.map(async (u) => {
        const key = u.photoVerificationKey!;
        const viewUrl = await getSignedUrl(
          client,
          new GetObjectCommand({ Bucket: bucket, Key: key }),
          { expiresIn: 60 * 10 },
        );
        return {
          user: {
            id: u.id,
            email: u.email,
            phone: u.phone,
            smsVerifiedAt: u.smsVerifiedAt,
            photoStatus: u.photoVerificationStatus,
            photoKey: key,
            viewUrl,
          },
          profile: u.profile,
        };
      }),
    );

    return items;
  }
}

