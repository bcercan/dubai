import { Module } from '@nestjs/common';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';
import { ReportingController } from './reporting.controller';

@Module({
  controllers: [ModerationController, ReportingController],
  providers: [ModerationService],
})
export class ModerationModule {}

