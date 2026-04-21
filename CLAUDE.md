# Ko'chat Bozor — Monorepo

O'zbekistonning birinchi raqamli ko'chat bozori va navbat boshqaruv tizimi.

## Tuzilma

```
imtihon/
├── backend/   # Express + TypeScript + Prisma + Socket.io
└── frontend/  # Next.js 16 + React 19 + Tailwind v4
```

## Ishga tushirish

```bash
# Backend
cd backend && npm install && npx prisma generate && npx ts-node src/seed.ts && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

- Backend: http://localhost:5000
- Frontend: http://localhost:3000

## Arxitektura

### Backend (`backend/src/`)
- `server.ts` — Express app, Socket.io, route mounting, Telegram bot
- `controllers/` — authController, plantController, queueController, orderController
- `routes/` — auth, plants, queue, order routes
- `middleware/auth.ts` — JWT verification
- `services/telegramBot.ts` — Telegram bot integratsiyasi
- `prisma/schema.prisma` — DB sxemasi (User, Plant, Queue, Order)

### Frontend (`frontend/src/`)
- `app/` — Next.js App Router sahifalari
- `components/Navbar.tsx` — Navigatsiya, bildirishnomalar (Socket.io)
- `lib/api.ts` — Axios instance, JWT interceptor

## DB Modellari

| Model | Asosiy maydonlar |
|-------|-----------------|
| User | id, name, phone (unique), password, role (XARIDOR/TADBIRKOR) |
| Plant | id, name, type, uniqueCode, price, stock |
| Queue | id, userId, plantId, position, status (WAITING/CALLED/COMPLETED/CANCELLED) |
| Order | id, userId, plantId, queueId, quantity, totalPrice |

## Rollar

- `XARIDOR` — Mijoz: navbatga kirish, o'simliklarga qarash
- `TADBIRKOR` — Sotuvchi: inventar boshqarish, dashboard, bildirishnomalar

## Demo foydalanuvchilar (seed)

| Role | Telefon | Parol |
|------|---------|-------|
| TADBIRKOR | +998901234567 | admin123 |
| XARIDOR | +998907654321 | admin123 |

## API Endpointlari

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

GET    /api/plants
GET    /api/plants/:id
POST   /api/plants
PUT    /api/plants/:id
DELETE /api/plants/:id

POST   /api/queue/join
GET    /api/queue/stats
GET    /api/queue/my
GET    /api/queue/:plantId
PATCH  /api/queue/:id

GET    /api/health
```

## Socket.io Eventlar

| Event | Yo'nalish | Tavsif |
|-------|-----------|--------|
| `join-queue` | Client→Server | Navbat xonasiga qo'shilish |
| `queue-updated` | Server→Client | Navbat yangilandi |
| `queue-status-changed` | Server→Client | Status o'zgardi |
| `new-notification` | Server→Client | TADBIRKOR uchun xabarnoma |

## Muhit o'zgaruvchilari (`backend/.env`)

```
PORT=5000
JWT_SECRET=...
DATABASE_URL=file:./prisma/dev.db
TELEGRAM_BOT_TOKEN=...
FRONTEND_URL=http://localhost:3000
```

## Muhim eslatmalar

- Next.js v16 — breaking changes bor, `frontend/AGENTS.md` ni o'qi
- Tailwind v4 — `@import "tailwindcss"` sintaksisi (v3 emas)
- JWT 7 kun amal qiladi, localStorage da saqlanadi
- Socket.io CORS `FRONTEND_URL` ga ruxsat beradi
