import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { translateQueue } from '../queue/queue';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertUserInMatch(userId: string, matchId: string) {
    const match = await this.prisma.match.findUnique({ where: { id: matchId } });
    if (!match) throw new ForbiddenException('Match not found');
    if (match.userAId !== userId && match.userBId !== userId) {
      throw new ForbiddenException('Not allowed');
    }

    const otherUserId = match.userAId === userId ? match.userBId : match.userAId;
    const block = await this.prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: otherUserId },
          { blockerId: otherUserId, blockedId: userId },
        ],
      },
    });
    if (block) throw new ForbiddenException('Blocked');

    return match;
  }

  async listMessages(userId: string, matchId: string, limit = 50) {
    await this.assertUserInMatch(userId, matchId);
    const messages = await this.prisma.message.findMany({
      where: { matchId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { translations: true },
    });
    return messages.reverse();
  }

  async sendMessage(userId: string, matchId: string, text: string) {
    const match = await this.assertUserInMatch(userId, matchId);
    const msg = await this.prisma.message.create({
      data: {
        matchId,
        senderId: userId,
        text,
      },
      include: { translations: true },
    });

    // Enqueue translation for the other party if locale differs.
    const otherUserId = match.userAId === userId ? match.userBId : match.userAId;
    const [sender, other] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.user.findUnique({ where: { id: otherUserId } }),
    ]);

    if (sender && other && sender.locale !== other.locale) {
      await translateQueue.add(
        'translate_message',
        {
          messageId: msg.id,
          sourceLang: sender.locale,
          targetLang: other.locale,
          text: msg.text,
        },
        { removeOnComplete: true, removeOnFail: 1000 },
      );
    }

    return msg;
  }
}

