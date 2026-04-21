import mongoose, { Schema, Document, model, models } from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

// ─── MongoDB ulanish ─────────────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI || '';

// Prevent connection during Next.js build phase
const isBuild = process.env.NEXT_PHASE === 'phase-production-build';

const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) return;
  if (!MONGODB_URI) {
    console.warn('⚠️ MONGODB_URI topilmadi');
    return;
  }
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB ga ulandi');
  } catch (err) {
    console.error('❌ MongoDB ulanish xatosi:', err);
  }
};

if (!isBuild && MONGODB_URI && !mongoose.connection.readyState) {
  connectDB().catch(() => {});
}

// ─── Sxemalar ────────────────────────────────────────────────────────────────

const UserSchema = new Schema({
  _id: { type: String, default: () => `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` },
  name: String,
  phone: { type: String, unique: true },
  password: String,
  telegramId: String,
  role: { type: String, default: 'XARIDOR' },
  avatar: String,
}, { timestamps: true });

const MessageSchema = new Schema({
  _id: { type: String, default: () => `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` },
  senderId: String,
  receiverId: String,
  content: String,
  imageData: String,
}, { timestamps: true });

const PlantSchema = new Schema({
  _id: { type: String, default: () => `plant_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` },
  name: String,
  type: String,
  uniqueCode: { type: String, unique: true },
  image: { type: String, default: '/plants/default.jpg' },
  price: Number,
  stock: { type: Number, default: 0 },
  description: String,
  careGuide: String,
}, { timestamps: true });

const QueueSchema = new Schema({
  _id: { type: String, default: () => `queue_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` },
  userId: String,
  plantId: String,
  tadbirkorId: String,
  position: Number,
  quantity: { type: Number, default: 1 },
  status: { type: String, default: 'WAITING' },
  carPlate: String,
  customerName: String,
  customerPhone: String,
}, { timestamps: true });

const OrderSchema = new Schema({
  _id: { type: String, default: () => `order_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` },
  userId: String,
  plantId: String,
  queueId: { type: String, unique: true },
  quantity: { type: Number, default: 1 },
  totalPrice: Number,
  status: { type: String, default: 'PENDING' },
  paymentMethod: String,
  cardLast4: String,
}, { timestamps: true });

// ─── Modellar ─────────────────────────────────────────────────────────────────

const UserModel    = models.User    || model('User',    UserSchema);
const MessageModel = models.Message || model('Message', MessageSchema);
const PlantModel   = models.Plant   || model('Plant',   PlantSchema);
const QueueModel   = models.Queue   || model('Queue',   QueueSchema);
const OrderModel   = models.Order   || model('Order',   OrderSchema);

// ─── Helper: Prisma-like format ───────────────────────────────────────────────

function toObj(doc: any) {
  if (!doc) return null;
  const o = doc.toObject ? doc.toObject() : { ...doc };
  o.id = o._id;
  delete o._id;
  delete o.__v;
  return o;
}

function buildFilter(where: any) {
  if (!where) return {};
  const filter: any = {};
  for (const key of Object.keys(where)) {
    const val = where[key];
    if (key === 'id') { filter._id = val; continue; }
    if (key === 'OR') {
      filter.$or = val.map((cond: any) => buildFilter(cond));
      continue;
    }
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if (val.in)  { filter[key] = { $in: val.in }; continue; }
      if (val.lt)  { filter[key] = { $lt: val.lt }; continue; }
      if (val.lte) { filter[key] = { $lte: val.lte }; continue; }
      if (val.gt)  { filter[key] = { $gt: val.gt }; continue; }
    }
    filter[key] = val;
  }
  return filter;
}

function buildUpdate(data: any) {
  const $set: any = {};
  const $inc: any = {};
  for (const key of Object.keys(data)) {
    const val = data[key];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if ('increment' in val) { $inc[key] = val.increment; continue; }
      if ('decrement' in val) { $inc[key] = -val.decrement; continue; }
    }
    $set[key] = val;
  }
  const update: any = {};
  if (Object.keys($set).length) update.$set = $set;
  if (Object.keys($inc).length) update.$inc = $inc;
  return update;
}

// ─── Prisma-like API ─────────────────────────────────────────────────────────

