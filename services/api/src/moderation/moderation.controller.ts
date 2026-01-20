import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ModerationService } from './moderation.service';

const PolicySchema = z.object({
  womenRequireSms: z.boolean(),
  womenRequirePhoto: z.boolean(),
});

@Controller('moderation')
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin/verification-policy')
  async getPolicy() {
    const policy = await this.moderation.getVerificationPolicy();
    return { policy };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post('admin/verification-policy')
  async setPolicy(@Body() body: unknown) {
    const policy = PolicySchema.parse(body);
    await this.moderation.setVerificationPolicy(policy);
    return { success: true };
  }
}

