import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';
import bodyParser from 'body-parser';
import helmet from 'helmet';
import { ConfigService } from '@nestjs/config';
import * as Sentry from '@sentry/node';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const config = app.get(ConfigService);

  const sentryDsn = config.get<string>('SENTRY_DSN');
  if (sentryDsn) {
    Sentry.init({
      dsn: sentryDsn,
      environment: config.get<string>('NODE_ENV', 'development'),
    });
  }

  app.enableCors({
    origin: true,
    credentials: true,
  });
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  // Stripe webhook needs raw body for signature verification
  app.use(
    '/billing/stripe/webhook',
    bodyParser.raw({ type: '*/*' }),
    (req: any, _res: any, next: any) => {
      req.rawBody = req.body;
      next();
    },
  );
  // Default parsers
  app.use(bodyParser.json({ limit: '2mb' }));
  app.use(bodyParser.urlencoded({ extended: true }));

  const prisma = app.get(PrismaService);
  await prisma.enableShutdownHooks(app);
  await app.listen(process.env.PORT ?? 8000);
}
bootstrap();
