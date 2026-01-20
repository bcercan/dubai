import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { ChatService } from './chat.service';

const SendSchema = z.object({
  text: z.string().min(1).max(4000),
});

@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @UseGuards(JwtAuthGuard)
  @Get(':matchId/messages')
  async list(
    @Req() req: Request,
    @Param('matchId') matchId: string,
    @Query('limit') limitRaw?: string,
  ) {
    const user = req.user as any;
    const limit = limitRaw ? Math.min(200, Math.max(1, Number(limitRaw))) : 50;
    const messages = await this.chat.listMessages(user.sub, matchId, limit);
    return { messages };
  }

  @UseGuards(JwtAuthGuard)
  @Post(':matchId/messages')
  async send(@Req() req: Request, @Param('matchId') matchId: string, @Body() body: unknown) {
    const user = req.user as any;
    const input = SendSchema.parse(body);
    const message = await this.chat.sendMessage(user.sub, matchId, input.text);
    return { message };
  }
}

