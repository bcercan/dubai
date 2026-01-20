import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertMyProfile(userId: string, data: {
    displayName: string;
    birthDate: Date;
    country: string;
    city?: string | null;
    bio?: string | null;
    languages: string[];
  }) {
    const age = Math.floor((Date.now() - data.birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
    if (age < 18) throw new BadRequestException('Must be 18+');

    return this.prisma.profile.upsert({
      where: { userId },
      update: {
        displayName: data.displayName,
        birthDate: data.birthDate,
        country: data.country,
        city: data.city ?? null,
        bio: data.bio ?? null,
        languages: data.languages,
      },
      create: {
        userId,
        displayName: data.displayName,
        birthDate: data.birthDate,
        country: data.country,
        city: data.city ?? null,
        bio: data.bio ?? null,
        languages: data.languages,
      },
    });
  }

  async getProfileByUserId(userId: string) {
    return this.prisma.profile.findUnique({ where: { userId } });
  }
}

