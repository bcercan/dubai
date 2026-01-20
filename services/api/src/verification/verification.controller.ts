import { Body, Controller, Get, Post, UseGuards, Req } from '@nestjs/common';
import { z } from 'zod';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SmsService } from './sms.service';
import { PhotoVerificationService } from './photo.service';

const RequestSmsSchema = z.object({
  phone: z.string().min(8).max(20),
});

const VerifySmsSchema = z.object({
  phone: z.string().min(8).max(20),
  code: z.string().min(4).max(12),
});

const CreateUploadSchema = z.object({
  contentType: z.enum(['image/jpeg', 'image/png']),
});

const AdminReviewSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(['approved', 'rejected']),
});

@Controller('verification')
export class VerificationController {
  constructor(
    private readonly sms: SmsService,
    private readonly photo: PhotoVerificationService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('me/badges')
  async badges(@Req() req: Request) {
    const user = req.user as any;
    return await this.photo.getMyBadges(user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('sms/request')
  async requestSms(@Body() body: unknown) {
    const input = RequestSmsSchema.parse(body);
    await this.sms.requestSmsOtp(input.phone);
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Post('sms/verify')
  async verifySms(@Req() req: Request, @Body() body: unknown) {
    const user = req.user as any;
    const input = VerifySmsSchema.parse(body);
    const result = await this.sms.verifySmsOtp(user.sub, input.phone, input.code);
    return { success: true, user: { id: result.user.id, phone: result.user.phone }, accessToken: result.accessToken };
  }

  @UseGuards(JwtAuthGuard)
  @Post('photo/upload-url')
  async createUpload(@Req() req: Request, @Body() body: unknown) {
    const user = req.user as any;
    const input = CreateUploadSchema.parse(body);
    return await this.photo.createSelfieUpload(user.sub, input.contentType);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post('admin/photo-review')
  async adminReview(@Body() body: unknown) {
    const input = AdminReviewSchema.parse(body);
    await this.photo.adminReview(input.userId, input.status);
    return { success: true };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin/photo-queue')
  async adminQueue() {
    const items = await this.photo.adminQueue(100);
    return { items };
  }
}

