"use client";

import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import socket from "@/lib/socket";
import { Leaf, ChevronDown, ChevronUp, BookOpen, ShoppingBag, Loader2 } from "lucide-react";

type Order = {
  id: string;
  quantity: number;
  totalPrice: number;
  createdAt: string;
  plant: {
    id: string;
    name: string;
    image?: string;
    careGuide: string;
    uniqueCode: string;
  };
};

export default function MyPlantsSection({ userId }: { userId: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get("/orders/my");
      setOrders(res.data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();

    if (!socket.connected) socket.connect();
    socket.emit("join-xaridor", userId);

    // Yangi buyurtma yaratilganda ro'yxatni yangilaymiz
    const onOrderCreated = ({ userId: uid }: { userId: string }) => {
      if (uid === userId) fetchOrders();
    };
    socket.on("order-created", onOrderCreated);

    return () => {
      socket.off("order-created", onOrderCreated);
    };
  }, [userId, fetchOrders]);

  const toggle = (id: string) =>
    setExpanded((p) => ({ ...p, [id]: !p[id] }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="glass rounded-[2.5rem] p-14 text-center border border-dashed border-primary/20 space-y-4">
        <div className="w-16 h-16 bg-primary/5 rounded-full flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8 text-primary/30" />
        </div>
        <p className="text-secondary/40 font-black italic">
          Hali sotib olingan ko'chatlar yo'q
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const isOpen = expanded[order.id];
        return (
          <div
            key={order.id}
            className="glass rounded-[2rem] border border-primary/10 overflow-hidden shadow-lg transition-all duration-300"
          >
            {/* Header row */}
            <button
              onClick={() => toggle(order.id)}
              className="w-full flex items-center gap-5 p-6 text-left hover:bg-primary/5 transition-colors"
            >
              {order.plant.image ? (
                <img
                  src={order.plant.image}
                  alt={order.plant.name}
                  className="w-14 h-14 rounded-xl object-cover border-2 border-white shadow-md flex-shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Leaf className="w-7 h-7 text-primary" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <h4 className="font-black text-secondary text-lg truncate">
                  {order.plant.name}
                </h4>
                <p className="text-xs text-secondary/40 font-bold uppercase tracking-widest">
                  {order.quantity} ta • {(order.totalPrice ?? 0).toLocaleString()} so'm
                </p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="flex items-center gap-1 px-3 py-1.5 bg-primary/10 text-primary rounded-full text-xs font-black">
                  <BookOpen className="w-3.5 h-3.5" />
                  Qo'llanma
                </span>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-secondary/40" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-secondary/40" />
                )}
              </div>
            </button>

            {/* Care guide — animated expand */}
            {isOpen && (
              <div className="px-6 pb-6 border-t border-secondary/5">
                <div className="pt-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Leaf className="w-4 h-4 text-primary" />
                    <span className="text-xs font-black uppercase tracking-widest text-primary">
                      Ekish Qo'llanmasi
                    </span>
                  </div>
                  <div className="p-5 bg-secondary/5 rounded-2xl">
                    <pre className="whitespace-pre-wrap font-sans text-sm text-secondary/80 leading-relaxed">
                      {order.plant.careGuide}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
