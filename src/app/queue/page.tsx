"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import api from "@/lib/api";
import {
  Users,
  Timer,
  CheckCircle2,
  XCircle,
  Bell,
  Leaf,
  ArrowRight,
  Loader2,
  Phone,
  ShoppingBag,
  X,
  AlertTriangle,
  RefreshCcw
} from "lucide-react";
import Link from "next/link";
import { io } from "socket.io-client";
import socket from "@/lib/socket";
import LiveTracker from "@/components/LiveTracker";
import MyPlantsSection from "@/components/MyPlantsSection";
import PaymentModal from "@/components/PaymentModal";

export default function QueuePage() {
  const [myQueues, setMyQueues] = useState([]);
  const [liveQueues, setLiveQueues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const userRef = useRef<any>(null);
  const [selectedQueue, setSelectedQueue] = useState<any>(null);
  const [cancelling, setCancelling] = useState(false);
  const [payingQueueId, setPayingQueueId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const requests = [api.get("/queue/stats")];
      if (token) requests.push(api.get("/queue/my"));
      const [, myRes] = await Promise.all(requests);
      if (token && myRes) setMyQueues(myRes.data);
    } catch (err: any) {
      if (err.response?.status !== 401) console.error("Xato:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      setUser(parsed);
      userRef.current = parsed;
    }

    fetchData();

    if (!socket.connected) socket.connect();
    socket.on("queue-updated", fetchData);
    socket.on("queue-status-changed", ({ userId }: { userId: string }) => {
      if (userRef.current && userId === userRef.current.id) fetchData();
    });

    return () => {
      socket.off("queue-updated", fetchData);
      socket.off("queue-status-changed");
    };
  }, [fetchData]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "WAITING": return "bg-orange-100 text-orange-600 border-orange-200";
      case "CALLED": return "bg-blue-100 text-blue-600 border-blue-200 animate-pulse";
      case "COMPLETED": return "bg-green-100 text-green-600 border-green-200";
      case "CANCELLED": return "bg-red-100 text-red-600 border-red-200";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  const cancelQueue = async (id: string) => {
    setCancelling(true);
    try {
      await api.patch(`/queue/${id}/cancel`);
      setSelectedQueue(null);
      const myRes = await api.get("/queue/my");
      setMyQueues(myRes.data);
    } catch (err: any) {
      console.error("Bekor qilishda xato:", err?.response?.data?.message || err?.message || err);
    } finally {
      setCancelling(false);
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "WAITING": return "Kutilmoqda";
      case "CALLED": return "Sizni Chaqirishyapti!";
      case "COMPLETED": return "Yakunlangan";
      case "CANCELLED": return "Bekor qilingan";
      default: return status;
    }
  };

  return (
    <>
    {/* To'lov modali */}
    {payingQueueId && (
      <PaymentModal
        queueId={payingQueueId}
        onClose={() => setPayingQueueId(null)}
        onSuccess={() => { setPayingQueueId(null); fetchData(); }}
      />
    )}

    {/* Navbat tafsilotlari modali */}
    {selectedQueue && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={() => setSelectedQueue(null)}
      >
        <div
          className="glass rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl border border-primary/10 space-y-6"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Yopish */}
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-secondary">Navbat Tafsilotlari</h2>
            <button
              onClick={() => setSelectedQueue(null)}
              className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center hover:bg-secondary/20 transition-colors"
            >
              <X className="w-5 h-5 text-secondary" />
            </button>
          </div>

          {/* Ko'chat rasmi va nomi */}
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0 border-2 border-white shadow-lg">
              <img src={selectedQueue.plant.image} alt={selectedQueue.plant.name} className="w-full h-full object-cover" />
            </div>
            <div>
              <h3 className="text-xl font-black text-secondary">{selectedQueue.plant.name}</h3>
              <p className="text-xs font-bold text-secondary/40 uppercase tracking-widest">{selectedQueue.plant.uniqueCode}</p>
              <div className={`mt-2 inline-block px-3 py-1 rounded-full border text-xs font-black uppercase tracking-widest ${getStatusColor(selectedQueue.status)}`}>
                {getStatusText(selectedQueue.status)}
              </div>
            </div>
          </div>

          {/* Ma'lumotlar */}
          <div className="grid grid-cols-3 gap-4 p-5 bg-secondary/5 rounded-2xl">
            <div className="text-center">
              <div className="text-[10px] font-black text-secondary/40 uppercase tracking-widest">O'rni</div>
              <div className="text-3xl font-black text-secondary">{selectedQueue.position}</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] font-black text-secondary/40 uppercase tracking-widest">Oldinda</div>
              <div className="text-3xl font-black text-primary">{selectedQueue.aheadCount}</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] font-black text-secondary/40 uppercase tracking-widest">Soni</div>
              <div className="text-3xl font-black text-secondary">{selectedQueue.quantity}</div>
            </div>
          </div>

          {/* Bekor qilish tugmasi — faqat aktiv navbatlar uchun */}
          {(selectedQueue.status === "WAITING" || selectedQueue.status === "CALLED") && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-4 bg-orange-50 rounded-2xl border border-orange-200">
                <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-orange-700 font-medium">Navbatni bekor qilsangiz, qayta navbatga turishingiz kerak bo'ladi.</p>
              </div>
              <button
                onClick={() => cancelQueue(selectedQueue.id)}
                disabled={cancelling}
                className="w-full flex items-center justify-center gap-2 py-4 bg-red-500 hover:bg-red-600 text-white font-black rounded-2xl transition-colors shadow-lg shadow-red-500/20 disabled:opacity-60"
              >
                {cancelling ? <Loader2 className="w-5 h-5 animate-spin" /> : <XCircle className="w-5 h-5" />}
                {cancelling ? "Bekor qilinmoqda..." : "Navbatni Bekor Qilish"}
              </button>
            </div>
          )}
        </div>
      </div>
    )}
    <div className="min-h-screen bg-[#F7F9F7]"><div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 rounded-full text-primary font-black text-[10px] uppercase tracking-widest mb-2">
              <Users className="w-3 h-3" /> Jonli Navbat
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-secondary tracking-tight">Mening <span className="text-primary">Navbatim</span></h1>
            <p className="text-secondary/40 text-sm font-medium mt-1">Real-vaqtda kuzating — chaqirilganda darhol dalaga chiqing.</p>
          </div>
          <button
            onClick={() => { setLoading(true); fetchData(); }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-secondary/50 hover:text-secondary border border-secondary/10 hover:border-secondary/20 transition-all bg-white shadow-sm flex-shrink-0"
          >
            <RefreshCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Yangilash</span>
          </button>
        </div>

        {/* LiveTracker — faqat login qilingan xaridorlar uchun */}
        {user && myQueues.length > 0 && (
          <LiveTracker userId={user.id} activeQueues={myQueues} />
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="font-bold text-sm text-secondary/30">Yuklanmoqda...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* My Active Queues */}
            <div className="lg:col-span-2 space-y-4">
              {myQueues.length > 0 ? (
                myQueues.map((q: any) => (
                  <div
                    key={q.id}
                    onClick={() => setSelectedQueue(q)}
                    className="bg-white rounded-2xl border border-secondary/8 hover:border-primary/20 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 cursor-pointer overflow-hidden group"
                  >
                    {/* CALLED banner */}
                    {q.status === "CALLED" && (
                      <div className="px-5 py-2.5 bg-blue-600 flex items-center gap-2 animate-pulse">
                        <Bell className="w-4 h-4 text-white" />
                        <span className="text-white font-black text-xs uppercase tracking-widest">Sizning navbatingiz keldi!</span>
                      </div>
                    )}

                    <div className="flex items-center gap-4 p-4 md:p-5">
                      {/* Image */}
                      <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden flex-shrink-0 border border-secondary/10">
                        <img
                          src={q.plant.image}
                          alt={q.plant.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>

                      {/* Main info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-black text-secondary text-base md:text-lg leading-tight truncate group-hover:text-primary transition-colors">{q.plant.name}</h3>
                          <span className={`px-2.5 py-1 rounded-full border font-black text-[10px] uppercase tracking-wide flex-shrink-0 ${getStatusColor(q.status)}`}>
                            {getStatusText(q.status)}
                          </span>
                        </div>
                        <p className="text-secondary/40 text-[10px] font-bold uppercase tracking-wide mb-3 truncate">
                          #{q.plant.uniqueCode}{q.tadbirkor ? ` · ${q.tadbirkor.name}` : ""}
                        </p>

                        {/* Stats row */}
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1.5">
                            <div className="w-6 h-6 rounded-lg bg-secondary/5 flex items-center justify-center">
                              <Users className="w-3 h-3 text-secondary/40" />
                            </div>
                            <div>
                              <div className="text-[9px] font-black text-secondary/30 uppercase leading-none">O'rni</div>
                              <div className="text-sm font-black text-secondary leading-none">{q.position}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-6 h-6 rounded-lg bg-primary/5 flex items-center justify-center">
                              <Timer className="w-3 h-3 text-primary/60" />
                            </div>
                            <div>
                              <div className="text-[9px] font-black text-secondary/30 uppercase leading-none">Oldinda</div>
                              <div className="text-sm font-black text-primary leading-none">{q.aheadCount}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-6 h-6 rounded-lg bg-secondary/5 flex items-center justify-center">
                              <ShoppingBag className="w-3 h-3 text-secondary/40" />
                            </div>
                            <div>
                              <div className="text-[9px] font-black text-secondary/30 uppercase leading-none">Soni</div>
                              <div className="text-sm font-black text-secondary leading-none">{q.quantity} ta</div>
                            </div>
                          </div>

                          {/* Action buttons */}
                          {q.status === "CALLED" && (
                            <button
                              onClick={e => { e.stopPropagation(); setPayingQueueId(q.id); }}
                              className="ml-auto px-4 py-2 eco-gradient text-white font-bold rounded-xl hover:opacity-90 transition-opacity shadow-md flex items-center gap-1.5 text-xs whitespace-nowrap"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" /> To'lov
                            </button>
                          )}
                          {q.status === "WAITING" && (
                            <button
                              onClick={e => { e.stopPropagation(); setPayingQueueId(q.id); }}
                              className="ml-auto px-3 py-1.5 border border-primary/20 text-primary font-bold rounded-xl hover:bg-primary/5 transition-colors flex items-center gap-1.5 text-xs whitespace-nowrap"
                            >
                              Online To'lov
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-16 bg-white rounded-2xl border border-dashed border-secondary/15 text-center space-y-4">
                  <div className="w-14 h-14 bg-primary/5 rounded-2xl flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-7 h-7 text-primary/30" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-secondary/40">Hozircha navbatda emassiz</h3>
                    <p className="text-secondary/30 text-sm font-medium">Ko'chat tanlang va navbatga turing</p>
                  </div>
                  <Link
                    href="/plants"
                    className="inline-flex items-center gap-2 px-6 py-3 eco-gradient text-white rounded-xl font-black text-sm shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
                  >
                    Ko'chat Tanlash <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>

            {/* Sidebar info */}
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-secondary/8 p-5 space-y-4">
                <h3 className="text-sm font-black text-secondary uppercase tracking-widest">Ma'lumot</h3>
                <div className="space-y-3">
                  {[
                    { icon: CheckCircle2, color: "bg-emerald-50 text-primary", title: "Navbat Kelishi", desc: "Status ko'k rangga o'zgarganda sizga xabar yuboriladi." },
                    { icon: Bell, color: "bg-blue-50 text-blue-600", title: "Telegram Bot", desc: "Sotib olgandan so'ng qo'llanmani Telegram orqali oling." },
                    { icon: Timer, color: "bg-orange-50 text-orange-500", title: "Kutish Vaqti", desc: "Har bir mijoz o'rtacha 5–10 daqiqa vaqt sarflaydi." },
                  ].map(({ icon: Icon, color, title, desc }) => (
                    <div key={title} className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center ${color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-secondary">{title}</div>
                        <p className="text-[11px] text-secondary/50 font-medium leading-relaxed mt-0.5">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-secondary/5">
                  <div className="flex items-center gap-3 p-3 bg-secondary rounded-xl text-white">
                    <Phone className="w-4 h-4 text-accent flex-shrink-0" />
                    <div>
                      <div className="text-[10px] font-bold text-white/50 leading-none">Bog'laning</div>
                      <div className="text-sm font-black">+998 90 123 45 67</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* My Plants + Care Guides — faqat login bo'lgan xaridorlar */}
        {user && (
          <div className="space-y-6 pt-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 eco-gradient rounded-xl flex items-center justify-center">
                <Leaf className="w-4 h-4 text-white" />
              </div>
              <h2 className="text-2xl font-black text-secondary tracking-tight">
                Mening Ko'chatlarim
              </h2>
            </div>
            <p className="text-secondary/40 text-sm font-medium -mt-3">
              Sotib olgan ko'chatlaringiz va ekish qo'llanmalari
            </p>
            <MyPlantsSection userId={user.id} />
          </div>
        )}
      </div>
    </div></div>
    </>
  );
}
