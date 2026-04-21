import { Response } from 'express';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export const getMessages = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { partnerId } = req.params as any;

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: partnerId },
          { senderId: partnerId, receiverId: userId },
        ]
      },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, name: true, role: true } }
      }
    });
    return res.json(messages);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const sendMessage = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { receiverId, content, imageData } = req.body;

    if (!receiverId) return res.status(400).json({ message: 'receiverId kerak' });
    if (!content?.trim() && !imageData) return res.status(400).json({ message: 'Xabar yoki rasm kerak' });

    const message = await prisma.message.create({
      data: {
        senderId: userId,
        receiverId,
        content: content?.trim() || null,
        imageData: imageData || null,
      },
      include: {
        sender: { select: { id: true, name: true, role: true } }
      }
    });

    // Real-time: serverdan socket orqali emit qilish
    const io = req.app.get('io');
    if (io) {
      io.to(`chat-${receiverId}`).emit('new-message', message);
      io.to(`chat-${userId}`).emit('new-message', message);
    }

    return res.status(201).json(message);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const getConversations = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    // Bu userni bilan suhbat qilgan barcha userlar
    const sent = await prisma.message.findMany({
      where: { senderId: userId },
      select: { receiverId: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    const received = await prisma.message.findMany({
      where: { receiverId: userId },
      select: { senderId: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    const partnerIds = new Set<string>();
    sent.forEach((m: any) => partnerIds.add(m.receiverId));
    received.forEach((m: any) => partnerIds.add(m.senderId));

    const partners = await prisma.user.findMany({
      where: { id: { in: Array.from(partnerIds) } },
      select: { id: true, name: true, phone: true, role: true }
    });

    // Har partner uchun oxirgi xabar
    const result = await Promise.all(partners.map(async (p: any) => {
      const last = await prisma.message.findFirst({
        where: {
          OR: [
            { senderId: userId, receiverId: p.id },
            { senderId: p.id, receiverId: userId },
          ]
        },
        orderBy: { createdAt: 'desc' },
      });
      return { partner: p, lastMessage: last };
    }));

    return res.json(result.sort((a, b) =>
      new Date(b.lastMessage?.createdAt || 0).getTime() - new Date(a.lastMessage?.createdAt || 0).getTime()
    ));
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};
