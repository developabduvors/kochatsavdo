import prisma from './lib/prisma';

const seedData = async () => {
  console.log('🌱 Seeding database...');

  // Create Tadbirkor user
  const bcrypt = require('bcryptjs');
  const hashedPassword = await bcrypt.hash('admin123', 10);

  const tadbirkor = await prisma.user.upsert({
    where: { phone: '+998901234567' },
    update: {},
    create: {
      name: 'Admin Tadbirkor',
      phone: '+998901234567',
      password: hashedPassword,
      role: 'TADBIRKOR'
    }
  });
  console.log('✅ Tadbirkor user created:', tadbirkor.name);

  // Create demo Xaridor
  const xaridor = await prisma.user.upsert({
    where: { phone: '+998907654321' },
    update: {},
    create: {
      name: 'Demo Xaridor',
      phone: '+998907654321',
      password: hashedPassword,
      role: 'XARIDOR'
    }
  });
  console.log('✅ Xaridor user created:', xaridor.name);

  // Create plants
  const plants = [
    {
      name: 'Olma',
      type: 'Mevali daraxt',
      uniqueCode: 'PLT-OLM-001',
      price: 45000,
      stock: 150,
      image: '/plants/olma.png',
      description: "Olma ko'chati - eng mashhur mevali daraxt. Har yili mo'l hosil beradi. O'zbekiston iqlimiga juda mos.",
      careGuide: "Olma ko'chatini chuqur o'raga eking. Haftada 2 marta sug'oring. Bahorda o'g'itlang."
    },
    {
      name: "Yong'oq",
      type: 'Mevali daraxt',
      uniqueCode: 'PLT-YNG-002',
      price: 65000,
      stock: 80,
      image: '/plants/yongoq.png',
      description: "Yong'oq daraxti - uzoq umrli, qadrli mevali daraxt. Yog'i va magnezi bilan foydali.",
      careGuide: "Yong'oq ko'chatini keng joyga eking. Sug'orish kamroq talab qiladi."
    },
    {
      name: 'Olcha',
      type: 'Mevali daraxt',
      uniqueCode: 'PLT-OLC-003',
      price: 35000,
      stock: 200,
      image: '/plants/olcha.png',
      description: "Olcha - shirinligi va serhosilligi bilan ajralib turadi. Erta bahorda gullaydi.",
      careGuide: "Olcha quyoshni yaxshi ko'radi. Ochiq joylarga eking. Haftada 2-3 marta sug'oring."
    },
    {
      name: 'Nok',
      type: 'Mevali daraxt',
      uniqueCode: 'PLT-NOK-004',
      price: 50000,
      stock: 120,
      image: '/plants/nok.png',
      description: "Nok daraxti - shirinligi va xushbo'y hidi bilan mashhur mevali daraxt.",
      careGuide: "Nok chuqur ildiz otadi. Katta o'ra qazib eking. Shamoldan himoyalang."
    },
    {
      name: 'Anor',
      type: 'Mevali buta',
      uniqueCode: 'PLT-ANR-005',
      price: 55000,
      stock: 90,
      image: 'https://images.unsplash.com/photo-1615485925600-97237c4fc1ec?w=400',
      description: "Anor - vitaminlarga boy, shifobaxsh meva. Issiq iqlimda yaxshi o'sadi.",
      careGuide: "Anor issiqlikni yaxshi ko'radi. Qishda ildizini mulcha bilan yoping."
    },
    {
      name: 'Uzum',
      type: 'Tok (liana)',
      uniqueCode: 'PLT-UZM-006',
      price: 25000,
      stock: 300,
      image: 'https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=400',
      description: "Uzum - eng ko'p tarqalgan bog' o'simligi. Turli navlari mavjud.",
      careGuide: "Uzum tokini tayanchga bog'lab o'stiring. Kuzda va bahorda budang."
    },
    {
      name: 'Behi',
      type: 'Mevali daraxt',
      uniqueCode: 'PLT-BHI-007',
      price: 40000,
      stock: 100,
      image: 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=400',
      description: "Behi - chidamli va kam parvarishli daraxt. Mevasi xushbo'y va foydali.",
      careGuide: "Behi kam parvarishli daraxt. Haftada 1 marta sug'orish yetarli."
    },
    {
      name: 'Gilos',
      type: 'Mevali daraxt',
      uniqueCode: 'PLT-GIL-008',
      price: 38000,
      stock: 110,
      image: 'https://images.unsplash.com/photo-1528821128474-27f963b062bf?w=400',
      description: "Gilos - erta pisar, mazali mevali daraxt. Bahorda chiroyli gullaydi.",
      careGuide: "Gilos quyoshli joylarda yaxshi o'sadi. Suv turgallanmasligiga e'tibor bering."
    }
  ];

  for (const plant of plants) {
    await prisma.plant.upsert({
      where: { uniqueCode: plant.uniqueCode },
      update: plant,
      create: plant
    });
  }
  console.log(`✅ ${plants.length} ta ko'chat yaratildi`);

  console.log('✅ Seed completed!');
  console.log('\n📝 Demo credentials:');
  console.log('  Tadbirkor: +998901234567 / admin123');
  console.log('  Xaridor:   +998907654321 / admin123');
};

seedData()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
