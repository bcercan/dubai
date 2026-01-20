import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';

const ReportSchema = z.object({
  reportedUserId: z.string().uuid(),
  reason: z.string().min(2).max(200),
});

const BlockSchema = z.object({
  blockedUserId: z.string().uuid(),
});

@Controller('safety')
export class ReportingController {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(JwtAuthGuard)
  @Post('report')
  async report(@Req() req: Request, @Body() body: unknown) {
    const user = req.user as any;
    const input = ReportSchema.parse(body);
    await this.prisma.report.create({
      data: {
        reporterId: user.sub,
        reportedId: input.reportedUserId,
        reason: input.reason,
      },
    });
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Post('block')
  async block(@Req() req: Request, @Body() body: unknown) {
    const user = req.user as any;
    const input = BlockSchema.parse(body);
    await this.prisma.block.create({
      data: {
        blockerId: user.sub,
        blockedId: input.blockedUserId,
      },
    });
    return { success: true };
  }
}

