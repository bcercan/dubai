import { Controller, Headers, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { getStripe } from './stripe';
import Stripe from 'stripe';

@Controller('billing')
export class BillingWebhookController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('stripe/webhook')
  async webhook(@Req() req: Request, @Headers('stripe-signature') sig?: string) {
    const stripe = getStripe();
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new Error('Missing STRIPE_WEBHOOK_SECRET');
    if (!sig) throw new Error('Missing stripe-signature');

    const rawBody = (req as any).rawBody as Buffer | undefined;
    if (!rawBody) throw new Error('Missing rawBody');

    let event: Stripe.Event;
    event = stripe.webhooks.constructEvent(rawBody, sig, secret);

    if (event.type === 'customer.subscription.created' || event.type === 'customer.subscription.updated') {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = sub.customer as string;
      const status = sub.status;

      await this.prisma.user.updateMany({
        where: { stripeCustomerId: customerId },
        data: {
          stripeSubId: sub.id,
          subscriptionStatus: status,
        },
      });
    }

    if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = sub.customer as string;
      await this.prisma.user.updateMany({
        where: { stripeCustomerId: customerId },
        data: {
          subscriptionStatus: 'canceled',
        },
      });
    }

    return { received: true };
  }
}

