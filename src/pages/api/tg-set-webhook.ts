import { NextApiRequest, NextApiResponse } from 'next';
import { getBot } from '../../backend/services/telegramBot';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const bot = getBot();
    if (!bot) {
      return res.status(500).json({ error: 'Bot not initialized. Check TELEGRAM_BOT_TOKEN environment variable.' });
    }

    // Determine the host dynamically or fallback to the production URL
    const host = req.headers.host || 'kochat-v3.vercel.app';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const webhookUrl = `${protocol}://${host}/api/tg-webhook`;

    // Register the webhook URL with Telegram
    await bot.setWebHook(webhookUrl);

    return res.status(200).json({ 
      ok: true, 
      message: 'Webhook successfully set', 
      url: webhookUrl 
    });
  } catch (error: any) {
    console.error('Set Webhook error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}
