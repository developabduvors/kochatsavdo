import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { sendQueueJoinedNotification, sendQueueStatusNotification, sendSellerCompletedNotification, sendSellerOrderNotification } from '../services/telegramBot';

export const joinQueue = async (req: AuthRequest, res: Response) => {
  try {
    const { plantId, tadbirkorId, carPlate, customerName, customerPhone } = req.body;
    const quantity = parseInt(req.body.quantity || 1);
    const userId = req.user!.id;

    if (!tadbirkorId) return res.status(400).json({ message: 'Tadbirkorni tanlang' });

    // Check if user already in queue for this plant
    const existing = await prisma.queue.findFirst({
      where: { userId, plantId, status: { in: ['WAITING', 'CALLED'] } }
    });
    if (existing) return res.status(400).json({ message: 'Siz allaqachon navbatdasiz' });

    // Get next position for this specific plant AND tadbirkor
    const lastInQueue = await prisma.queue.findFirst({
      where: { plantId, tadbirkorId, status: { in: ['WAITING', 'CALLED'] } },
      orderBy: { position: 'desc' }
    });
    const position = (lastInQueue?.position || 0) + 1;

    // Navbatga turish + stockni kamaytirish (transaction)
    const queue = await prisma.$transaction(async (tx: any) => {
      const plant = await tx.plant.findUnique({ where: { id: plantId } });
      if (!plant) throw new Error('NOT_FOUND');
      if (plant.stock < (quantity || 1)) throw new Error('LOW_STOCK');

      await tx.plant.update({
        where: { id: plantId },
        data: { stock: { decrement: quantity || 1 } }
      });

      return tx.queue.create({
        data: {
          userId, plantId, position, quantity: quantity || 1,
          status: 'WAITING',
          tadbirkorId, carPlate, customerName, customerPhone
        },
        include: { plant: true, user: { select: { id: true, name: true, phone: true } } }
      });
    });

    if (!queue) return res.status(404).json({ message: "Ko'chat topilmadi" });

    const [buyer, seller] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.user.findUnique({ where: { id: tadbirkorId } })
    ]);

    // Emit socket event (tadbirkor room — dashboard listens here; plant room — public queue page)
    const io = req.app.get('io');
    if (io) {
      io.to(`queue-${plantId}`).emit('queue-updated', { plantId });
      io.to(`tadbirkor-${tadbirkorId}`).emit('queue-updated', { plantId });
      io.to(`tadbirkor-${tadbirkorId}`).emit('new-notification', {
        type: 'QUEUE',
        title: 'Yangi Navbat',
        message: `${customerName || queue.user.name} ${queue.plant.name} uchun navbatga turdi`,
        carPlate,
        timestamp: new Date()
      });
    }

    if (buyer?.telegramId) {
      sendQueueJoinedNotification(
        buyer.telegramId,
        queue.plant.name,
        queue.position,
        queue.quantity
      ).catch(err => console.error('Buyer queue telegram error:', err));
    }

    if (seller?.telegramId) {
      sendSellerOrderNotification(
        seller.telegramId,
        customerName || queue.user.name,
        queue.plant.name,
        queue.quantity,
        queue.position,
        queue.id
      ).catch(err => console.error('Seller queue telegram error:', err));
    }

    return res.status(201).json(queue);
  } catch (err: any) {
    if (err.message === 'NOT_FOUND') return res.status(404).json({ message: "Ko'chat topilmadi" });
    if (err.message === 'LOW_STOCK') return res.status(400).json({ message: "Yetarli ko'chat mavjud emas" });
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};

