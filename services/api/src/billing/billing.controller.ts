import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';
import { getStripe } from './stripe';

const CreateCheckoutSchema = z.object({
  priceId: z.string().min(3),
});

@Controller('billing')
export class BillingController {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(JwtAuthGuard)
  @Post('stripe/create-checkout')
  async createCheckout(@Req() req: Request, @Body() body: unknown) {
    const user = req.user as any;
    const input = CreateCheckoutSchema.parse(body);
    const stripe = getStripe();

    const dbUser = await this.prisma.user.findUnique({ where: { id: user.sub } });
    if (!dbUser) throw new Error('User not found');
    if (dbUser.role !== 'man') throw new Error('Only men can subscribe');

    let customerId = dbUser.stripeCustomerId ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: dbUser.email });
      customerId = customer.id;
      await this.prisma.user.update({
        where: { id: dbUser.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: input.priceId, quantity: 1 }],
      success_url: process.env.STRIPE_SUCCESS_URL ?? 'http://localhost:3000',
      cancel_url: process.env.STRIPE_CANCEL_URL ?? 'http://localhost:3000',
    });

    return { url: session.url };
  }
}

