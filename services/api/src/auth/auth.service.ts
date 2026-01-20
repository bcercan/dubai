import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

function hashCode(code: string) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function generateNumericCode(length = 6) {
  const max = 10 ** length;
  const code = crypto.randomInt(0, max).toString().padStart(length, '0');
  return code;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async requestOtp(email: string) {
    const ttlSeconds = Number(this.config.get('OTP_TTL_SECONDS', '600'));
    const code = generateNumericCode(6);
    const codeHash = hashCode(code);
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    await this.prisma.authOtp.create({
      data: {
        email,
        codeHash,
        expiresAt,
      },
    });

    // TODO: production: send email/sms via provider. For now, log in server.
    // eslint-disable-next-line no-console
    console.log(`[auth] OTP for ${email}: ${code} (expires ${expiresAt.toISOString()})`);
  }

  async verifyOtp(email: string, code: string) {
    const now = new Date();
    const otp = await this.prisma.authOtp.findFirst({
      where: {
        email,
        consumedAt: null,
        expiresAt: { gt: now },
        codeHash: hashCode(code),
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new UnauthorizedException('Invalid or expired code');
    }

    await this.prisma.authOtp.update({
      where: { id: otp.id },
      data: { consumedAt: now },
    });

    const user = await this.prisma.user.upsert({
      where: { email },
      update: {},
      create: { email },
    });

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
      locale: user.locale,
    });

    return {
      user: { id: user.id, email: user.email, role: user.role, locale: user.locale },
      accessToken,
    };
  }
}