export const getQueueByPlant = async (req: any, res: Response) => {
  try {
    const { plantId } = req.params as any;
    const queues = await prisma.queue.findMany({
      where: { plantId, status: { in: ['WAITING', 'CALLED'] } },
      orderBy: { position: 'asc' },
      include: {
        user: { select: { id: true, name: true, phone: true } },
        plant: { select: { id: true, name: true, uniqueCode: true } }
      }
    });
    return res.json(queues);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const getMyQueue = async (req: AuthRequest, res: Response) => {
  try {
    const queues = await prisma.queue.findMany({
      where: { userId: req.user!.id, status: { in: ['WAITING', 'CALLED'] } },
      orderBy: { createdAt: 'desc' },
      include: {
        plant: true
      }
    });

    // Calculate waiting count ahead for each queue entry
    const result = await Promise.all(queues.map(async (q: any) => {
      const aheadCount = await prisma.queue.count({
        where: {
          plantId: q.plantId,
          tadbirkorId: q.tadbirkorId,
          status: 'WAITING',
          position: { lt: q.position }
        }
      });
      return { ...q, aheadCount };
    }));

    return res.json(result);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const cancelMyQueue = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params as any;
    const userId = req.user!.id;

    const queue = await prisma.queue.findUnique({
      where: { id },
      include: { plant: true, user: { select: { id: true, name: true, phone: true } } }
    });

    if (!queue) return res.status(404).json({ message: 'Navbat topilmadi' });
    console.log('cancelMyQueue:', { queueUserId: queue.userId, userId, status: queue.status });
    if (queue.userId !== userId) return res.status(403).json({ message: 'Ruxsat yo\'q' });
    if (queue.status && !['WAITING', 'CALLED'].includes(queue.status)) {
      return res.status(400).json({ message: `Bu navbatni bekor qilib bo'lmaydi (status: ${queue.status})` });
    }

    const updated = await prisma.$transaction(async (tx: any) => {
      // Stockni qaytarish
      await tx.plant.update({
        where: { id: queue.plantId },
        data: { stock: { increment: queue.quantity } }
      });
      return tx.queue.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include: { plant: true, user: { select: { id: true, name: true, phone: true } } }
      });
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`queue-${queue.plantId}`).emit('queue-updated', { plantId: queue.plantId });
      if (queue.tadbirkorId) {
        io.to(`tadbirkor-${queue.tadbirkorId}`).emit('queue-updated', { plantId: queue.plantId });
        io.to(`tadbirkor-${queue.tadbirkorId}`).emit('new-notification', {
          type: 'CANCELLED',
          title: 'Navbat Bekor Qilindi',
          message: `${queue.user.name} — ${queue.plant.name} ko'chatini bekor qildi`,
          timestamp: new Date()
        });
      }
      io.emit('queue-status-changed', { queueId: id, status: 'CANCELLED', userId });
    }

    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};

export const updateQueueStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params as any;
    const { status } = req.body;

    if (!['WAITING', 'CALLED', 'COMPLETED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ message: "Noto'g'ri status" });
    }

    const queue = await prisma.queue.update({
      where: { id },
      data: { status },
      include: { plant: true, user: { select: { id: true, name: true, phone: true, telegramId: true } } }
    });

    if (status === 'COMPLETED') {
      const existingOrder = await prisma.order.findFirst({ where: { queueId: id } });
      if (!existingOrder) {
        // Stock navbatga turishda allaqachon kamaygan — faqat Order yozamiz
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
    }

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`queue-${queue.plantId}`).emit('queue-updated', { plantId: queue.plantId });
      if (queue.tadbirkorId) {
        io.to(`tadbirkor-${queue.tadbirkorId}`).emit('queue-updated', { plantId: queue.plantId });
      }
      io.emit('queue-status-changed', { queueId: id, status, userId: queue.userId });
      if (status === 'COMPLETED') {
        io.emit('order-created', { userId: queue.userId });
      }

      // Xaridorga shaxsiy xona orqali to'liq queue ma'lumotini yuborish
      const pin = String(queue.position).padStart(3, '0');
      io.to(`xaridor-${queue.userId}`).emit('queue-status-update', {
        queueId: id,
        status,
        plantName: queue.plant.name,
        plantImage: queue.plant.image,
        position: queue.position,
        pin,
        timestamp: new Date()
      });

      // Navbat holati o'zgarganda bildirish (Navbar uchun ham)
      let notifMessage = '';
      if (status === 'CALLED') notifMessage = `Navbatingiz keldi! PIN: ${pin}`;
      else if (status === 'CANCELLED') notifMessage = 'Navbatingiz bekor qilindi.';
      else if (status === 'COMPLETED') notifMessage = "Buyurtmangiz muvaffaqiyatli yakunlandi.";

      if (notifMessage) {
        io.to(`chat-${queue.userId}`).emit('new-notification', {
          type: 'QUEUE_STATUS',
          title: 'Navbat holati',
          message: notifMessage,
          timestamp: new Date()
        });
      }
    }

    // Telegram orqali xaridorni xabardor qilish
    if ((queue.user as any).telegramId && ['CALLED', 'COMPLETED', 'CANCELLED'].includes(status)) {
      const pin = String(queue.position).padStart(3, '0');
      sendQueueStatusNotification(
        (queue.user as any).telegramId,
        queue.plant.name,
        status,
        queue.position,
        pin
      ).catch(err => console.error('Telegram status notification error:', err));
    }

    if (status === 'COMPLETED' && queue.tadbirkorId) {
      const seller = await prisma.user.findUnique({ where: { id: queue.tadbirkorId } });
      if (seller?.telegramId) {
        sendSellerCompletedNotification(
          seller.telegramId,
          queue.user.name,
          queue.plant.name,
          queue.quantity,
          queue.plant.price * queue.quantity
        ).catch(err => console.error('Seller completed telegram error:', err));
      }
    }

    return res.json(queue);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};

