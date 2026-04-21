"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { Leaf, Phone, Lock, User, UserCircle, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";

const TELEGRAM_BOT_URL = "https://t.me/MeningKochatBot_bot?start=kochat";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("XARIDOR");
  const [telegramId, setTelegramId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const redirected = useRef(false);
  const router = useRouter();

  const redirectByRole = (nextRole: string) => {
    router.push(nextRole === "TADBIRKOR" ? "/dashboard" : "/");
  };

  useEffect(() => {
    if (redirected.current) return;
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    if (token && userStr) {
      redirected.current = true;
      try {
        const u = JSON.parse(userStr);
        window.location.replace(u.role === "TADBIRKOR" ? "/dashboard" : "/");
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setReady(true);
      }
    } else {
      setReady(true);
    }
  }, []);

  if (!ready) return null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data } = await api.post("/auth/register", { name, phone, password, role, telegramId });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      redirectByRole(data.user.role);
    } catch (err: any) {
      setError(err.response?.data?.message || "Ro'yxatdan o'tishda xato. Qaytadan urinib ko'ring.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[url('https://www.transparenttextures.com/patterns/leaf.png')] bg-background">
      <div className="w-full max-w-lg p-8 glass rounded-3xl shadow-2xl animate-in fade-in slide-in-from-bottom-5 duration-500">
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-16 h-16 eco-gradient rounded-2xl flex items-center justify-center mb-4 shadow-lg transform hover:scale-110 transition-transform duration-300">
            <Leaf className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-primary">Ro'yxatdan O'tish</h1>
          <p className="text-secondary/80 font-medium">Ko'chat bozoriga qo'shiling</p>
        </div>

        <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {error && (
            <div className="md:col-span-2 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm font-medium rounded-r-lg animate-pulse">
              {error}
            </div>
          )}

          <div className="group space-y-2">
            <label className="text-xs font-black uppercase tracking-wider text-secondary/70 ml-1 group-focus-within:text-primary transition-colors">
              F.I.SH
            </label>
            <div className="relative flex items-center">
              <User className="absolute left-4 w-5 h-5 text-secondary/40 pointer-events-none group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                placeholder="Azizov Azamat"
                className="w-full pl-12 pr-4 py-4 bg-white border border-border rounded-2xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all placeholder:text-secondary/30 text-secondary"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="group space-y-2">
            <label className="text-xs font-black uppercase tracking-wider text-secondary/70 ml-1 group-focus-within:text-primary transition-colors">
              Telefon raqam
            </label>
            <div className="relative flex items-center">
              <Phone className="absolute left-4 w-5 h-5 text-secondary/40 pointer-events-none group-focus-within:text-primary transition-colors" />
              <input
                type="tel"
                placeholder="+998 90 123 45 67"
                className="w-full pl-12 pr-4 py-4 bg-white border border-border rounded-2xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all placeholder:text-secondary/30 text-secondary"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="group space-y-2">
            <label className="text-xs font-black uppercase tracking-wider text-secondary/70 ml-1 group-focus-within:text-primary transition-colors">
              Parol
            </label>
            <div className="relative flex items-center">
              <Lock className="absolute left-4 w-5 h-5 text-secondary/40 pointer-events-none group-focus-within:text-primary transition-colors" />
              <input
                type="password"
                placeholder="••••••••"
                className="w-full pl-12 pr-4 py-4 bg-white border border-border rounded-2xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all placeholder:text-secondary/30 text-secondary"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="group space-y-2">
            <label className="text-xs font-black uppercase tracking-wider text-secondary/70 ml-1 group-focus-within:text-primary transition-colors">
              Telegram ID <span className="text-red-500">*</span>
            </label>
            <div className="relative flex items-center">
              <Phone className="absolute left-4 w-5 h-5 text-secondary/40 pointer-events-none group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                placeholder="123456789"
                className="w-full pl-12 pr-4 py-4 bg-white border border-border rounded-2xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all placeholder:text-secondary/30 text-secondary"
                value={telegramId}
                onChange={(e) => setTelegramId(e.target.value)}
                required
              />
            </div>
            <p className="text-[11px] text-secondary/50 ml-1">Botdan olish: <a href={TELEGRAM_BOT_URL} target="_blank" rel="noopener noreferrer" className="text-primary font-bold">@MeningKochatBot_bot</a> → /start</p>
          </div>

          <div className="md:col-span-2 space-y-4 pt-2">
            <label className="text-xs font-black uppercase tracking-wider text-secondary/70 ml-1">
              Foydalanuvchi roli
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setRole("XARIDOR")}
                className={`flex flex-col items-center gap-3 p-4 rounded-3xl border-2 transition-all group relative ${
                  role === "XARIDOR"
                    ? "border-primary bg-primary/5 text-primary shadow-inner"
                    : "border-border bg-white text-secondary/60 hover:border-primary/30 hover:bg-primary/[0.02]"
                }`}
              >
                <div className={`p-3 rounded-2xl transition-colors ${role === "XARIDOR" ? "bg-primary text-white" : "bg-secondary/5 text-secondary/40"}`}>
                  <UserCircle className="w-8 h-8" />
                </div>
                <div className="flex flex-col items-center">
                  <span className="font-bold text-sm">Xaridor</span>
                  <span className="text-[10px] opacity-70 text-center px-2">Ko'chat tanlash va navbatga turish</span>
                </div>
                {role === "XARIDOR" && <CheckCircle2 className="absolute top-2 right-2 w-5 h-5 text-primary animate-in zoom-in" />}
              </button>

              <button
                type="button"
                onClick={() => setRole("TADBIRKOR")}
                className={`flex flex-col items-center gap-3 p-4 rounded-3xl border-2 transition-all group relative ${
                  role === "TADBIRKOR"
                    ? "border-primary bg-primary/5 text-primary shadow-inner"
                    : "border-border bg-white text-secondary/60 hover:border-primary/30 hover:bg-primary/[0.02]"
                }`}
              >
                <div className={`p-3 rounded-2xl transition-colors ${role === "TADBIRKOR" ? "bg-primary text-white" : "bg-secondary/5 text-secondary/40"}`}>
                  <User className="w-8 h-8" />
                </div>
                <div className="flex flex-col items-center">
                  <span className="font-bold text-sm">Tadbirkor</span>
                  <span className="text-[10px] opacity-70 text-center px-2">Ko'chatlar va navbatlarni boshqarish</span>
                </div>
                {role === "TADBIRKOR" && <CheckCircle2 className="absolute top-2 right-2 w-5 h-5 text-primary animate-in zoom-in" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="md:col-span-2 py-4 eco-gradient text-white rounded-2xl font-bold shadow-lg shadow-primary/20 hover:shadow-xl hover:translate-y-[-2px] active:translate-y-[1px] transition-all flex items-center justify-center gap-2 mt-4"
          >
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <>
                Hisob Yaratish
                <ArrowRight className="w-6 h-6" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-secondary/60 text-sm font-medium">
            Hisobingiz bormi?{" "}
            <Link href="/auth/login" className="text-primary font-black hover:underline underline-offset-4 decoration-2">
              Kirish
            </Link>
          </p>
        </div>
      </div>

    </div>
  );
}
