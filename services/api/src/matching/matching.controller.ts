import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { MatchingService } from './matching.service';

const SwipeSchema = z.object({
  toUserId: z.string().uuid(),
  decision: z.enum(['like', 'pass']),
});

const WeightsSchema = z.object({
  sameCountry: z.number().min(0).max(5).optional(),
  sharedLanguage: z.number().min(0).max(5).optional(),
  kycApprovedBoost: z.number().min(0).max(5).optional(),
});

@Controller('matching')
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}

  @UseGuards(JwtAuthGuard)
  @Get('discovery')
  async discovery(@Req() req: Request, @Query('limit') limitRaw?: string) {
    const user = req.user as any;
    const limit = limitRaw ? Math.min(50, Math.max(1, Number(limitRaw))) : 20;
    const items = await this.matching.discovery(user.sub, limit);
    return { items };
  }

  @UseGuards(JwtAuthGuard)
  @Get('matches')
  async matches(@Req() req: Request) {
    const user = req.user as any;
    const items = await this.matching.listMatches(user.sub);
    return { items };
  }

  @UseGuards(JwtAuthGuard)
  @Post('swipe')
  async swipe(@Req() req: Request, @Body() body: unknown) {
    const user = req.user as any;
    const input = SwipeSchema.parse(body);
    return await this.matching.swipe(user.sub, input.toUserId, input.decision);
  }

  // Admin: manage match weights
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin/weights')
  async getWeights() {
    const weights = await this.matching.getWeightsSetting();
    return { weights };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post('admin/weights')
  async setWeights(@Body() body: unknown) {
    const input = WeightsSchema.parse(body);
    await this.matching.setWeights(input);
    return { success: true };
  }
}

