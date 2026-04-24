import { Request, Response } from 'express';
import prisma from '../lib/prisma';

export const seedDatabase = async (_req: Request, res: Response) => {
  try {
    // 1. Tadbirkor yaratish
    const tadbirkor = await prisma.user.upsert({
      where: { phone: '+998901234567' },
      create: {
        name: 'Botir Ergashev',
        phone: '+998901234567',
        password: 'password123',
        role: 'TADBIRKOR'
      }
    });

    // 2. Bir nechta ko'chat qo'shish
    const plants = [
      { name: 'Oltin olma', type: 'Mevali daraxt', uniqueCode: 'AAPL-01', price: 45000, stock: 100, description: 'Sershira va shirin olma', careGuide: "Haftasiga 2 marta sug'orish kerak." },
      { name: 'Qizil Gilos', type: 'Mevali daraxt', uniqueCode: 'CHR-02', price: 60000, stock: 50, description: 'Barvaqt pishadigan gilos', careGuide: "Quyoshli joyda yaxshi o'sadi." },
      { name: 'Kishmish Uzum', type: 'Tok (liana)', uniqueCode: 'GRPE-03', price: 35000, stock: 80, description: "Urug'siz shirin uzum", careGuide: 'Kesish va shakl berish muhim.' },
      { name: 'Ananas (Tropik)', type: 'Boshqa', uniqueCode: 'PINE-04', price: 120000, stock: 20, description: 'Ekzotik tropik ananas ko\'chati', careGuide: 'Issiq va namlikni sevadi.' },
      { name: 'Sariq Olcha', type: 'Mevali daraxt', uniqueCode: 'SCHR-05', price: 40000, stock: 60, description: 'Shirin va suvli sariq olcha', careGuide: 'Bahorda o\'g\'itlash tavsiya etiladi.' },
      { name: 'Lola Shaftoli', type: 'Mevali daraxt', uniqueCode: 'PCH-06', price: 55000, stock: 45, description: 'Yirik va shirin shaftoli', careGuide: 'Mevasi pishishidan oldin sug\'orish muhim.' },
      { name: 'Subhoni Orik', type: 'Mevali daraxt', uniqueCode: 'APR-07', price: 50000, stock: 70, description: 'O\'zbekistonning mashhur shirin o\'rigi', careGuide: 'Qurg\'oqchilikka chidamli.' },
      { name: 'Yashil Kiwi', type: 'Tok (liana)', uniqueCode: 'KIWI-08', price: 85000, stock: 30, description: 'Sershira vitaminli kivi ko\'chati', careGuide: 'Suyanchiq (shpalera) talab qiladi.' }
    ];

    for (const p of plants) {
      await prisma.plant.upsert({
        where: { uniqueCode: p.uniqueCode },
        create: p,
        update: p
      });
    }

    return res.json({ message: "Baza muvaffaqiyatli to'ldirildi!", tadbirkor: tadbirkor.name });
  } catch (err: any) {
    return res.status(500).json({ error: String(err) });
  }
};
