"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { io, Socket } from "socket.io-client";
import socket from "@/lib/socket";
import { ArrowLeft, Send, Camera, Image as ImageIcon, Smile, Loader2, X, Bell } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

const EMOJIS = ["😊","😂","❤️","👍","🙏","😍","🌱","🌿","🍎","🌸","✅","🔥","💯","😢","😮","🤔"];

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content?: string | null;
  imageData?: string | null;
  createdAt: string;
  sender: { id: string; name: string; role: string };
}

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const img = document.createElement("img");
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 800;
      let w = img.width, h = img.height;
      if (w > MAX || h > MAX) {
        if (w > h) { h = Math.round((h * MAX) / w); w = MAX; }
        else { w = Math.round((w * MAX) / h); h = MAX; }
      }
      canvas.width = w; canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Rasm o'qilmadi")); };
    img.src = url;
  });
}

export default function ChatRoomPage() {
  const { partnerId } = useParams() as { partnerId: string };
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [partner, setPartner] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const scrollBottom = () => bottomRef.current?.scrollIntoView({ behavior: "smooth" });

  const fetchMessages = useCallback(async () => {
    try {
      const { data } = await api.get<Message[]>(`/chat/${partnerId}`);
      setMessages(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [partnerId]);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (!stored) { router.push("/auth/login"); return; }
    const u = JSON.parse(stored);
    setUser(u);

    api.get(`/auth/user/${partnerId}`).then(r => setPartner(r.data)).catch(console.error);

    fetchMessages();

    if (!socket.connected) socket.connect();

    const joinRooms = () => {
      socket.emit("join-chat", u.id);
      if (u.role === "TADBIRKOR") socket.emit("join-tadbirkor", u.id);
    };
    socket.on("connect", joinRooms);
    if (socket.connected) joinRooms();

    socket.on("new-message", (msg: Message) => {
      if (
        (msg.senderId === u.id && msg.receiverId === partnerId) ||
        (msg.senderId === partnerId && msg.receiverId === u.id)
      ) {
        setMessages(prev => {
          if (prev.find(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      } else if (msg.senderId !== u.id) {
        // Boshqa suhbatdan xabar keldi
        toast.info(`💬 ${msg.sender?.name || "Yangi xabar"}`, {
          description: msg.imageData ? "📷 Rasm yubordi" : (msg.content || ""),
          duration: 5000,
          action: { label: "Ko'rish", onClick: () => router.push(`/chat/${msg.senderId}`) },
        });
      }
    });

    socket.on("new-notification", (notif: any) => {
      setNotifications(prev => [notif, ...prev].slice(0, 10));
      if (notif?.type === "CANCELLED") {
        toast.error(notif.title, { description: notif.message, duration: 5000 });
      } else {
        toast.success(notif.title, { description: notif.message, duration: 5000 });
      }
    });

    if (u.role === "TADBIRKOR") {
      socket.on("queue-updated", () => {
        toast.info("Navbat yangilandi", { duration: 3000 });
      });
    }

    if (u.role === "XARIDOR") {
      socket.on("queue-status-changed", (data: { queueId: string; status: string; userId: string }) => {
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
      socket.off("queue-updated");
      socket.off("queue-status-changed");
    };
  }, [partnerId, router, fetchMessages]);

  useEffect(() => { scrollBottom(); }, [messages]);

  useEffect(() => {
    if (!partner && messages.length > 0) {
      const other = messages.find(m => m.senderId !== user?.id)?.sender;
      if (other) setPartner(other);
    }
  }, [messages, partner, user]);

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) { toast.error("Rasm 15MB dan kichik bo'lishi kerak"); return; }
    try {
      const compressed = await compressImage(file);
      setImagePreview(compressed);
    } catch {
      toast.error("Rasmni o'qishda xato yuz berdi");
    }
  };

  const handleSend = async () => {
    if (!text.trim() && !imagePreview) return;
    if (!user) return;
    setSending(true);
    try {
      const { data: msg } = await api.post<Message>("/chat", {
        receiverId: partnerId,
        content: text.trim() || null,
        imageData: imagePreview || null,
      });
      setMessages(prev => prev.find(m => m.id === msg.id) ? prev : [...prev, msg]);
      setText("");
      setImagePreview(null);
      setShowEmoji(false);
      if (fileRef.current) fileRef.current.value = "";
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Xabar yuborishda xato");
    } finally { setSending(false); }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  if (!user) return null;

  return (
    <div className="fixed inset-0 flex flex-col" style={{ background: "#0D1117", color: "#E6EDF3" }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#30363D] flex-shrink-0" style={{ background: "#161B22" }}>
        <Link href="/chat" className="p-2 rounded-xl hover:bg-white/5 text-[#8B949E] transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        {partner?.avatar ? (
          <img src={partner.avatar} alt="" className="w-10 h-10 rounded-xl object-cover flex-shrink-0" />
        ) : (
          <div className="w-10 h-10 rounded-xl bg-emerald-600/20 flex items-center justify-center text-emerald-400 font-black flex-shrink-0">
            {partner?.name?.charAt(0) ?? "?"}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="font-bold text-white text-sm truncate">{partner?.name ?? "..."}</div>
          <div className="text-[11px] text-[#8B949E]">{partner?.role === "TADBIRKOR" ? "Tadbirkor" : "Xaridor"}</div>
        </div>

        {/* Bildirishnomalar */}
        {user && (
          <div className="relative flex-shrink-0">
            <button
              onClick={() => setNotifOpen(v => !v)}
              className="p-2 rounded-xl hover:bg-white/5 text-[#8B949E] hover:text-white transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center animate-bounce">
                  {notifications.length > 9 ? "9+" : notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[#30363D] shadow-2xl z-50 overflow-hidden"
                style={{ background: "#161B22" }}
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#30363D]">
                  <span className="text-xs font-black text-white uppercase tracking-widest">Bildirishnomalar</span>
                  <button
                    onClick={() => { setNotifications([]); setNotifOpen(false); }}
                    className="text-[10px] font-bold text-emerald-400 hover:underline"
                  >
                    Tozalash
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-[#484F58] text-xs font-bold">Yangi xabarlar yo'q</div>
                  ) : (
                    notifications.map((n, i) => (
                      <div key={i} className="px-4 py-3 border-b border-[#30363D]/40 hover:bg-white/[0.02] transition-colors">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wide">{n.title}</span>
                          <span className="text-[9px] text-[#484F58]">
                            {new Date(n.timestamp).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="text-xs text-[#8B949E] leading-relaxed">{n.message}</p>
                        {n.total && (
                          <div className="text-[10px] font-black text-[#484F58] mt-1">Jami: {n.total.toLocaleString()} so'm</div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" onClick={() => { setShowEmoji(false); setNotifOpen(false); }}>
        {loading ? (
          <div className="flex items-center justify-center py-20 gap-3 text-[#8B949E]">
            <Loader2 className="w-5 h-5 animate-spin" /> Yuklanmoqda...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2 text-[#484F58]">
            <p className="font-bold text-sm">Suhbatni boshlang!</p>
          </div>
        ) : (
          messages.map(msg => {
            const isMine = msg.senderId === user.id;
            return (
              <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                  isMine
                    ? "bg-emerald-600 text-white rounded-br-sm"
                    : "bg-[#161B22] border border-[#30363D] text-[#E6EDF3] rounded-bl-sm"
                }`}>
                  {msg.imageData && (
                    <img
                      src={msg.imageData}
                      alt=""
                      className="rounded-xl max-w-full mb-1 max-h-64 object-cover cursor-pointer"
                      onClick={() => window.open(msg.imageData!, "_blank")}
                    />
                  )}
                  {msg.content && (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                  )}
                  <div className={`text-[10px] mt-1 ${isMine ? "text-emerald-200/70" : "text-[#484F58]"} text-right`}>
                    {new Date(msg.createdAt).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Image preview */}
      {imagePreview && (
        <div className="px-4 pb-2 flex-shrink-0">
          <div className="relative inline-block">
            <img src={imagePreview} alt="" className="h-24 rounded-xl object-cover border border-[#30363D]" />
            <button
              onClick={() => { setImagePreview(null); if (fileRef.current) fileRef.current.value = ""; }}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center"
            >
              <X className="w-3 h-3 text-white" />
            </button>
          </div>
        </div>
      )}

      {/* Emoji picker */}
      {showEmoji && (
        <div className="px-4 pb-2 flex-shrink-0">
          <div className="flex flex-wrap gap-2 p-3 rounded-2xl border border-[#30363D]" style={{ background: "#161B22" }}>
            {EMOJIS.map(e => (
              <button
                key={e}
                onClick={() => setText(t => t + e)}
                className="text-2xl hover:scale-125 transition-transform"
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-3 border-t border-[#30363D] flex-shrink-0" style={{ background: "#161B22" }}>
        <div className="flex items-end gap-2">
          <input type="file" accept="image/*" ref={fileRef} onChange={handleImage} className="hidden" />
          
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center justify-center p-2.5 rounded-xl bg-emerald-600/10 text-emerald-400 hover:bg-emerald-600/20 transition-all flex-shrink-0 gap-2"
            title="Rasm yuborish"
          >
            <Camera className="w-5 h-5" />
          </button>

          <button
            onClick={() => setShowEmoji(v => !v)}
            className={`p-2.5 rounded-xl transition-all flex-shrink-0 ${showEmoji ? "text-emerald-400 bg-emerald-400/10" : "text-[#8B949E] hover:text-emerald-400 hover:bg-white/5"}`}
            title="Emoji"
          >
            <Smile className="w-5 h-5" />
          </button>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Xabar yozing..."
            rows={1}
            className="flex-1 resize-none px-4 py-2.5 rounded-2xl border border-[#30363D] text-sm text-[#E6EDF3] outline-none focus:border-emerald-500 transition-colors placeholder:text-[#484F58]"
            style={{ background: "#0D1117", maxHeight: "120px" }}
          />
          <button
            onClick={handleSend}
            disabled={sending || (!text.trim() && !imagePreview)}
            className="p-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 transition-all flex-shrink-0"
          >
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
