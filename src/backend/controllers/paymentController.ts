import { Response } from 'express';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { sendOrderNotification } from '../services/telegramBot';

const detectCardType = (num: string): string => {
  const n = num.replace(/\s/g, '');
  if (n.startsWith('8600')) return 'Uzcard';
  if (n.startsWith('9860')) return 'Humo';
  if (n.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(n)) return 'Mastercard';
  return 'Karta';
};

const validateCard = (cardNumber: string, expiry: string, cvv: string): { valid: boolean; message?: string } => {
  const cleaned = cardNumber.replace(/\s/g, '');
  if (!/^\d{16}$/.test(cleaned)) return { valid: false, message: "Karta raqami 16 ta raqamdan iborat bo'lishi kerak" };
  if (!/^\d{2}\/\d{2}$/.test(expiry)) return { valid: false, message: "Muddat formati: OO/YY" };
  const [month, year] = expiry.split('/').map(Number);
  if (month < 1 || month > 12) return { valid: false, message: "Noto'g'ri oy" };
  const now = new Date();
  const cardYear = 2000 + year;
  if (cardYear < now.getFullYear() || (cardYear === now.getFullYear() && month < now.getMonth() + 1)) {
    return { valid: false, message: "Karta muddati o'tgan" };
  }
  if (!/^\d{3,4}$/.test(cvv)) return { valid: false, message: "CVV noto'g'ri" };
  return { valid: true };
};

// GET payment info (amount, plant, etc) before paying
export const getPaymentInfo = async (req: AuthRequest, res: Response) => {
  try {
    const { queueId } = req.params as any;
    const userId = req.user!.id;

    const queue = await prisma.queue.findUnique({
      where: { id: queueId },
      include: { plant: true }
    });
    if (!queue) return res.status(404).json({ message: 'Navbat topilmadi' });
    if (queue.userId !== userId) return res.status(403).json({ message: "Ruxsat yo'q" });
    if (queue.status !== 'CALLED' && queue.status !== 'WAITING') return res.status(400).json({ message: "To'lov faqat aktiv navbatlar uchun amalga oshiriladi" });

    const existing = await prisma.order.findUnique({ where: { queueId } });
    if (existing) return res.status(400).json({ message: "Bu navbat uchun to'lov allaqachon amalga oshirilgan" });

    return res.json({
      queueId: queue.id,
      plantName: queue.plant.name,
      plantImage: queue.plant.image,
      quantity: queue.quantity,
      unitPrice: queue.plant.price,
      amount: queue.plant.price * queue.quantity,
      currency: 'UZS'
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};

// POST — process card payment and create order
export const processPayment = async (req: AuthRequest, res: Response) => {
  try {
    const { queueId, cardNumber, expiry, cvv, cardHolder } = req.body;
    const userId = req.user!.id;

    if (!queueId || !cardNumber || !expiry || !cvv) {
      return res.status(400).json({ message: "Barcha to'lov ma'lumotlarini kiriting" });
    }

    const validation = validateCard(cardNumber, expiry, cvv);
    if (!validation.valid) return res.status(400).json({ message: validation.message });

    const queue = await prisma.queue.findUnique({
      where: { id: queueId },
      include: { plant: true }
    });
    if (!queue) return res.status(404).json({ message: 'Navbat topilmadi' });
    if (queue.userId !== userId) return res.status(403).json({ message: "Ruxsat yo'q" });
    if (queue.status !== 'CALLED' && queue.status !== 'WAITING') return res.status(400).json({ message: "To'lov faqat aktiv navbatlar uchun amalga oshiriladi" });

    const existingOrder = await prisma.order.findUnique({ where: { queueId } });
    if (existingOrder) return res.status(400).json({ message: "Bu navbat uchun to'lov allaqachon amalga oshirilgan" });

    // Stock navbatga turishda allaqachon kamaytirilgan — qayta tekshirish shart emas

    const cleaned = cardNumber.replace(/\s/g, '');
    const cardLast4 = cleaned.slice(-4);
    const cardType = detectCardType(cleaned);
    const totalPrice = queue.plant.price * queue.quantity;

    const result = await prisma.$transaction(async (tx: any) => {
      const order = await tx.order.create({
        data: {
          userId,
          plantId: queue.plantId,
          queueId: queue.id,
          quantity: queue.quantity,
          totalPrice,
          status: 'PAID',
          paymentMethod: cardType,
          cardLast4
        },
        include: {
          plant: true,
          user: { select: { id: true, name: true, phone: true, telegramId: true } }
        }
      });

      await tx.queue.update({ where: { id: queueId }, data: { status: 'COMPLETED' } });

      // Stock navbatga turishda kamaytirilgan, bekor qilishda qaytariladi —
      // bu yerda stock bilan ishlamaymiz

      return order;
    });

    if (result.user.telegramId) {
      sendOrderNotification(result.user.telegramId, result.plant.name, result.plant.careGuide, result.quantity).catch(console.error);
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`queue-${queue.plantId}`).emit('queue-updated', { plantId: queue.plantId });
      io.emit('order-created', { orderId: result.id, userId });
      io.emit('new-notification', {
        type: 'ORDER',
        title: "Yangi To'lov",
        message: `${result.user.name} ${result.plant.name} uchun ${totalPrice.toLocaleString()} so'm to'ladi`,
        total: result.totalPrice,
        timestamp: new Date()
      });
    }

    return res.status(201).json({
      order: result,
      receipt: {
        orderId: result.id,
        plantName: result.plant.name,
        quantity: result.quantity,
        amount: totalPrice,
        cardType,
        cardLast4,
        paidAt: result.createdAt
      }
    });
  } catch (err: any) {
    if (err.code === 'P2002') return res.status(400).json({ message: "Bu navbat uchun to'lov allaqachon amalga oshirilgan" });
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};
