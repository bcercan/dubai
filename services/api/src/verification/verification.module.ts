import { Module } from '@nestjs/common';
import { VerificationController } from './verification.controller';
import { SmsService } from './sms.service';
import { PhotoVerificationService } from './photo.service';

@Module({
  controllers: [VerificationController],
  providers: [SmsService, PhotoVerificationService],
})
export class VerificationModule {}

