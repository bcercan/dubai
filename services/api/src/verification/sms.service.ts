import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import crypto from 'node:crypto';
import { JwtService } from '@nestjs/jwt';

function hashCode(code: string) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function generateNumericCode(length = 6) {
  const max = 10 ** length;
  return crypto.randomInt(0, max).toString().padStart(length, '0');
}

@Injectable()
export class SmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async requestSmsOtp(phone: string) {
    const code = generateNumericCode(6);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.smsOtp.create({
      data: { phone, codeHash: hashCode(code), expiresAt },
    });

    // TODO: integrate real SMS provider (Twilio/etc). For now log.
    // eslint-disable-next-line no-console
    console.log(`[auth] SMS OTP for ${phone}: ${code} (expires ${expiresAt.toISOString()})`);
  }

  async verifySmsOtp(userId: string, phone: string, code: string) {
    const now = new Date();
    const otp = await this.prisma.smsOtp.findFirst({
      where: {
        phone,
        consumedAt: null,
        expiresAt: { gt: now },
        codeHash: hashCode(code),
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) throw new UnauthorizedException('Invalid or expired code');

    await this.prisma.smsOtp.update({
      where: { id: otp.id },
      data: { consumedAt: now },
    });

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { phone, smsVerifiedAt: now },
    });

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
      locale: user.locale,
    });

    return { user, accessToken };
  }
}

