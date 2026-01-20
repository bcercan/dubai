import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async setVerificationPolicy(policy: { womenRequireSms: boolean; womenRequirePhoto: boolean }) {
    await this.prisma.appSetting.upsert({
      where: { key: 'verification_policy_v1' },
      update: { valueJson: JSON.stringify(policy) },
      create: { key: 'verification_policy_v1', valueJson: JSON.stringify(policy) },
    });
  }

  async getVerificationPolicy() {
    const row = await this.prisma.appSetting.findUnique({ where: { key: 'verification_policy_v1' } });
    if (!row) return { womenRequireSms: true, womenRequirePhoto: true };
    try {
      return JSON.parse(row.valueJson);
    } catch {
      return { womenRequireSms: true, womenRequirePhoto: true };
    }
  }
}

