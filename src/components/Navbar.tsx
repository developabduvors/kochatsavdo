"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Leaf, User, ShoppingBag, MapPin, LogOut, LayoutDashboard, ChevronDown, Bell, MessageCircle, PlayCircle, Menu, X } from "lucide-react";
import { toast } from "sonner";
import { io } from "socket.io-client";
import socket from "@/lib/socket";
import { QUEUE_DASHBOARD_REFRESH } from "@/lib/queueEvents";
import api from "@/lib/api";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [hasOrdered, setHasOrdered] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [chatUnread, setChatUnread] = useState(0);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const u = JSON.parse(storedUser);
      setUser(u);
      // Cache dan tekshirish
      if (localStorage.getItem("hasOrdered") === "true" || u.role === "TADBIRKOR") {
        setHasOrdered(true);
      } else {
        // API dan tekshirish
        api.get("/orders/my").then((res) => {
          if (res.data?.length > 0) {
            setHasOrdered(true);
            localStorage.setItem("hasOrdered", "true");
          }
        }).catch(() => {});
      }
    }

    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    const closeMobile = () => setMobileOpen(false);
    window.addEventListener("resize", closeMobile);

    const handleOrderCreated = () => setHasOrdered(true);
    window.addEventListener("order-created", handleOrderCreated);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("order-created", handleOrderCreated);
      window.removeEventListener("resize", closeMobile);
    };
  }, [pathname]);

  useEffect(() => {
    if (!user) return;
    if (!socket.connected) socket.connect();

    if (user.role === "TADBIRKOR") {
      const joinTadbirkor = () => {
        socket.emit("join-tadbirkor", user.id);
        socket.emit("join-chat", user.id);
      };
      socket.on("connect", joinTadbirkor);
      if (socket.connected) joinTadbirkor();

      const pingDashboard = () => {
        window.dispatchEvent(new CustomEvent(QUEUE_DASHBOARD_REFRESH));
      };
      socket.on("queue-updated", pingDashboard);
    }

    // Har qanday rol uchun bildirishnomalar qabul qilish
    socket.on("new-notification", (notif) => {
      setNotifications(prev => [notif, ...prev].slice(0, 10));
      if (notif?.type === "CANCELLED") {
        toast.error(notif.title, { description: notif.message, duration: 5000 });
        if (user.role === "TADBIRKOR") window.dispatchEvent(new CustomEvent(QUEUE_DASHBOARD_REFRESH));
      } else {
        toast.success(notif.title, { description: notif.message, duration: 5000 });
        if (user.role === "TADBIRKOR" && (notif?.type === "QUEUE" || /navbat/i.test(String(notif?.title || "")))) {
          window.dispatchEvent(new CustomEvent(QUEUE_DASHBOARD_REFRESH));
        }
      }
    });

    if (user.role === "XARIDOR") {
      socket.on("queue-status-changed", (data: { queueId: string; status: string; userId: string }) => {
        if (data.userId !== user.id) return;
        if (data.status === "CALLED") {
          toast.success("Navbatingiz keldi!", { description: "Iltimos, kassa oldiga keling.", duration: 8000 });
        } else if (data.status === "CANCELLED") {
          toast.error("Navbatingiz bekor qilindi", { duration: 5000 });
        }
      });
    }

    // Chat xabarlari — barcha foydalanuvchilar uchun
    if (user.role !== "TADBIRKOR") {
      const joinChat = () => socket.emit("join-chat", user.id);
      socket.on("connect", joinChat);
      if (socket.connected) joinChat();
    }

    socket.on("new-message", (msg: { senderId: string; receiverId: string; sender: { name: string }; content?: string; imageData?: string }) => {
      if (msg.senderId === user.id) return; // o'z xabarini ignore
      const onChatPage = window.location.pathname.startsWith(`/chat/${msg.senderId}`);
      if (!onChatPage) {
        setChatUnread(prev => prev + 1);
        toast.info(`💬 ${msg.sender?.name || "Yangi xabar"}`, {
          description: msg.imageData ? "📷 Rasm yubordi" : (msg.content || ""),
          duration: 5000,
          action: { label: "Ko'rish", onClick: () => router.push(`/chat/${msg.senderId}`) },
        });
      }
    });

    return () => {
      socket.off("connect");
      socket.off("queue-updated");
      socket.off("new-notification");
      socket.off("queue-status-changed");
      socket.off("new-message");
    };
  }, [user?.id]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("hasOrdered");
    setUser(null);
    setHasOrdered(false);
    router.push("/");
    router.refresh();
  };

  if (!pathname || pathname.startsWith("/dashboard") || pathname.startsWith("/auth") || pathname.startsWith("/chat")) {
    return null;
  }

  const navLinks = [
    { href: "/plants", label: "Ko'chatlar", icon: <ShoppingBag className="w-4 h-4" /> },
    { href: "/queue", label: "Navbatlar", icon: <Leaf className="w-4 h-4" /> },
    { href: "/location", label: "Manzil", icon: <MapPin className="w-4 h-4" /> },
    ...(hasOrdered ? [{ href: "/videos", label: "Videolar", icon: <PlayCircle className="w-4 h-4" /> }] : []),
  ];

  return (
    <header className={`sticky top-0 z-50 transition-all duration-500 ${
      scrolled ? "glass border-b border-primary/20 shadow-lg py-2" : "bg-transparent py-4"
    }`}>
      <div className="container mx-auto px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 eco-gradient rounded-xl flex items-center justify-center shadow-md group-hover:rotate-6 transition-transform">
            <Leaf className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-black text-primary tracking-tighter uppercase drop-shadow-sm">
            Ko'chat<span className="text-secondary font-montserrat">Bozor</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 font-bold text-sm text-secondary/70">
          {navLinks.map((link) => (
            <Link 
              key={link.href}
              href={link.href} 
              className={`hover:text-primary transition-all flex items-center gap-2 relative group ${
                pathname === link.href ? "text-primary" : ""
              }`}
            >
              {link.icon} {link.label}
              <span className={`absolute -bottom-1 left-0 h-0.5 bg-primary transition-all duration-300 ${
                pathname === link.href ? "w-full" : "w-0 group-hover:w-full"
              }`} />
            </Link>
          ))}
          {user?.role === "TADBIRKOR" && (
            <Link
              href="/dashboard"
              className="hover:text-primary transition-all flex items-center gap-2 text-accent"
            >
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </Link>
          )}
          {user && hasOrdered && (
            <Link
              href="/chat"
              onClick={() => setChatUnread(0)}
              className="hover:text-primary transition-all flex items-center gap-2 text-secondary/70 relative"
            >
              <span className="relative">
                <MessageCircle className="w-4 h-4" />
                {chatUnread > 0 && (
                  <span className="absolute -top-2 -right-2 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                    {chatUnread > 9 ? "9+" : chatUnread}
                  </span>
                )}
              </span>
              Chat
            </Link>
          )}
        </nav>

        {/* Hamburger — mobile only */}
        <button
          className="md:hidden w-10 h-10 flex items-center justify-center rounded-xl glass border border-primary/10 text-secondary/70 hover:text-primary transition-colors"
          onClick={() => setMobileOpen(o => !o)}
          aria-label="Menyu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <div className="hidden md:flex items-center gap-4">
          {user && (
            <div className="relative">
              <button 
                onClick={() => setNotifOpen(!notifOpen)}
                className="w-11 h-11 glass rounded-xl flex items-center justify-center text-secondary/60 hover:text-primary transition-all relative group"
              >
                <Bell className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white animate-bounce">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-3 w-80 glass border border-primary/10 rounded-3xl shadow-2xl p-4 animate-in slide-in-from-top-2 duration-200 z-50">
                  <div className="flex items-center justify-between mb-4 px-2">
                    <h3 className="text-sm font-black text-secondary uppercase tracking-widest">Bildirishnomalar</h3>
                    <button 
                      onClick={() => setNotifications([])}
                      className="text-[10px] font-bold text-primary hover:underline"
                    >
                      Tozalash
                    </button>
                  </div>
                  
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-2 scrollbar-thin">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-secondary/30 italic text-xs font-bold uppercase tracking-widest">
                        Yangi xabarlar yo'q
                      </div>
                    ) : (
                      notifications.map((n, i) => (
                        <div key={i} className="p-4 rounded-2xl bg-primary/5 border border-primary/5 hover:border-primary/10 transition-all space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-primary uppercase tracking-widest">{n.title}</span>
                            <span className="text-[9px] font-bold text-secondary/30">{new Date(n.timestamp).toLocaleTimeString("uz-UZ", { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="text-xs font-bold text-secondary leading-relaxed">{n.message}</p>
                          {n.total && (
                            <div className="text-[10px] font-black text-secondary/40">Jami: {n.total.toLocaleString()} so'm</div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="relative">
              <button 
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-3 p-1.5 pl-3 pr-2 rounded-2xl glass border border-primary/10 hover:border-primary/30 transition-all group"
              >
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-black text-secondary leading-none">{user.name}</div>
                  <div className="text-[9px] font-bold text-secondary/40 uppercase tracking-widest leading-none mt-1">{user.role}</div>
                </div>
                <div className="w-9 h-9 eco-gradient rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md group-hover:scale-105 transition-all">
                  {user.name.charAt(0)}
                </div>
                <ChevronDown className={`w-4 h-4 text-secondary/40 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-3 w-56 glass border border-primary/10 rounded-2xl shadow-2xl p-2 animate-in slide-in-from-top-2 duration-200 overflow-hidden">
                  <Link 
                    href="/profile" 
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-primary/5 text-secondary font-bold text-sm transition-all"
                  >
                    <User className="w-4 h-4 text-primary" /> Mening Profilim
                  </Link>
                  {user?.role !== "TADBIRKOR" && (
                    <Link 
                      href="/queue" 
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-primary/5 text-secondary font-bold text-sm transition-all"
                    >
                      <Leaf className="w-4 h-4 text-primary" /> Mening Navbatlarim
                    </Link>
                  )}
                  <div className="h-px bg-primary/5 my-1" />
                  <button 
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-red-50 text-red-500 font-bold text-sm transition-all text-left"
                  >
                    <LogOut className="w-4 h-4" /> Chiqish
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/auth/login"
                className="px-5 py-2.5 rounded-xl border border-primary/20 text-primary font-bold text-sm hover:bg-primary/5 transition-all"
              >
                Kirish
              </Link>
              <Link
                href="/auth/register"
                className="px-6 py-2.5 rounded-xl eco-gradient text-white font-bold text-sm shadow-xl shadow-primary/20 hover:scale-[1.05] active:scale-[0.95] transition-all"
              >
                Boshlash
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile menu drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-primary/10 glass animate-in slide-in-from-top-2 duration-200">
          <nav className="container mx-auto px-4 py-4 flex flex-col gap-1">
            {navLinks.map(link => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${
                  pathname === link.href
                    ? "bg-primary/10 text-primary"
                    : "text-secondary/70 hover:bg-primary/5 hover:text-primary"
                }`}
              >
                {link.icon} {link.label}
              </Link>
            ))}
            {user?.role === "TADBIRKOR" && (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm text-accent hover:bg-primary/5 transition-all"
              >
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </Link>
            )}
            {user && hasOrdered && (
              <Link
                href="/chat"
                onClick={() => { setMobileOpen(false); setChatUnread(0); }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm text-secondary/70 hover:bg-primary/5 hover:text-primary transition-all"
              >
                <span className="relative">
                  <MessageCircle className="w-4 h-4" />
                  {chatUnread > 0 && (
                    <span className="absolute -top-2 -right-2 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                      {chatUnread > 9 ? "9+" : chatUnread}
                    </span>
                  )}
                </span>
                Chat {chatUnread > 0 && `(${chatUnread})`}
              </Link>
            )}
            <div className="border-t border-primary/10 mt-2 pt-3">
              {user ? (
                <div className="space-y-1">
                  <Link href="/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm text-secondary hover:bg-primary/5 transition-all">
                    <User className="w-4 h-4 text-primary" /> {user.name}
                  </Link>
                  <button
                    onClick={() => { handleLogout(); setMobileOpen(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm text-red-500 hover:bg-red-50 transition-all text-left"
                  >
                    <LogOut className="w-4 h-4" /> Chiqish
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link href="/auth/login" onClick={() => setMobileOpen(false)} className="w-full py-3 text-center rounded-xl border border-primary/20 text-primary font-bold text-sm hover:bg-primary/5 transition-all">
                    Kirish
                  </Link>
                  <Link href="/auth/register" onClick={() => setMobileOpen(false)} className="w-full py-3 text-center rounded-xl eco-gradient text-white font-bold text-sm shadow-lg transition-all">
                    Ro'yxatdan O'tish
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
