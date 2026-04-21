import { Response } from 'express';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { sendOrderNotification } from '../services/telegramBot';

export const createOrder = async (req: AuthRequest, res: Response) => {
  try {
    const { queueId } = req.body;
    const userId = req.user!.id;

    const queue = await prisma.queue.findUnique({
      where: { id: queueId },
      include: { plant: true }
    });
    if (!queue) return res.status(404).json({ message: 'Navbat topilmadi' });
    if (queue.userId !== userId) return res.status(403).json({ message: "Ruxsat yo'q" });

    // Check stock
    if (queue.plant.stock < queue.quantity) {
      return res.status(400).json({ message: "Yetarli ko'chat mavjud emas" });
    }

    // Create order and update queue and stock in a transaction
    const initialStock = queue.plant.stock;
    const result = await prisma.$transaction(async (tx: any) => {
      const order = await tx.order.create({
        data: {
          userId,
          plantId: queue.plantId,
          queueId: queue.id,
          quantity: queue.quantity,
          totalPrice: queue.plant.price * queue.quantity
        },
        include: { plant: true, user: { select: { id: true, name: true, phone: true, telegramId: true } } }
      });

      await tx.queue.update({
        where: { id: queueId },
        data: { status: 'COMPLETED' }
      });

      const decrementBy = Math.min(queue.quantity, queue.plant.stock);
      await tx.plant.update({
        where: { id: queue.plantId },
        data: { stock: { decrement: decrementBy } }
      });

      return order;
    });

    const finalStock = initialStock - Math.min(queue.quantity, initialStock);
    console.log(`[MATEMATIK HISOB] Ko'chat: ${queue.plant.name}. Oldingi zaxira: ${initialStock}. Sotildi: ${queue.quantity}. Yangi zaxira: ${finalStock}.`);

    // Send Telegram notification
    if (result.user.telegramId) {
      sendOrderNotification(result.user.telegramId, result.plant.name, result.plant.careGuide, result.quantity).catch(err =>
        console.error('Telegram notification error:', err)
      );
    }

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`queue-${queue.plantId}`).emit('queue-updated', { plantId: queue.plantId });
      io.emit('order-created', { orderId: result.id, userId });
      io.emit('new-notification', {
        type: 'ORDER',
        title: 'Yangi Buyurtma',
        message: `${result.user.name} ${result.plant.name} sotib oldi`,
        total: result.totalPrice,
        timestamp: new Date()
      });
    }

    return res.status(201).json(result);
  } catch (err: any) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Bu navbat uchun buyurtma allaqachon mavjud' });
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};

export const getMyOrders = async (req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: { plant: true }
    });
    return res.json(orders);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const getAllOrders = async (req: AuthRequest, res: Response) => {
  try {
    const completedQueues = await prisma.queue.findMany({
      where: {
        tadbirkorId: req.user!.id,
        status: 'COMPLETED'
      }
    });

    const allowedQueueIds = new Set(completedQueues.map((queue: any) => queue.id));

    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        plant: true,
        user: { select: { id: true, name: true, phone: true } }
      }
    });

    return res.json(orders.filter((order: any) => allowedQueueIds.has(order.queueId)));
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params as any;
    const { status } = req.body;

    if (!['PENDING', 'COMPLETED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ message: "Noto'g'ri status" });
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: { plant: true }
    });

    return res.json(order);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};
