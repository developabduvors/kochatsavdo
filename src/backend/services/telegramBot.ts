import TelegramBot from 'node-telegram-bot-api';
import dotenv from 'dotenv';
import prisma from '../lib/prisma';
import type { Server } from 'socket.io';

dotenv.config();

let bot: TelegramBot | null = null;
let ioInstance: Server | null = null;

export function setIO(io: Server) {
  ioInstance = io;
}

export function getBot() {
  if (!bot) initTelegramBot();
  return bot;
}

// Plant care guides in Uzbek
const careGuides: Record<string, string> = {
  'olma': `🍎 *OLMA KO'CHATI PARVARISHI*

📋 *Ekish bo'yicha qo'llanma:*
1️⃣ *Tuproq tayyorlash:* Chuqur 60x60 sm o'ra qazib, chirigan go'ng aralashtirilgan tuproq bilan to'ldiring
2️⃣ *Ekish vaqti:* Kuz (oktyabr-noyabr) yoki erta bahor (fevral-mart)
3️⃣ *Masofa:* Daraxtlar orasida 4-5 metr masofa saqlang
4️⃣ *Sug'orish:* Dastlabki 2 hafta har kuni, keyin haftada 2 marta
5️⃣ *O'g'itlash:* Bahorda azotli, kuzda fosfor-kaliyti o'g'itlar bering
6️⃣ *Kasalliklardan himoya:* Bahorning boshida fungitsid purkang

💡 *Maslahat:* Olma gruplarda changlanadi, shuning uchun kamida 2 ta turli navni eking!`,

  "yong'oq": `🥜 *YONG'OQ KO'CHATI PARVARISHI*

📋 *Ekish bo'yicha qo'llanma:*
1️⃣ *Tuproq:* Chuqur, serhosil, yaxshi drenajlangan tuproq
2️⃣ *Ekish vaqti:* Kuz oylarida (oktyabr-noyabr)
3️⃣ *O'ra:* 80x80 sm chuqurlikda qazilsin
4️⃣ *Masofa:* Daraxtlar orasida 8-10 metr bo'lishi kerak
5️⃣ *Sug'orish:* Yosh daraxtni haftada 1-2 marta, katta daraxtni oyda 2-3 marta
6️⃣ *Budash:* Dastlabki 3 yilda shakl beruvchi budash olib boring

⚠️ *Diqqat:* Yong'oq 5-7 yildan keyin hosil beradi!`,

  'olcha': `🍒 *OLCHA KO'CHATI PARVARISHI*

📋 *Ekish bo'yicha qo'llanma:*
1️⃣ *Tuproq:* Engil, qumloq aralash tuproq maqul
2️⃣ *Ekish vaqti:* Erta bahor (fevral-mart)
3️⃣ *Masofa:* 3-4 metr oraliqda eking
4️⃣ *Sug'orish:* Haftada 2-3 marta, gullash davrida ko'proq
5️⃣ *O'g'itlash:* Bahordan kuzgacha oyda bir marta mineral o'g'it
6️⃣ *Budash:* Yilda bir marta, qish oxirida quruq shoxlarni oling

💡 *Maslahat:* Olcha quyoshsevar, ochiq joylarga eking!`,

  'nok': `🍐 *NOK KO'CHATI PARVARISHI*

📋 *Ekish bo'yicha qo'llanma:*
1️⃣ *Tuproq:* Chuqur, unumdor, neytral kislotali tuproq
2️⃣ *Ekish vaqti:* Kuz yoki erta bahor
3️⃣ *O'ra:* 70x70 sm chuqurlikda
4️⃣ *Masofa:* 4-5 metr oraliqda
5️⃣ *Sug'orish:* Haftada 1-2 marta, issiq kunlarda ko'proq
6️⃣ *O'g'itlash:* Bahorda azot, kuzda fosfor-kaliy o'g'itlar
7️⃣ *Kasalliklar:* Zangdan himoya uchun mis preparatlarni purkang

💡 *Maslahat:* Nok daraxtini shamoldan himoyalangan joyga eking!`,

  'anor': `🍎 *ANOR KO'CHATI PARVARISHI*

📋 *Ekish bo'yicha qo'llanma:*  
1️⃣ *Tuproq:* Engil, qumloq, ishqoriy tuproq
2️⃣ *Ekish vaqti:* Erta bahor (mart-aprel)
3️⃣ *Masofa:* 3-4 metr oraliqda
4️⃣ *Sug'orish:* Haftada 2 marta, meva pishish davrida kamroq
5️⃣ *Qish himoyasi:* Qishda ildiz atrofini mulcha bilan yoping
6️⃣ *Budash:* Har yili 4-5 ta asosiy shox qoldiring

⚠️ *Diqqat:* Anor sovuqqa chidamsiz, -15°C dan past haroratda himoyalang!`,

  'uzum': `🍇 *UZUM KO'CHATI PARVARISHI*

📋 *Ekish bo'yicha qo'llanma:*
1️⃣ *Tuproq:* Har qanday tuproqda o'sadi, lekin qumloq aralash yaxshi
2️⃣ *Ekish vaqti:* Erta bahor yoki kuz
3️⃣ *Masofa:* 2-3 metr oraliqda, qator orasida 3 metr
4️⃣ *Sug'orish:* Haftada 1-2 marta, hosil pishayotganda kamroq
5️⃣ *Bog'lash:* Spalerga (tayanchga) bog'lang
6️⃣ *Budash:* Kuzda va erta bahorda budang

💡 *Maslahat:* Uzum quyosh va issiqlikni yaxshi ko'radi!`,

  'behi': `🍋 *BEHI KO'CHATI PARVARISHI*

📋 *Ekish bo'yicha qo'llanma:*
1️⃣ *Tuproq:* Og'ir, loyqa tuproqqa ham chidaydi
2️⃣ *Ekish vaqti:* Kuzda (oktyabr-noyabr)
3️⃣ *Masofa:* 4-5 metr oraliqda
4️⃣ *Sug'orish:* Haftada 1 marta yetarli
5️⃣ *O'g'itlash:* Bahorda organik o'g'it bering
6️⃣ *Budash:* Minimal budash, faqat quruq shoxlarni oling

💡 *Maslahat:* Behi juda chidamli daraxt, kam parvarishda ham yaxshi hosil beradi!`
};