/** Token bo‘lsa va role TADBIRKOR bo‘lsa — faqat shu tadbirkorning sonlari (dashboard). Token yo‘q — umumiy (bosh sahifa). */
export const getQueueStats = async (req: Request, res: Response) => {
  try {
    let tid: string | undefined;
    const token = req.headers.authorization?.split(' ')[1];
    if (token && process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: string; role: string };
        if (decoded.role === 'TADBIRKOR') tid = decoded.id;
      } catch {
        /* noto‘g‘ri token — umumiy statistikaga o‘tadi */
      }
    }
    const w = tid ? { tadbirkorId: tid, status: 'WAITING' as const } : { status: 'WAITING' as const };
    const c = tid ? { tadbirkorId: tid, status: 'CALLED' as const } : { status: 'CALLED' as const };
    const d = tid ? { tadbirkorId: tid, status: 'COMPLETED' as const } : { status: 'COMPLETED' as const };
    const waiting = await prisma.queue.count({ where: w as any });
    const called = await prisma.queue.count({ where: c as any });
    const completed = await prisma.queue.count({ where: d as any });
    return res.json({ waiting, called, completed, total: waiting + called + completed });
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

/** Faqat JWT dagi tadbirkorga tegishli navbatlar (dashboard / Mijozlar) */
export const getAllQueues = async (req: AuthRequest, res: Response) => {
  try {
    const queues = await prisma.queue.findMany({
      where: {
        tadbirkorId: req.user!.id,
        status: { in: ['WAITING', 'CALLED'] }
      },
      orderBy: { position: 'asc' },
      include: {
        user: { select: { id: true, name: true, phone: true } },
        plant: { select: { id: true, name: true, uniqueCode: true, image: true } }
      }
    });
    return res.json(queues);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

/** Dashboard: faqat shu tadbirkorga tegishli navbat + statistikalar (JWT id = tadbirkorId) */
export const getTadbirkorDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const tid = req.user!.id;
    const queues = await prisma.queue.findMany({
      where: {
        tadbirkorId: tid,
        status: { in: ['WAITING', 'CALLED'] }
      },
      orderBy: { position: 'asc' },
      include: {
        user: { select: { id: true, name: true, phone: true } },
        plant: { select: { id: true, name: true, uniqueCode: true, image: true } }
      }
    });
    const waiting = await prisma.queue.count({ where: { tadbirkorId: tid, status: 'WAITING' } });
    const called = await prisma.queue.count({ where: { tadbirkorId: tid, status: 'CALLED' } });
    const completed = await prisma.queue.count({ where: { tadbirkorId: tid, status: 'COMPLETED' } });
    return res.json({
      queues,
      stats: { waiting, called, completed, total: waiting + called + completed }
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};
