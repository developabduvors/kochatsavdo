import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';

export const register = async (req: Request, res: Response) => {
  try {
    const { name, phone, password, role, telegramId } = req.body;
    if (!name || !phone || !password || !telegramId) {
      return res.status(400).json({ message: 'Barcha maydonlarni to\'ldiring (Telegram ID majburiy)' });
    }
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) return res.status(400).json({ message: 'Bu telefon raqam allaqachon ro\'yxatdan o\'tgan' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, phone, password: hashed, role: role || 'XARIDOR', telegramId }
    });

    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      token,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role, telegramId: user.telegramId, avatar: user.avatar }
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ message: 'Telefon va parol kiriting' });
    }
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: 'Parol noto\'g\'ri' });

    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role, telegramId: user.telegramId, avatar: user.avatar }
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};

export const getXaridorlar = async (_req: Request, res: Response) => {
  try {
    const xaridorlar = await prisma.user.findMany({
      where: { role: 'XARIDOR' },
      select: { id: true, name: true, phone: true, avatar: true }
    });
    return res.json(xaridorlar);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const getTadbirkorlar = async (_req: Request, res: Response) => {
  try {
    const tadbirkorlar = await prisma.user.findMany({
      where: { role: 'TADBIRKOR' },
      select: { id: true, name: true, phone: true, avatar: true }
    });
    return res.json(tadbirkorlar);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const getUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, phone: true, role: true, avatar: true }
    });
    if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    return res.json(user);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const getMe = async (req: any, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, phone: true, role: true, telegramId: true, createdAt: true, avatar: true }
    });
    if (!user) return res.status(404).json({ message: 'Topilmadi' });
    return res.json(user);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const updateProfile = async (req: any, res: Response) => {
  try {
    const { name, avatar, telegramId } = req.body;
    const updateData: any = {};
    if (name) updateData.name = name;
    if (avatar !== undefined) updateData.avatar = avatar;
    if (telegramId !== undefined) {
      const normalizedTelegramId = String(telegramId).trim().replace(/^@/, '');
      updateData.telegramId = normalizedTelegramId || null;
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: { id: true, name: true, phone: true, role: true, telegramId: true, createdAt: true, avatar: true }
    });

    return res.json(user);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};
