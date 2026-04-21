"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { io } from "socket.io-client";
import socket from "@/lib/socket";
import { MessageCircle, ArrowRight, Loader2, Plus, ArrowLeft, Bell } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

interface Conversation {
  partner: { id: string; name: string; phone: string; role: string; avatar?: string };
  lastMessage: { content?: string; imageData?: string; createdAt: string } | null;
}

export default function ChatListPage() {
  const [convos, setConvos] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [tadbirkorlar, setTadbirkorlar] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (!stored) { router.push("/auth/login"); return; }
    const u = JSON.parse(stored);
    setUser(u);

    // TADBIRKOR uchun cheklov yo'q
    if (u.role !== "TADBIRKOR") {
      if (localStorage.getItem("hasOrdered") !== "true") {
        api.get("/order/my").then((res) => {
          if (res.data?.length > 0) {
            localStorage.setItem("hasOrdered", "true");
          } else {
            router.replace("/plants");
          }
        }).catch(() => router.replace("/plants"));
      }
    }

    api.get("/chat/conversations").then(r => setConvos(r.data)).catch(console.error).finally(() => setLoading(false));

    if (u.role === "XARIDOR") {
      api.get("/auth/tadbirkorlar").then(r => setTadbirkorlar(r.data)).catch(console.error);
    } else if (u.role === "TADBIRKOR") {
      api.get("/auth/xaridorlar").then(r => setTadbirkorlar(r.data)).catch(console.error);
    }

    if (!socket.connected) socket.connect();
    const joinRooms = () => {
      socket.emit("join-chat", u.id);
      if (u.role === "TADBIRKOR") socket.emit("join-tadbirkor", u.id);
    };
    socket.on("connect", joinRooms);
    if (socket.connected) joinRooms();

    socket.on("new-message", (msg: { senderId: string; receiverId: string; sender: { name: string }; content?: string; imageData?: string }) => {
      if (msg.senderId === u.id) return;
      toast.info(`💬 ${msg.sender?.name || "Yangi xabar"}`, {
        description: msg.imageData ? "📷 Rasm yubordi" : (msg.content || ""),
        duration: 5000,
        action: { label: "Ko'rish", onClick: () => router.push(`/chat/${msg.senderId}`) },
      });
      // Suhbatlar ro'yxatini yangilash
      api.get("/chat/conversations").then(r => setConvos(r.data)).catch(console.error);
    });

    socket.on("new-notification", (notif: any) => {
      setNotifications(prev => [notif, ...prev].slice(0, 10));
      if (notif?.type === "CANCELLED") {
        toast.error(notif.title, { description: notif.message, duration: 5000 });
      } else {
        toast.success(notif.title, { description: notif.message, duration: 5000 });
      }
    });

    if (u.role === "XARIDOR") {
      socket.on("queue-status-changed", (data: { status: string; userId: string }) => {
        if (data.userId !== u.id) return;
        if (data.status === "CALLED") {
          toast.success("Navbatingiz keldi!", { description: "Iltimos, kassa oldiga keling.", duration: 8000 });
        } else if (data.status === "CANCELLED") {
          toast.error("Navbatingiz bekor qilindi", { duration: 5000 });
        }
      });
    }

    return () => {
      socket.off("connect", joinRooms);
      socket.off("new-message");
      socket.off("new-notification");
      socket.off("queue-status-changed");
    };
  }, [router]);

  const timeAgo = (d: string) => {
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "hozir";
    if (m < 60) return `${m} daq`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} soat`;
    return `${Math.floor(h / 24)} kun`;
  };

  if (!user) return null;

  return (
    <div className="min-h-screen" style={{ background: "#0D1117", color: "#E6EDF3" }}>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Link
              href={user?.role === "TADBIRKOR" ? "/dashboard" : "/plants"}
              className="p-2 rounded-xl hover:bg-white/5 text-[#8B949E] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-black text-white">Xabarlar</h1>
              <p className="text-[#8B949E] text-sm mt-0.5">Suhbatlar</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
          {user && (
            <div className="relative">
              <button
                onClick={() => setNotifOpen(v => !v)}
                className="p-2.5 rounded-xl hover:bg-white/5 text-[#8B949E] hover:text-white transition-colors relative"
                style={{ background: "#161B22", border: "1px solid #30363D" }}
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center animate-bounce">
                    {notifications.length > 9 ? "9+" : notifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[#30363D] shadow-2xl z-50 overflow-hidden" style={{ background: "#161B22" }}>
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#30363D]">
                    <span className="text-xs font-black text-white uppercase tracking-widest">Bildirishnomalar</span>
                    <button onClick={() => { setNotifications([]); setNotifOpen(false); }} className="text-[10px] font-bold text-emerald-400 hover:underline">Tozalash</button>
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-[#484F58] text-xs font-bold">Yangi xabarlar yo'q</div>
                    ) : notifications.map((n, i) => (
                      <div key={i} className="px-4 py-3 border-b border-[#30363D]/40 hover:bg-white/[0.02]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-black text-emerald-400 uppercase">{n.title}</span>
                          <span className="text-[9px] text-[#484F58]">{new Date(n.timestamp).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                        <p className="text-xs text-[#8B949E]">{n.message}</p>
                        {n.total && <div className="text-[10px] text-[#484F58] mt-1">Jami: {n.total.toLocaleString()} so'm</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {tadbirkorlar.length > 0 && (
            <div className="relative group">
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition-all">
                <Plus className="w-4 h-4" /> Yangi
              </button>
              <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-[#30363D] overflow-hidden shadow-xl z-10 hidden group-hover:block" style={{ background: "#161B22" }}>
                {tadbirkorlar.map((t: any) => (
                  <Link
                    key={t.id}
                    href={`/chat/${t.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors"
                  >
                    {t.avatar ? (
                      <img src={t.avatar} alt={t.name} className="w-8 h-8 rounded-lg object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-emerald-600/20 flex items-center justify-center text-emerald-400 font-black text-sm flex-shrink-0">
                        {t.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-bold text-white">{t.name}</div>
                      <div className="text-xs text-[#8B949E]">{user.role === "TADBIRKOR" ? "Xaridor" : "Tadbirkor"}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-32 gap-3 text-[#8B949E]">
            <Loader2 className="w-6 h-6 animate-spin" /> Yuklanmoqda...
          </div>
        ) : convos.length === 0 ? (
          <div className="flex flex-col items-center py-32 gap-4 text-[#484F58]">
            <MessageCircle className="w-16 h-16" />
            <p className="font-bold">Hali suhbat yo'q</p>
            {tadbirkorlar.length > 0 && (
              <Link href={`/chat/${tadbirkorlar[0]?.id}`} className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-500 transition-all">
                {user.role === "TADBIRKOR" ? "Xaridor bilan gaplashing" : "Tadbirkor bilan gaplashing"}
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {convos.map(({ partner, lastMessage }) => (
              <Link
                key={partner.id}
                href={`/chat/${partner.id}`}
                className="flex items-center gap-4 px-5 py-4 rounded-2xl border border-[#30363D] hover:border-[#484F58] hover:bg-white/[0.02] transition-all"
                style={{ background: "#161B22" }}
              >
                {partner.avatar ? (
                  <img src={partner.avatar} alt={partner.name} className="w-12 h-12 rounded-2xl object-cover flex-shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 flex items-center justify-center text-emerald-400 font-black text-lg flex-shrink-0">
                    {partner.name.charAt(0)}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">{partner.name}</span>
                    {lastMessage && (
                      <span className="text-[11px] text-[#484F58]">{timeAgo(lastMessage.createdAt)}</span>
                    )}
                  </div>
                  <div className="text-xs text-[#8B949E] truncate mt-0.5">
                    {lastMessage
                      ? lastMessage.imageData ? "📷 Rasm" : lastMessage.content
                      : "Xabar yo'q"}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#484F58] flex-shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
