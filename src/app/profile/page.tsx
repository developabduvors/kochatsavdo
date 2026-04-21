"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { 
  User, 
  Phone, 
  Send, 
  Calendar, 
  Shield, 
  ShoppingBag, 
  Leaf, 
  Loader2,
  ChevronRight,
  LogOut,
  Bell,
  ArrowLeft
} from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [stats, setStats] = useState({ activeQueues: 0, totalOrders: 0 });
  const [editingTelegram, setEditingTelegram] = useState(false);
  const [telegramInput, setTelegramInput] = useState("");
  const [savingTelegram, setSavingTelegram] = useState(false);
  const router = useRouter();

  const telegramValue = user?.telegramId?.trim() || "";

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const img = document.createElement("img");
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const MAX = 400;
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
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) { alert("Rasm 15MB dan kichik bo'lishi kerak"); return; }
    
    try {
      setUploadingAvatar(true);
      const compressed = await compressImage(file);
      const res = await api.put("/auth/me", { avatar: compressed });
      setUser(res.data);
      localStorage.setItem("user", JSON.stringify(res.data));
    } catch (err) {
      console.error("Avatar yuklashda xato:", err);
      alert("Rasmni o'zgartirib bo'lmadi");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const storedUser = localStorage.getItem("user");
        if (!storedUser) {
          router.push("/auth/login");
          return;
        }

        const { data } = await api.get("/auth/me");
        setUser(data);
        setTelegramInput(data.telegramId || "");
        
        // Fetch stats
        const [qRes, oRes] = await Promise.all([
          api.get("/queue/my"),
          api.get("/orders/my")
        ]);
        
        setStats({
          activeQueues: qRes.data.filter((q: any) => q.status === "WAITING" || q.status === "CALLED").length,
          totalOrders: oRes.data.length
        });
      } catch (err) {
        console.error("Profil yuklashda xato:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/");
    router.refresh();
  };

  const handleTelegramSave = async () => {
    const cleanedTelegramId = telegramInput.trim();

    try {
      setSavingTelegram(true);
      const { data } = await api.put("/auth/me", {
        telegramId: cleanedTelegramId,
      });

      setUser(data);
      setTelegramInput(data.telegramId || "");
      setEditingTelegram(false);
      localStorage.setItem("user", JSON.stringify(data));
    } catch (err) {
      console.error("Telegram ID saqlashda xato:", err);
      alert("Telegram ID ni saqlab bo'lmadi");
    } finally {
      setSavingTelegram(false);
    }
  };

  const handleTelegramCancel = () => {
    setTelegramInput(user?.telegramId || "");
    setEditingTelegram(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-40 gap-4 bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="font-black text-secondary/30 uppercase tracking-[0.2em] animate-pulse">Profil yuklanmoqda...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Back + heading */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/" className="w-9 h-9 bg-white border border-secondary/10 rounded-xl flex items-center justify-center text-secondary/40 hover:text-primary hover:border-primary/20 transition-all">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-secondary leading-none">Mening Profilim</h1>
          <p className="text-xs text-secondary/40 font-medium mt-0.5">Shaxsiy ma'lumotlar</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left: Profile card */}
        <div className="lg:col-span-2 space-y-4">
          {/* Avatar + name */}
          <div className="bg-white rounded-2xl border border-secondary/10 p-5">
            <div className="flex items-center gap-4">
              <label className="w-16 h-16 eco-gradient rounded-xl flex items-center justify-center text-white font-black text-xl shadow-md relative group cursor-pointer overflow-hidden flex-shrink-0">
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" disabled={uploadingAvatar} />
                {user.avatar ? (
                  <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : user.name.charAt(0)}
                <div className={`absolute inset-0 bg-black/50 flex items-center justify-center transition-opacity ${uploadingAvatar ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                  {uploadingAvatar ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <span className="text-white text-[9px] font-bold text-center">Rasm</span>}
                </div>
              </label>
              <div className="flex-1 min-w-0">
                <h2 className="font-black text-secondary text-lg leading-tight truncate">{user.name}</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 rounded-full text-primary font-black text-[9px] uppercase tracking-widest mt-1">
                  <Shield className="w-2.5 h-2.5" /> {user.role}
                </span>
              </div>
            </div>
          </div>

          {/* Info rows */}
          <div className="bg-white rounded-2xl border border-secondary/10 divide-y divide-secondary/5">
            {[
              { icon: Phone, label: "Telefon", value: user.phone },
              { icon: Calendar, label: "Ro'yxatdan o'tdi", value: new Date(user.createdAt).toLocaleDateString("uz-UZ") },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3">
                <div className="w-8 h-8 bg-secondary/5 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Icon className="w-3.5 h-3.5 text-secondary/40" />
                </div>
                <div>
                  <div className="text-[9px] font-black text-secondary/30 uppercase tracking-widest">{label}</div>
                  <div className="text-sm font-bold text-secondary">{value}</div>
                </div>
              </div>
            ))}

            {/* Telegram row */}
            <div className="px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-secondary/5 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Send className="w-3.5 h-3.5 text-secondary/40" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[9px] font-black text-secondary/30 uppercase tracking-widest">Telegram ID</div>
                  {editingTelegram ? (
                    <div className="mt-1.5 space-y-2">
                      <input
                        type="text"
                        value={telegramInput}
                        onChange={e => setTelegramInput(e.target.value)}
                        placeholder="123456789"
                        className="w-full rounded-xl border border-primary/15 px-3 py-2 text-sm font-bold text-secondary outline-none focus:border-primary/40 transition"
                        disabled={savingTelegram}
                      />
                      <div className="flex gap-2">
                        <button onClick={handleTelegramSave} disabled={savingTelegram} className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-black hover:opacity-90 disabled:opacity-60">
                          {savingTelegram ? "..." : "Saqlash"}
                        </button>
                        <button onClick={handleTelegramCancel} disabled={savingTelegram} className="px-3 py-1.5 bg-secondary/5 text-secondary/70 rounded-lg text-xs font-black hover:bg-secondary/10">
                          Bekor
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-sm font-bold text-secondary">{telegramValue || "—"}</span>
                      <button onClick={() => setEditingTelegram(true)} className="text-[10px] font-black text-primary hover:underline">
                        {telegramValue ? "O'zgartirish" : "Qo'shish"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <button onClick={handleLogout} className="w-full py-3 bg-red-50 text-red-500 rounded-xl font-black text-sm hover:bg-red-100 transition-all flex items-center justify-center gap-2 border border-red-100">
            <LogOut className="w-4 h-4" /> Chiqish
          </button>
        </div>

        {/* Right: Stats + Telegram promo */}
        <div className="lg:col-span-3 space-y-4">
          {/* Stats */}
          <div className={`grid gap-4 ${user.role !== "TADBIRKOR" ? "grid-cols-2" : "grid-cols-1"}`}>
            {user.role !== "TADBIRKOR" && (
              <Link href="/queue" className="bg-white rounded-2xl border border-primary/15 p-5 hover:border-primary/30 hover:shadow-md hover:shadow-primary/5 transition-all group">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-black text-secondary/40 uppercase tracking-widest">Aktiv Navbatlar</span>
                  <Leaf className="w-5 h-5 text-primary group-hover:rotate-12 transition-transform" />
                </div>
                <div className="text-4xl font-black text-secondary leading-none">{stats.activeQueues}</div>
                <div className="flex items-center gap-1 text-xs font-bold text-primary mt-2">
                  Kuzatish <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            )}
            <div className="bg-white rounded-2xl border border-secondary/10 p-5 hover:border-secondary/20 transition-all group">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-black text-secondary/40 uppercase tracking-widest">Buyurtmalar</span>
                <ShoppingBag className="w-5 h-5 text-secondary/50 group-hover:rotate-12 transition-transform" />
              </div>
              <div className="text-4xl font-black text-secondary leading-none">{stats.totalOrders}</div>
              <div className="text-xs font-bold text-secondary/30 mt-2">Barcha buyurtmalar</div>
            </div>
          </div>

          {/* Telegram promo */}
          <div className="bg-white rounded-2xl border border-primary/10 p-5">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 eco-gradient rounded-xl flex items-center justify-center flex-shrink-0">
                <Send className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-black text-secondary text-base">Telegram bildirishnomalar</h3>
                <p className="text-xs text-secondary/50 font-medium mt-0.5 leading-relaxed">
                  Navbatingiz kelganda darhol xabar oling va ko'chat parvarishlash qo'llanmalarini bitta tugmada yuklab oling.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              {["Real-vaqtda status", "SMS eslatma", "Parvarishlash qo'llanmasi"].map(f => (
                <span key={f} className="flex items-center gap-1 text-[10px] font-bold text-primary bg-primary/5 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="w-3 h-3" /> {f}
                </span>
              ))}
            </div>
            <button
              onClick={() => setEditingTelegram(true)}
              className="w-full py-3 eco-gradient text-white rounded-xl font-black text-sm shadow-md shadow-primary/15 hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" /> {telegramValue ? "Telegram ID ni Yangilash" : "Telegram ID Qo'shish"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CheckCircle2({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/>
      <path d="m9 12 2 2 4-4"/>
    </svg>
  );
}
