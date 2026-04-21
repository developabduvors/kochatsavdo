import { NextApiRequest, NextApiResponse } from 'next';
import { getBot } from '../../backend/services/telegramBot';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const bot = getBot();
    if (bot) {
      // Use processUpdate to handle the webhook payload from Telegram
      bot.processUpdate(req.body);
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Telegram Webhook error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
