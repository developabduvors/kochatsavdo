import { Request, Response } from 'express';
import prisma from '../lib/prisma';

export const getAllPlants = async (_req: Request, res: Response) => {
  try {
    const plants = await prisma.plant.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(plants);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const getPlant = async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const plant = await prisma.plant.findUnique({ where: { id } });
    if (!plant) return res.status(404).json({ message: 'Ko\'chat topilmadi' });
    return res.json(plant);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const createPlant = async (req: Request, res: Response) => {
  try {
    const { name, type, uniqueCode, image, price, stock, description, careGuide } = req.body;
    if (!name || !type || !uniqueCode || !price) {
      return res.status(400).json({ message: 'Majburiy maydonlar to\'ldirilmagan' });
    }
    const plant = await prisma.plant.create({
      data: { name, type, uniqueCode, image: image || '/plants/default.jpg', price: parseFloat(price), stock: parseInt(stock || 0), description: description || '', careGuide: careGuide || '' }
    });
    return res.status(201).json(plant);
  } catch (err: any) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Bu ID kod allaqachon mavjud' });
    return res.status(500).json({ message: 'Server xatosi', error: String(err) });
  }
};

export const updatePlant = async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const plant = await prisma.plant.update({
      where: { id },
      data: req.body
    });
    return res.json(plant);
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};

export const deletePlant = async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    await prisma.plant.delete({ where: { id } });
    return res.json({ message: 'Ko\'chat o\'chirildi' });
  } catch (err) {
    return res.status(500).json({ message: 'Server xatosi' });
  }
};
