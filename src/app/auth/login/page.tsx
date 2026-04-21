"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { Leaf, Phone, Lock, ArrowRight, Loader2, Send } from "lucide-react";

const TELEGRAM_BOT_URL = "https://t.me/MeningKochatBot_bot?start=kochat";

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [showTelegramGate, setShowTelegramGate] = useState(false);
  const [telegramId, setTelegramId] = useState("");
  const [telegramLoading, setTelegramLoading] = useState(false);
  const [telegramError, setTelegramError] = useState("");
  const [pendingRole, setPendingRole] = useState<string | null>(null);
  const redirected = useRef(false);
  const router = useRouter();

  const redirectByRole = (role: string) => {
    if (role === "TADBIRKOR") {
      router.push("/dashboard");
    } else {
      router.push("/");
    }
    router.refresh();
  };

  const handleTelegramIdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!telegramId.trim()) {
      setTelegramError("Telegram ID kiriting");
      return;
    }
    setTelegramLoading(true);
    setTelegramError("");
    try {
      await api.put("/auth/me", { telegramId: telegramId.trim() });
      setShowTelegramGate(false);
      if (pendingRole) redirectByRole(pendingRole);
    } catch {
      setTelegramError("Telegram ID saqlashda xato. Qaytadan urinib ko'ring.");
    } finally {
      setTelegramLoading(false);
    }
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data } = await api.post("/auth/login", { phone, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      if (!data.user.telegramId) {
        setPendingRole(data.user.role);
        setShowTelegramGate(true);
        return;
      }
      redirectByRole(data.user.role);
    } catch (err: any) {
      setError(err.response?.data?.message || "Login xatosi. Qaytadan urinib ko'ring.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[url('https://www.transparenttextures.com/patterns/leaf.png')] bg-background">
      <div className="w-full max-w-md p-8 glass rounded-3xl shadow-2xl animate-in fade-in zoom-in duration-500">
        <div className="flex flex-col items-center mb-10 text-center">
          <div className="w-20 h-20 eco-gradient rounded-3xl flex items-center justify-center mb-6 shadow-xl transform hover:rotate-12 transition-transform duration-300">
            <Leaf className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-primary mb-2">Xush Kelibsiz!</h1>
          <p className="text-secondary/80 font-medium">Ko'chat bozoriga kirish uchun ma'lumotlaringizni kiriting</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm font-medium rounded-r-lg animate-bounce">
              {error}
            </div>
          )}

          <div className="group space-y-2">
            <label className="text-sm font-bold text-secondary ml-1 group-focus-within:text-primary transition-colors">
              Telefon raqamingiz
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
            <label className="text-sm font-bold text-secondary ml-1 group-focus-within:text-primary transition-colors">
              Parolingiz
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

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 eco-gradient text-white rounded-2xl font-bold shadow-lg shadow-primary/20 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                Tizimga Kirish
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-10 text-center">
          <p className="text-secondary/60 text-sm font-medium">
            Hisobingiz yo'qmi?{" "}
            <Link href="/auth/register" className="text-primary font-bold hover:underline underline-offset-4 decoration-2">
              Ro'yxatdan o'ting
            </Link>
          </p>
        </div>
      </div>

      {showTelegramGate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <div className="text-xs font-black uppercase tracking-widest text-primary">Majburiy Qadam</div>
            <h2 className="mt-3 text-2xl font-black text-secondary">Telegram ID kiriting</h2>
            <p className="mt-2 text-sm font-medium leading-6 text-secondary/70">
              Avval botga kiring va ID ni oling:
            </p>
            <a
              href={TELEGRAM_BOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center gap-2 w-full rounded-2xl bg-[#229ED9] px-4 py-3 text-sm font-black text-white transition hover:opacity-90"
            >
              <Send className="w-4 h-4" />
              Botni ochib /start bosing → ID oling
            </a>

            <form onSubmit={handleTelegramIdSubmit} className="mt-4 space-y-3">
              {telegramError && (
                <div className="p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded-r-lg">
                  {telegramError}
                </div>
              )}
              <div className="group space-y-1">
                <label className="text-xs font-black uppercase tracking-wider text-secondary/70 ml-1">
                  Telegram ID <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <Send className="absolute left-4 w-5 h-5 text-secondary/40 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="123456789"
                    className="w-full pl-12 pr-4 py-4 bg-white border border-border rounded-2xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all placeholder:text-secondary/30 text-secondary"
                    value={telegramId}
                    onChange={(e) => setTelegramId(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={telegramLoading}
                className="w-full rounded-2xl eco-gradient px-4 py-4 text-sm font-black text-white transition hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {telegramLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Saqlash va Davom Etish"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
