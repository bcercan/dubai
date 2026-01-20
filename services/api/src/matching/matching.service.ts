import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type MatchWeights = {
  sameCountry: number;
  sharedLanguage: number;
  kycApprovedBoost: number;
};

const DEFAULT_WEIGHTS: MatchWeights = {
  sameCountry: 0.1,
  sharedLanguage: 0.15,
  kycApprovedBoost: 0.2,
};

@Injectable()
export class MatchingService {
  constructor(private readonly prisma: PrismaService) {}

  private async getWeights(): Promise<MatchWeights> {
    const row = await this.prisma.appSetting.findUnique({ where: { key: 'match_weights_v1' } });
    if (!row) return DEFAULT_WEIGHTS;
    try {
      return { ...DEFAULT_WEIGHTS, ...(JSON.parse(row.valueJson) as Partial<MatchWeights>) };
    } catch {
      return DEFAULT_WEIGHTS;
    }
  }

  async discovery(userId: string, limit = 20) {
    const me = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!me) return [];
    const targetRole = me.role === 'man' ? 'woman' : 'man';

    // Show only women with approved KYC (business rule), men can be non-KYC.
    const targetWhere: any = {
      role: targetRole,
      NOT: { id: userId },
    };
    if (targetRole === 'woman') {
      // New rule: women must be SMS verified + Photo verified to be shown
      targetWhere.smsVerifiedAt = { not: null };
      targetWhere.photoVerificationStatus = 'approved';
    }

    // Exclude already swiped
    const swiped = await this.prisma.swipe.findMany({
      where: { fromUserId: userId },
      select: { toUserId: true },
      take: 2000,
    });
    const swipedIds = swiped.map((s) => s.toUserId);

    // Exclude blocked in both directions
    const blocks = await this.prisma.block.findMany({
      where: {
        OR: [{ blockerId: userId }, { blockedId: userId }],
      },
      take: 2000,
    });
    const blockedIds = blocks.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId));

    if (swipedIds.length > 0) {
      targetWhere.id = { notIn: swipedIds, not: userId };
    }
    if (blockedIds.length > 0) {
      targetWhere.id = targetWhere.id
        ? { ...(targetWhere.id as any), notIn: [...new Set([...(targetWhere.id.notIn ?? []), ...blockedIds])] }
        : { notIn: blockedIds, not: userId };
    }

    const candidates = await this.prisma.user.findMany({
      where: targetWhere,
      include: { profile: true },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });

    // Lightweight scoring (v1) with weights
    const weights = await this.getWeights();
    return candidates.map((c) => {
      const scoreParts: number[] = [];
      if (me.profile?.country && c.profile?.country && me.profile.country === c.profile.country) {
        scoreParts.push(weights.sameCountry);
      }
      if (me.profile?.languages && c.profile?.languages) {
        const shared = me.profile.languages.some((l) => c.profile?.languages.includes(l));
        if (shared) scoreParts.push(weights.sharedLanguage);
      }
      if (c.kycStatus === 'approved') scoreParts.push(weights.kycApprovedBoost);
      const score = scoreParts.reduce((a, b) => a + b, 0);
      return {
        user: { id: c.id, role: c.role, locale: c.locale, kycStatus: c.kycStatus },
        profile: c.profile,
        score,
        algoVer: 'v1',
      };
    });
  }

  async swipe(userId: string, toUserId: string, decision: 'like' | 'pass') {
    // Ensure deterministic pair ordering for Match unique constraint
    const [a, b] = userId < toUserId ? [userId, toUserId] : [toUserId, userId];

    const res = await this.prisma.$transaction(async (tx) => {
      await tx.swipe.upsert({
        where: { fromUserId_toUserId: { fromUserId: userId, toUserId } },
        update: { decision },
        create: { fromUserId: userId, toUserId, decision },
      });

      if (decision !== 'like') {
        return { matched: false, matchId: null as string | null };
      }

      const reverse = await tx.swipe.findUnique({
        where: { fromUserId_toUserId: { fromUserId: toUserId, toUserId: userId } },
      });

      if (!reverse || reverse.decision !== 'like') {
        return { matched: false, matchId: null as string | null };
      }

      const match = await tx.match.upsert({
        where: { userAId_userBId: { userAId: a, userBId: b } },
        update: {},
        create: { userAId: a, userBId: b, score: 0, algoVer: 'v1' },
      });

      return { matched: true, matchId: match.id };
    });

    return res;
  }

  async listMatches(userId: string) {
    const matches = await this.prisma.match.findMany({
      where: {
        OR: [{ userAId: userId }, { userBId: userId }],
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    const otherUserIds = matches.map((m) => (m.userAId === userId ? m.userBId : m.userAId));

    const blocks = await this.prisma.block.findMany({
      where: {
        OR: [
          { blockerId: userId, blockedId: { in: otherUserIds } },
          { blockedId: userId, blockerId: { in: otherUserIds } },
        ],
      },
      take: 2000,
    });
    const blockedSet = new Set(blocks.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId)));

    const others = await this.prisma.user.findMany({
      where: { id: { in: otherUserIds.filter((id) => !blockedSet.has(id)) } },
      include: { profile: true },
    });
    const otherById = new Map(others.map((u) => [u.id, u]));

    return matches.map((m) => {
      const otherId = m.userAId === userId ? m.userBId : m.userAId;
      const other = otherById.get(otherId);
      return {
        match: m,
        other: other
          ? { id: other.id, role: other.role, locale: other.locale, profile: other.profile }
          : { id: otherId, role: null, locale: null, profile: null },
      };
    });
  }

  async setWeights(weights: Partial<MatchWeights>) {
    return this.prisma.appSetting.upsert({
      where: { key: 'match_weights_v1' },
      update: { valueJson: JSON.stringify(weights) },
      create: { key: 'match_weights_v1', valueJson: JSON.stringify(weights) },
    });
  }

  async getWeightsSetting() {
    const row = await this.prisma.appSetting.findUnique({ where: { key: 'match_weights_v1' } });
    return row ? JSON.parse(row.valueJson) : DEFAULT_WEIGHTS;
  }
}

