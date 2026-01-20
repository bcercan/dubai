import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { ProfilesService } from './profiles.service';

const UpsertProfileSchema = z.object({
  displayName: z.string().min(2).max(64),
  birthDate: z.string().datetime(),
  country: z.string().min(2).max(64),
  city: z.string().min(1).max(64).optional(),
  bio: z.string().max(1000).optional(),
  languages: z.array(z.string().min(2).max(16)).max(10).default([]),
});

@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: Request) {
    const user = req.user as any;
    const profile = await this.profiles.getProfileByUserId(user.sub);
    return { profile };
  }

  @UseGuards(JwtAuthGuard)
  @Put('me')
  async upsert(@Req() req: Request, @Body() body: unknown) {
    const user = req.user as any;
    const input = UpsertProfileSchema.parse(body);
    const profile = await this.profiles.upsertMyProfile(user.sub, {
      displayName: input.displayName,
      birthDate: new Date(input.birthDate),
      country: input.country,
      city: input.city ?? null,
      bio: input.bio ?? null,
      languages: input.languages ?? [],
    });
    return { profile };
  }
}