export function initTelegramBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || token === 'YOUR_BOT_TOKEN_HERE') {
    console.log('⚠️  Telegram bot token topilmadi. Bot ishga tushmaydi.');
    return;
  }

  try {
    bot = new TelegramBot(token, { polling: false });

    bot.setMyCommands([
      { command: 'start', description: "Botni ishga tushirish" },
      { command: 'sizningraqamingiz', description: "Navbat raqamingizni ko'rish" },
      { command: 'guide', description: "Ko'chat parvarishi qo'llanmasi" },
      { command: 'plants', description: "Mavjud ko'chatlar ro'yxati" }
    ]).catch((err) => {
      console.error('Telegram komandalarni o\'rnatishda xatolik:', err);
    });

    bot.onText(/^\/start(?:@\w+)?$/, (msg) => {
      const chatId = msg.chat.id;
      bot?.sendMessage(chatId,
        `🌱 *Ko'chat Bozor Botiga Xush Kelibsiz!*\n\n` +
        `Bu bot orqali siz sotib olgan ko'chatlarni parvarishlash bo'yicha to'liq qo'llanma olishingiz mumkin.\n\n` +
        `📝 *Buyruqlar:*\n` +
        `/sizningraqamingiz - Navbat raqamingizni ko'ring\n` +
        `/guide - Ko'chat parvarishi bo'yicha qo'llanma\n` +
        `/plants - Mavjud ko'chatlar ro'yxati\n\n` +
        `🔔 Sizning Telegram ID: \`${chatId}\`\n` +
        `_Bu ID ni saytda profil sozlamalariga kiriting._`,
        { parse_mode: 'Markdown' }
      );
    });

    bot.onText(/^\/guide(?:@\w+)?$/, (msg) => {
      const chatId = msg.chat.id;
      const keyboard = Object.keys(careGuides).map(key => [{
        text: key.charAt(0).toUpperCase() + key.slice(1),
        callback_data: `guide_${key}`
      }]);

      bot?.sendMessage(chatId,
        `🌿 *Qaysi ko'chat uchun qo'llanma kerak?*\n\nQuyidagilardan birini tanlang:`,
        {
          parse_mode: 'Markdown',
          reply_markup: { inline_keyboard: keyboard }
        }
      );
    });

    bot.onText(/^\/plants(?:@\w+)?$/, (msg) => {
      const chatId = msg.chat.id;
      const plantList = Object.keys(careGuides)
        .map(key => `🌱 ${key.charAt(0).toUpperCase() + key.slice(1)}`)
        .join('\n');

      bot?.sendMessage(chatId,
        `📋 *Mavjud ko'chatlar:*\n\n${plantList}\n\n` +
        `_Har bir ko'chat haqida qo'llanma olish uchun /guide buyrug'ini yuboring._`,
        { parse_mode: 'Markdown' }
      );
    });

    bot.onText(/^\/sizningraqamingiz(?:@\w+)?$/, async (msg) => {
      const chatId = msg.chat.id;
      const telegramId = chatId.toString();

      try {
        const user = await prisma.user.findFirst({ where: { telegramId } });
        if (!user) {
          bot?.sendMessage(chatId,
            `❌ *Siz ro'yxatdan o'tmagansiz*\n\n` +
            `Saytga kiring va profil sozlamalarida Telegram ID sifatida \`${chatId}\` ni kiriting.`,
            { parse_mode: 'Markdown' }
          );
          return;
        }

        const queues = await prisma.queue.findMany({
          where: { userId: user.id, status: { in: ['WAITING', 'CALLED'] } },
          orderBy: { position: 'asc' },
          include: { plant: true }
        });

        if (!queues || queues.length === 0) {
          bot?.sendMessage(chatId,
            `📭 *Faol navbatingiz yo'q*\n\n` +
            `Navbatga turish uchun saytga tashrif buyuring.`,
            { parse_mode: 'Markdown' }
          );
          return;
        }

        let text = `🎫 *Sizning navbat raqamingiz:*\n\n`;
        for (const q of queues) {
          const plantName = q.plant?.name || 'Ko\'chat';
          const statusIcon = q.status === 'CALLED' ? '🔔 *Navbatingiz keldi!*' : `⏳ Kutmoqda`;
          text += `🌱 *${plantName}*\n`;
          text += `📍 Navbat raqami: *#${q.position}*\n`;
          text += `📊 Holat: ${statusIcon}\n\n`;
        }

        bot?.sendMessage(chatId, text, { parse_mode: 'Markdown' });
      } catch (err) {
        bot?.sendMessage(chatId, '❌ Xatolik yuz berdi. Qayta urinib ko\'ring.');
      }
    });

    bot.on('callback_query', async (query) => {
      if (!query.data) return;

      if (query.data.startsWith('guide_')) {
        const plantName = query.data.replace('guide_', '');
        const guide = careGuides[plantName] || "Bu ko'chat uchun qo'llanma mavjud emas.";
        bot?.sendMessage(query.message!.chat.id, guide, { parse_mode: 'Markdown' });
        bot?.answerCallbackQuery(query.id);
        return;
      }

      if (query.data.startsWith('complete_')) {
        const queueId = query.data.replace('complete_', '');
        await bot?.answerCallbackQuery(query.id, { text: '⏳ Bajarilmoqda...' });

        try {
          const queue = await prisma.queue.findUnique({
            where: { id: queueId },
            include: {
              plant: true,
              user: { select: { id: true, name: true, phone: true, telegramId: true } }
            }
          });

          if (!queue) {
            bot?.sendMessage(query.message!.chat.id, '❌ Navbat topilmadi.');
            return;
          }

          if (queue.status === 'COMPLETED') {
            bot?.sendMessage(query.message!.chat.id, '✅ Bu navbat allaqachon tugatilgan.');
            return;
          }

          if (!['WAITING', 'CALLED'].includes(queue.status)) {
            bot?.sendMessage(query.message!.chat.id, `⚠️ Bu navbatni tugatib bo'lmaydi (status: ${queue.status}).`);
            return;
          }

          // Update queue to COMPLETED
          await prisma.queue.update({ where: { id: queueId }, data: { status: 'COMPLETED' } });

          // Create Order if not exists
          const existingOrder = await prisma.order.findFirst({ where: { queueId } });
          if (!existingOrder) {
            await prisma.order.create({
              data: {
                userId: queue.userId,
                plantId: queue.plantId,
                queueId: queue.id,
                quantity: queue.quantity,
                totalPrice: queue.plant.price * queue.quantity,
                status: 'COMPLETED'
              }
            });
          }

          // Emit socket events to update website in real-time
          if (ioInstance) {
            const pin = String(queue.position).padStart(3, '0');
            ioInstance.to(`queue-${queue.plantId}`).emit('queue-updated', { plantId: queue.plantId });
            if (queue.tadbirkorId) {
              ioInstance.to(`tadbirkor-${queue.tadbirkorId}`).emit('queue-updated', { plantId: queue.plantId });
            }
            ioInstance.emit('queue-status-changed', { queueId, status: 'COMPLETED', userId: queue.userId });
            ioInstance.emit('order-created', { userId: queue.userId });
            ioInstance.to(`xaridor-${queue.userId}`).emit('queue-status-update', {
              queueId,
              status: 'COMPLETED',
              plantName: queue.plant.name,
              plantImage: queue.plant.image,
              position: queue.position,
              pin,
              timestamp: new Date()
            });
            ioInstance.to(`chat-${queue.userId}`).emit('new-notification', {
              type: 'QUEUE_STATUS',
              title: 'Navbat holati',
              message: 'Buyurtmangiz muvaffaqiyatli yakunlandi.',
              timestamp: new Date()
            });
          }

          // Notify buyer via Telegram
          if ((queue.user as any).telegramId) {
            sendQueueStatusNotification(
              (queue.user as any).telegramId,
              queue.plant.name,
              'COMPLETED',
              queue.position
            ).catch(err => console.error('Buyer COMPLETED telegram error:', err));
          }

          // Edit original Telegram message to show completed
          const totalPrice = queue.plant.price * queue.quantity;
          const doneText =
            `✅ *Tugatildi!*\n\n` +
            `👤 Xaridor: *${queue.customerName || queue.user.name}*\n` +
            `🌱 Ko'chat: *${queue.plant.name}*\n` +
            `📦 Soni: *${queue.quantity} ta*\n` +
            `💰 Summa: *${totalPrice.toLocaleString()} so'm*\n` +
            `🎫 Navbat: *#${queue.position}*`;

          bot?.editMessageText(doneText, {
            chat_id: query.message!.chat.id,
            message_id: query.message!.message_id,
            parse_mode: 'Markdown'
          }).catch(() => {
            // If edit fails, just send a new message
            bot?.sendMessage(query.message!.chat.id, doneText, { parse_mode: 'Markdown' });
          });

        } catch (err) {
          console.error('Telegram complete callback error:', err);
          bot?.sendMessage(query.message!.chat.id, '❌ Xatolik yuz berdi. Saytdan tugatishga urinib ko\'ring.');
        }
      }
    });

    console.log('🤖 Telegram bot muvaffaqiyatli ishga tushdi!');
  } catch (err) {
    console.error('Telegram bot xatosi:', err);
  }
}

