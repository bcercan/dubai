import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';

const BootstrapSchema = z.object({
  secret: z.string().min(10),
  email: z.string().email(),
});

@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('bootstrap')
  async bootstrap(@Body() body: unknown) {
    const input = BootstrapSchema.parse(body);
    const expected = process.env.ADMIN_BOOTSTRAP_SECRET;
    if (!expected || input.secret !== expected) throw new UnauthorizedException('Invalid secret');

    const user = await this.prisma.user.upsert({
      where: { email: input.email },
      update: { role: 'admin' },
      create: { email: input.email, role: 'admin' },
    });

    return { success: true, user: { id: user.id, email: user.email, role: user.role } };
  }
}