async function attachRelations(queue: any) {
  if (!queue) return null;
  const [plant, user, tadbirkor] = await Promise.all([
    PlantModel.findById(queue.plantId).lean(),
    UserModel.findById(queue.userId).lean(),
    queue.tadbirkorId ? UserModel.findById(queue.tadbirkorId).lean() : null,
  ]);
  return {
    ...queue,
    plant: plant ? { ...plant as any, id: (plant as any)._id } : null,
    user: user ? { ...user as any, id: (user as any)._id } : null,
    tadbirkor: tadbirkor ? { ...tadbirkor as any, id: (tadbirkor as any)._id } : null,
  };
}

const prisma = {
  // ── User ──────────────────────────────────────────────────────────────────
  user: {
    findMany: async ({ where, select }: any = {}) => {
      const docs = await UserModel.find(buildFilter(where)).lean();
      return docs.map((d: any) => {
        const o = { ...d, id: d._id };
        delete o._id; delete o.__v;
        if (!select) return o;
        const out: any = {};
        Object.keys(select).forEach(k => { if (select[k]) out[k] = o[k]; });
        return out;
      });
    },
    findUnique: async ({ where }: any) => {
      const doc = await UserModel.findOne(buildFilter(where)).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return o;
    },
    findFirst: async ({ where }: any) => {
      const doc = await UserModel.findOne(buildFilter(where)).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return o;
    },
    create: async ({ data }: any) => {
      const doc = await UserModel.create(data);
      return toObj(doc);
    },
    upsert: async ({ where, create }: any) => {
      let doc = await UserModel.findOne(buildFilter(where)).lean();
      if (!doc) {
        doc = await UserModel.create(create);
        return toObj(doc);
      }
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return o;
    },
    update: async ({ where, data, select }: any) => {
      const update = buildUpdate(data);
      const doc = await UserModel.findOneAndUpdate(buildFilter(where), update, { new: true }).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      if (!select) return o;
      const out: any = {};
      Object.keys(select).forEach(k => { if (select[k]) out[k] = o[k]; });
      return out;
    },
  },

  // ── Plant ─────────────────────────────────────────────────────────────────
  plant: {
    findMany: async ({ orderBy }: any = {}) => {
      const sort: any = orderBy?.createdAt === 'asc' ? { createdAt: 1 } : { createdAt: -1 };
      const docs = await PlantModel.find().sort(sort).lean();
      return docs.map((d: any) => { const o = { ...d, id: d._id }; delete o._id; delete o.__v; return o; });
    },
    findUnique: async ({ where }: any) => {
      const filter = buildFilter(where);
      const doc = await PlantModel.findOne(filter).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return o;
    },
    create: async ({ data }: any) => {
      const doc = await PlantModel.create(data);
      return toObj(doc);
    },
    upsert: async ({ where, create, update }: any) => {
      const existing = await PlantModel.findOne(buildFilter(where)).lean();
      if (!existing) {
        const doc = await PlantModel.create(create);
        return toObj(doc);
      }
      const doc = await PlantModel.findByIdAndUpdate((existing as any)._id, buildUpdate(update), { new: true }).lean();
      const o: any = { ...doc, id: (doc as any)!._id };
      delete o._id; delete o.__v;
      return o;
    },
    update: async ({ where, data }: any) => {
      const doc = await PlantModel.findOneAndUpdate(buildFilter(where), buildUpdate(data), { new: true }).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return o;
    },
    delete: async ({ where }: any) => {
      const doc = await PlantModel.findOneAndDelete(buildFilter(where)).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return o;
    },
  },

  // ── Queue ─────────────────────────────────────────────────────────────────
  queue: {
    findMany: async ({ where, orderBy, include }: any = {}) => {
      const sort: any = orderBy?.position === 'desc' ? { position: -1 } : { position: 1 };
      const docs = await QueueModel.find(buildFilter(where)).sort(sort).lean();
      const rows = docs.map((d: any) => { const o = { ...d, id: d._id }; delete o._id; delete o.__v; return o; });
      return Promise.all(rows.map(attachRelations));
    },
    findFirst: async ({ where, orderBy }: any = {}) => {
      const sort: any = orderBy?.position === 'desc' ? { position: -1 } : { position: 1 };
      const doc = await QueueModel.findOne(buildFilter(where)).sort(sort).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return attachRelations(o);
    },
    findUnique: async ({ where }: any) => {
      const doc = await QueueModel.findOne(buildFilter(where)).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return attachRelations(o);
    },
    count: async ({ where }: any = {}) => {
      return QueueModel.countDocuments(buildFilter(where));
    },
    create: async ({ data }: any) => {
      const doc = await QueueModel.create(data);
      const o = toObj(doc);
      return attachRelations(o);
    },
    update: async ({ where, data }: any) => {
      const doc = await QueueModel.findOneAndUpdate(buildFilter(where), buildUpdate(data), { new: true }).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return attachRelations(o);
    },
    delete: async ({ where }: any) => {
      const doc = await QueueModel.findOneAndDelete(buildFilter(where)).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return o;
    },
  },

  // ── Order ─────────────────────────────────────────────────────────────────
  order: {
    create: async ({ data }: any) => {
      const doc = await OrderModel.create(data);
      const o = toObj(doc);
      const [plant, user] = await Promise.all([
        PlantModel.findById(o.plantId).lean(),
        UserModel.findById(o.userId).lean(),
      ]);
      return { ...o, plant: plant ? { ...plant as any, id: (plant as any)._id } : null, user: user ? { ...user as any, id: (user as any)._id } : null };
    },
    findUnique: async ({ where }: any) => {
      const doc = await OrderModel.findOne(buildFilter(where)).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      const [plant, user] = await Promise.all([
        PlantModel.findById(o.plantId).lean(),
        UserModel.findById(o.userId).lean(),
      ]);
      return { ...o, plant: plant ? { ...plant as any, id: (plant as any)._id } : null, user: user ? { ...user as any, id: (user as any)._id } : null };
    },
    findFirst: async ({ where }: any) => {
      const doc = await OrderModel.findOne(buildFilter(where)).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      const [plant, user] = await Promise.all([
        PlantModel.findById(o.plantId).lean(),
        UserModel.findById(o.userId).lean(),
      ]);
      return { ...o, plant: plant ? { ...plant as any, id: (plant as any)._id } : null, user: user ? { ...user as any, id: (user as any)._id } : null };
    },
    findMany: async ({ where, orderBy }: any = {}) => {
      const sort: any = orderBy?.createdAt === 'desc' ? { createdAt: -1 } : { createdAt: 1 };
      const docs = await OrderModel.find(buildFilter(where)).sort(sort).lean();
      return Promise.all(docs.map(async (doc: any) => {
        const o = { ...doc, id: doc._id };
        delete o._id; delete o.__v;
        const [plant, user] = await Promise.all([
          PlantModel.findById(o.plantId).lean(),
          UserModel.findById(o.userId).lean(),
        ]);
        return { ...o, plant: plant ? { ...plant as any, id: (plant as any)._id } : null, user: user ? { ...user as any, id: (user as any)._id } : null };
      }));
    },
    update: async ({ where, data }: any) => {
      const doc = await OrderModel.findOneAndUpdate(buildFilter(where), buildUpdate(data), { new: true }).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      const [plant, user] = await Promise.all([
        PlantModel.findById(o.plantId).lean(),
        UserModel.findById(o.userId).lean(),
      ]);
      return { ...o, plant: plant ? { ...plant as any, id: (plant as any)._id } : null, user: user ? { ...user as any, id: (user as any)._id } : null };
    },
  },

  // ── Message ───────────────────────────────────────────────────────────────
  message: {
    findMany: async ({ where, orderBy }: any = {}) => {
      const sort: any = orderBy?.createdAt === 'desc' ? { createdAt: -1 } : { createdAt: 1 };
      const docs = await MessageModel.find(buildFilter(where)).sort(sort).lean();
      return Promise.all(docs.map(async (doc: any) => {
        const o = { ...doc, id: doc._id };
        delete o._id; delete o.__v;
        const sender = await UserModel.findById(o.senderId).lean();
        return { ...o, sender: sender ? { id: (sender as any)._id, name: (sender as any).name, role: (sender as any).role } : null };
      }));
    },
    findFirst: async ({ where, orderBy }: any = {}) => {
      const sort: any = orderBy?.createdAt === 'desc' ? { createdAt: -1 } : { createdAt: 1 };
      const doc = await MessageModel.findOne(buildFilter(where)).sort(sort).lean();
      if (!doc) return null;
      const o: any = { ...doc, id: (doc as any)._id };
      delete o._id; delete o.__v;
      return o;
    },
    create: async ({ data }: any) => {
      const doc = await MessageModel.create(data);
      const o = toObj(doc);
      const sender = await UserModel.findById(o.senderId).lean();
      return { ...o, sender: sender ? { id: (sender as any)._id, name: (sender as any).name, role: (sender as any).role } : null };
    },
  },

  async $transaction(callback: any) {
    return callback(prisma);
  },

  async $disconnect() {
    await mongoose.disconnect();
  },
};

export default prisma;