export async function sendQueueStatusNotification(
  telegramId: string,
  plantName: string,
  status: string,
  position?: number,
  pin?: string
) {
  if (!bot) return;

  let message = '';
  if (status === 'CALLED') {
    message =
      `🔔 *Navbatingiz keldi!*\n\n` +
      `🌱 Ko'chat: *${plantName}*\n` +
      `📍 Navbat raqami: *${position ?? '—'}*\n\n` +
      `✅ Iltimos, kassa oldiga keling va quyidagi PIN ni ko'rsating:\n` +
      `🔑 *PIN: ${pin ?? position ?? '—'}*`;
  } else if (status === 'COMPLETED') {
    message =
      `✅ *Buyurtmangiz yakunlandi!*\n\n` +
      `🌱 Ko'chat: *${plantName}*\n\n` +
      `Ko'chat parvarishi bo'yicha qo'llanma uchun /guide buyrug'ini yuboring.`;
  } else if (status === 'CANCELLED') {
    message =
      `❌ *Navbatingiz bekor qilindi*\n\n` +
      `🌱 Ko'chat: *${plantName}*\n\n` +
      `Qayta navbatga turish uchun saytga tashrif buyuring.`;
  }

  if (!message) return;

  try {
    await bot.sendMessage(telegramId, message, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error(`Telegram status xabari yuborishda xatolik (ID: ${telegramId}):`, err);
  }
}

export async function sendQueueJoinedNotification(
  telegramId: string,
  plantName: string,
  position: number,
  quantity: number
) {
  if (!bot) return;

  const message =
    `📥 *Sizning navbatingiz yaratildi!*\n\n` +
    `🌱 Ko'chat: *${plantName}*\n` +
    `📦 Soni: *${quantity} ta*\n` +
    `🎫 Navbat raqami: *#${position}*\n\n` +
    `Navbat holatini ko'rish uchun /sizningraqamingiz buyrug'ini yuboring.`;

  try {
    await bot.sendMessage(telegramId, message, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error(`Telegram navbat xabari yuborishda xatolik (ID: ${telegramId}):`, err);
  }
}

export async function sendSellerOrderNotification(
  telegramId: string,
  customerName: string,
  plantName: string,
  quantity: number,
  position: number,
  queueId: string
) {
  if (!bot) return;

  const message =
    `🛎 *Yangi zakaz keldi!*\n\n` +
    `👤 Xaridor: *${customerName}*\n` +
    `🌱 Ko'chat: *${plantName}*\n` +
    `📦 Soni: *${quantity} ta*\n` +
    `🎫 Navbat: *#${position}*`;

  try {
    await bot.sendMessage(telegramId, message, {
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: [[
          { text: '✅ Tugatish', callback_data: `complete_${queueId}` }
        ]]
      }
    });
  } catch (err) {
    console.error(`Telegram tadbirkor xabari yuborishda xatolik (ID: ${telegramId}):`, err);
  }
}

export async function sendSellerCompletedNotification(
  telegramId: string,
  customerName: string,
  plantName: string,
  quantity: number,
  totalPrice: number
) {
  if (!bot) return;

  const message =
    `✅ *Ko'chat zakaz qilindi!*\n\n` +
    `👤 Xaridor: *${customerName}*\n` +
    `🌱 Ko'chat: *${plantName}*\n` +
    `📦 Soni: *${quantity} ta*\n` +
    `💰 Summa: *${totalPrice.toLocaleString()} so'm*`;

  try {
    await bot.sendMessage(telegramId, message, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error(`Telegram tadbirkor completed xabari yuborishda xatolik (ID: ${telegramId}):`, err);
  }
}

export async function sendOrderNotification(
  telegramId: string,
  plantName: string,
  careGuide: string,
  quantity: number
) {
  if (!bot) {
    console.log('Telegram bot ishlamayapti, xabar yuborilmadi');
    return;
  }

  const plantKey = plantName.toLowerCase().trim();
  const guide = careGuides[plantKey] || careGuide || "Ko'chat parvarishi haqida ma'lumot mavjud emas.";

  try {
    await bot.sendMessage(
      telegramId,
      `✅ *Buyurtmangiz qabul qilindi!*\n\n` +
      `🌱 Ko'chat: *${plantName}*\n` +
      `📦 Soni: *${quantity} ta*\n\n` +
      `⏬ Quyida parvarish qo'llanmasini ko'ring:`,
      { parse_mode: 'Markdown' }
    );

    await bot.sendMessage(telegramId, guide, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error(`Telegram xabar yuborishda xatolik (ID: ${telegramId}):`, err);
  }
}
