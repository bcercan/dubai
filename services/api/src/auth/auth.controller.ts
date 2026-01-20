import { Body, Controller, Post } from '@nestjs/common';
import { z } from 'zod';
import { AuthService } from './auth.service';

const RequestOtpSchema = z.object({
  email: z.string().email(),
});

const VerifyOtpSchema = z.object({
  email: z.string().email(),
  code: z.string().min(4).max(12),
});

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('request-otp')
  async requestOtp(@Body() body: unknown) {
    const input = RequestOtpSchema.parse(body);
    await this.auth.requestOtp(input.email);
    return { success: true };
  }

  @Post('verify-otp')
  async verifyOtp(@Body() body: unknown) {
    const input = VerifyOtpSchema.parse(body);
    const result = await this.auth.verifyOtp(input.email, input.code);
    return { success: true, ...result };
  }
}

