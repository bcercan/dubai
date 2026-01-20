/* eslint-disable no-console */
import { Worker } from 'bullmq';
import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import { connection } from './queue/queue';

const prisma = new PrismaClient();
const translateBaseUrl = process.env.TRANSLATE_BASE_URL ?? 'http://localhost:5000';

async function translate(text: string, source: string, target: string) {
  const res = await axios.post(
    `${translateBaseUrl}/translate`,
    {
      q: text,
      source,
      target,
      format: 'text',
    },
    { timeout: 20_000 },
  );
  return res.data?.translatedText as string;
}

async function main() {
  console.log('[worker] started');

  new Worker(
    'translate',
    async (job) => {
      if (job.name !== 'translate_message') return;

      const { messageId, sourceLang, targetLang, text } = job.data as {
        messageId: string;
        sourceLang: 'en' | 'ar';
        targetLang: 'en' | 'ar';
        text: string;
      };

      const translatedText = await translate(text, sourceLang, targetLang);

      await prisma.messageTranslation.upsert({
        where: { messageId_targetLang: { messageId, targetLang } },
        update: { text: translatedText, modelVer: 'libretranslate_v1' },
        create: { messageId, targetLang, text: translatedText, modelVer: 'libretranslate_v1' },
      });
    },
    { connection },
  );
}

main().catch((err) => {
  console.error('[worker] fatal', err);
  process.exit(1);
});

