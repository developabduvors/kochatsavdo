"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { QUEUE_DASHBOARD_REFRESH } from "@/lib/queueEvents";
import { io } from "socket.io-client";
import socket from "@/lib/socket";
import { toast } from "sonner";
import {
  Users, CheckCircle2, XCircle, Bell, Leaf, Loader2,
  Phone, RefreshCcw, LogOut, Timer, ArrowRight, User,
  Package, Plus, Pencil, Trash2, X, Save, AlertCircle,
  Search, LayoutDashboard, TrendingUp, ChevronRight, MessageCircle,
  Upload, ImageIcon,
} from "lucide-react";

interface QueueItem {
  id: string;
  position: number;
  status: "WAITING" | "CALLED" | "COMPLETED" | "CANCELLED";
  quantity: number;
  tadbirkorId?: string;
  user?: { id: string; name: string; phone: string };
  plant?: { name: string; image?: string };
}
interface Plant {
  id: string;
  name: string;
  type: string;
  uniqueCode: string;
  price: number;
  stock: number;
  description?: string;
  image?: string;
  careGuide?: string;
}
interface Stats { waiting: number; called: number; completed: number }
interface Order {
  id: string;
  quantity: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  plant: { name: string; type: string };
  user: { id: string; name: string; phone: string };
}

const EMPTY: Omit<Plant, "id"> = {
  name: "", type: "Mevali daraxt", uniqueCode: "",
  price: 0, stock: 0, description: "", image: "", careGuide: "",
};
const TYPES = ["Mevali daraxt", "Mevali buta", "Tok (liana)", "Boshqa"];

export default function DashboardPage() {
  const [tab, setTab] = useState<"queue" | "inventory" | "customers" | "reports">("queue");
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  const [queues, setQueues]       = useState<QueueItem[]>([]);
  const [stats, setStats]         = useState<Stats>({ waiting: 0, called: 0, completed: 0 });
  const [qLoading, setQLoading]   = useState(true);
  const [nextLoading, setNextLoading] = useState(false);

  const [plants, setPlants]       = useState<Plant[]>([]);
  const [invLoading, setInvLoading] = useState(false);
  const [search, setSearch]       = useState("");
  const [modal, setModal]         = useState<"add" | "edit" | null>(null);
  const [editTarget, setEditTarget] = useState<Plant | null>(null);
  const [form, setForm]           = useState<Omit<Plant, "id">>(EMPTY);
  const [saving, setSaving]       = useState(false);
  const [deleting, setDeleting]   = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  const [orders, setOrders]           = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [chatUnread, setChatUnread]   = useState(0);
  const ordersRefRef = useRef<(() => void) | null>(null);
  const imageFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (!stored) { router.push("/auth/login"); return; }
    const u = JSON.parse(stored);
    if (u.role !== "TADBIRKOR") { router.push("/"); return; }
    setUser(u);
    let cancelled = false;
    api
      .get<{ id: string; name: string; phone: string; role: string }>("/auth/me")
      .then(({ data }) => {
        if (cancelled || !data?.id || data.role !== "TADBIRKOR") return;
        setUser(data);
        localStorage.setItem("user", JSON.stringify(data));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [router]);

  const fetchQueue = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [qRes, sRes] = await Promise.all([
        api.get<QueueItem[]>("/queue/all"),
        api.get<Stats & { total?: number }>("/queue/stats"),
      ]);
      setQueues(Array.isArray(qRes.data) ? qRes.data : []);
      setStats({
        waiting: sRes.data.waiting,
        called: sRes.data.called,
        completed: sRes.data.completed,
      });
    } catch (e: unknown) {
      console.error(e);
      const status = (e as { response?: { status?: number } })?.response?.status;
      const msg =
        status === 401
          ? "Sessiya tugagan. Qayta kiring."
          : status === 404
            ? "API topilmadi. Backend ishlayotganini va NEXT_PUBLIC_API_URL (masalan http://localhost:5000/api) tekshiring."
            : "Navbat ma'lumotlari yuklanmadi.";
      toast.error(msg);
    } finally {
      setQLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user?.id) return;
    fetchQueue();
    if (!socket.connected) socket.connect();
    const joinRoom = () => {
      socket.emit("join-tadbirkor", user.id);
      socket.emit("join-chat", user.id);
    };
    
    socket.on("connect", joinRoom);
    if (socket.connected) joinRoom();
    
    socket.on("queue-updated", fetchQueue);
    socket.on("new-notification", fetchQueue);
    socket.on("order-created", () => { fetchQueue(); ordersRefRef.current?.(); });

    socket.on("new-message", (msg: { senderId: string; sender: { name: string }; content?: string; imageData?: string }) => {
      if (msg.senderId === user.id) return;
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

    const onNavbarRefresh = () => { fetchQueue(); };
    window.addEventListener(QUEUE_DASHBOARD_REFRESH, onNavbarRefresh);

    return () => {
      window.removeEventListener(QUEUE_DASHBOARD_REFRESH, onNavbarRefresh);
      socket.off("connect", joinRoom);
      socket.off("queue-updated", fetchQueue);
      socket.off("new-notification", fetchQueue);
      socket.off("order-created");
      socket.off("new-message");
    };
  }, [user, fetchQueue]);

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const { data } = await api.get<Order[]>("/orders");
      setOrders(Array.isArray(data) ? data : []);
    } catch (e) { console.error(e); }
    finally { setOrdersLoading(false); }
  }, []);
  ordersRefRef.current = fetchOrders;

  const fetchPlants = useCallback(async () => {
    setInvLoading(true);
    try {
      const { data } = await api.get("/plants");
      setPlants(data.filter((p: Plant, i: number, a: Plant[]) => a.findIndex(x => x.id === p.id) === i));
    } catch (e) { console.error(e); }
    finally { setInvLoading(false); }
  }, []);

  useEffect(() => {
    if (user && tab === "inventory") fetchPlants();
  }, [user, tab, fetchPlants]);

  useEffect(() => {
    if (user && tab === "reports") fetchOrders();
  }, [user, tab, fetchOrders]);

  const handleStatus = async (id: string, status: string) => {
    try { await api.patch(`/queue/${id}/status`, { status }); fetchQueue(); }
    catch { alert("Xato."); }
  };

  const normStatus = (s: QueueItem["status"] | undefined) => s ?? "WAITING";
  const currentCustomer = queues.find(q => normStatus(q.status) === "CALLED");
  const waitingList = queues
    .filter(q => normStatus(q.status) === "WAITING")
    .sort((a, b) => a.position - b.position);

  const uniqueCustomers = useMemo(() => {
    const byUser = new Map<string, { user: NonNullable<QueueItem["user"]>; waiting: number; called: boolean }>();
    for (const q of queues) {
      const uid = q.user?.id;
      if (!uid) continue;
      const cur = byUser.get(uid) || { user: q.user!, waiting: 0, called: false };
      if (normStatus(q.status) === "WAITING") cur.waiting += 1;
      if (normStatus(q.status) === "CALLED") cur.called = true;
      byUser.set(uid, cur);
    }
    return Array.from(byUser.values());
  }, [queues]);

  const handleNextCustomer = async () => {
    setNextLoading(true);
    try {
      if (currentCustomer)
        await api.patch(`/queue/${currentCustomer.id}/status`, { status: "COMPLETED" });
      if (waitingList.length > 0)
        await api.patch(`/queue/${waitingList[0].id}/status`, { status: "CALLED" });
      fetchQueue();
    } catch { alert("Xato."); }
    finally { setNextLoading(false); }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setFormError("Rasm 5MB dan kichik bo'lishi kerak."); return; }
    const reader = new FileReader();
    reader.onload = () => setForm(f => ({ ...f, image: reader.result as string }));
    reader.readAsDataURL(file);
  };

  const openAdd = () => { setForm(EMPTY); setFormError(""); setModal("add"); };
  const openEdit = (p: Plant) => {
    setEditTarget(p);
    setForm({ name: p.name, type: p.type, uniqueCode: p.uniqueCode,
      price: p.price, stock: p.stock, description: p.description ?? "",
      image: p.image ?? "", careGuide: p.careGuide ?? "" });
    setFormError(""); setModal("edit");
  };
  const closeModal = () => { setModal(null); setEditTarget(null); setFormError(""); };

  const handleSave = async () => {
    if (!form.name.trim() || !form.uniqueCode.trim()) { setFormError("Ism va kod majburiy."); return; }
    setSaving(true);
    try {
      if (modal === "add") await api.post("/plants", form);
      else if (editTarget) await api.put(`/plants/${editTarget.id}`, form);
      closeModal(); fetchPlants();
    } catch (e: any) { setFormError(e.response?.data?.message || "Xato."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("O'chirishni tasdiqlaysizmi?")) return;
    setDeleting(id);
    try { await api.delete(`/plants/${id}`); fetchPlants(); }
    catch { alert("Xato."); }
    finally { setDeleting(null); }
  };

  const filteredPlants = plants.filter(p =>
    [p.name, p.type, p.uniqueCode].some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  const handleLogout = () => { localStorage.clear(); router.push("/auth/login"); };

  if (!user) return null;

  const statCards = [
    { label: "Kutmoqda", value: stats.waiting, color: "text-amber-400", bg: "bg-amber-400/10", border: "border-amber-400/20" },
    { label: "Chaqirilgan", value: stats.called, color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" },
    { label: "Tugatilgan", value: stats.completed, color: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20" },
  ];

  return (
    <div className="min-h-screen flex" style={{ background: "#0D1117", color: "#E6EDF3" }}>

      {/* Sidebar */}
      <aside className="w-64 hidden lg:flex flex-col py-8 px-4 border-r border-[#30363D] sticky top-0 h-screen" style={{ background: "#161B22" }}>
        <div className="flex items-center gap-3 px-3 mb-10">
          <div className="w-9 h-9 rounded-xl eco-gradient flex items-center justify-center shadow-lg">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <span className="font-black text-white text-sm uppercase tracking-wider">Admin Panel</span>
        </div>

        <nav className="flex-1 space-y-1">
          {[
            { key: "queue", icon: <LayoutDashboard className="w-4 h-4" />, label: "Live Navbat" },
            { key: "inventory", icon: <Package className="w-4 h-4" />, label: "Inventar" },
            { key: "customers", icon: <Users className="w-4 h-4" />, label: "Mijozlar" },
            { key: "reports", icon: <TrendingUp className="w-4 h-4" />, label: "Hisobotlar" },
          ].map(item => (
            <button
              key={item.key}
              onClick={() => setTab(item.key as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                tab === item.key
                  ? "bg-[#2D6A4F]/20 text-emerald-400 border border-[#2D6A4F]/30"
                  : "text-[#8B949E] hover:text-white hover:bg-white/5"
              }`}
            >
              {item.icon} {item.label}
              {tab === item.key && <ChevronRight className="w-3 h-3 ml-auto" />}
            </button>
          ))}
        </nav>

        <div className="border-t border-[#30363D] pt-4 mt-4 space-y-3">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-lg eco-gradient flex items-center justify-center text-white font-black text-sm">
              {user?.name?.charAt(0)}
            </div>
            <div>
              <div className="text-sm font-bold text-white">{user?.name}</div>
              <div className="text-[10px] text-[#8B949E] uppercase">TADBIRKOR</div>
            </div>
          </div>
          <a
            href="/chat"
            onClick={() => setChatUnread(0)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-[#8B949E] hover:text-white hover:bg-white/5 transition-all"
          >
            <MessageCircle className="w-4 h-4" /> Xabarlar
            {chatUnread > 0 && (
              <span className="ml-auto bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                {chatUnread > 9 ? "9+" : chatUnread}
              </span>
            )}
          </a>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-red-400 hover:bg-red-400/10 transition-all"
          >
            <LogOut className="w-4 h-4" /> Chiqish
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">

        {/* Mobile tabs */}
        <div className="flex gap-2 p-3 lg:hidden border-b border-[#30363D] overflow-x-auto no-scrollbar">
          {(["queue", "inventory", "customers", "reports"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 min-w-[90px] py-2.5 rounded-xl text-sm font-bold transition-all ${
                tab === t ? "bg-emerald-600 text-white" : "bg-[#161B22] text-[#8B949E]"
              }`}
            >
              {t === "queue" ? "Navbat" : t === "inventory" ? "Inventar" : t === "customers" ? "Mijozlar" : "Hisobot"}
            </button>
          ))}
          <a href="/chat" className="flex-1 min-w-[90px] py-2.5 rounded-xl text-sm font-bold text-center bg-[#161B22] text-[#8B949E] transition-all hover:text-white">
            Xabarlar
          </a>
        </div>

        <div className="p-6 lg:p-8 max-w-7xl mx-auto">

          {/* ── QUEUE TAB ── */}
          {tab === "queue" && (
            <>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl font-black text-white">Live Navbat</h1>
                  <p className="text-[#8B949E] text-sm mt-0.5">Real vaqt rejimida boshqaruv</p>
                </div>
                <button
                  onClick={fetchQueue}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-[#8B949E] hover:text-white border border-[#30363D] hover:border-[#484F58] transition-all"
                >
                  <RefreshCcw className="w-4 h-4" /> Yangilash
                </button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 md:gap-4 mb-6 md:mb-8">
                {statCards.map(s => (
                  <div key={s.label} className={`rounded-2xl p-5 border ${s.bg} ${s.border}`} style={{ background: "rgba(22,27,34,0.8)" }}>
                    <div className="text-xs font-bold text-[#8B949E] uppercase tracking-wider mb-2">{s.label}</div>
                    <div className={`text-4xl font-black ${s.color}`}>{s.value}</div>
                  </div>
                ))}
              </div>

              {qLoading ? (
                <div className="flex items-center justify-center py-32 gap-3 text-[#8B949E]">
                  <Loader2 className="w-6 h-6 animate-spin" /> Yuklanmoqda...
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                  {/* Current Customer */}
                  <div className="rounded-2xl border border-[#30363D] overflow-hidden" style={{ background: "#161B22" }}>
                    <div className="flex items-center justify-between px-6 py-4 border-b border-[#30363D]">
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        Hozirgi Mijoz
                      </div>
                      {(currentCustomer || waitingList.length > 0) && (
                        <button
                          onClick={handleNextCustomer}
                          disabled={nextLoading || waitingList.length === 0}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white eco-gradient disabled:opacity-40 transition-all hover:opacity-90"
                        >
                          {nextLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Keyingi <ArrowRight className="w-4 h-4" /></>}
                        </button>
                      )}
                    </div>

                    {currentCustomer ? (
                      <div className="p-6 space-y-5">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl eco-gradient flex items-center justify-center text-white font-black text-2xl">
                            {currentCustomer.user?.name?.charAt(0)}
                          </div>
                          <div>
                            <div className="text-xl font-black text-white">{currentCustomer.user?.name}</div>
                            <div className="flex items-center gap-1.5 text-[#8B949E] text-sm mt-0.5">
                              <Phone className="w-3.5 h-3.5" /> {currentCustomer.user?.phone}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 p-4 rounded-xl bg-[#0D1117] border border-[#30363D]">
                          {currentCustomer.plant?.image && (
                            <img src={currentCustomer.plant.image} className="w-12 h-12 rounded-xl object-cover" alt="" />
                          )}
                          <div>
                            <div className="font-bold text-white">{currentCustomer.plant?.name}</div>
                            <div className="text-xs text-emerald-400 font-bold mt-0.5">{currentCustomer.quantity} ta buyurtma</div>
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleStatus(currentCustomer.id, "COMPLETED")}
                            className="flex-1 py-3 rounded-xl font-bold text-sm bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30 transition-all flex items-center justify-center gap-2"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Tugatish
                          </button>
                          <button
                            onClick={() => handleStatus(currentCustomer.id, "CANCELLED")}
                            className="px-4 py-3 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-16 flex flex-col items-center gap-3 text-[#484F58]">
                        <User className="w-12 h-12" />
                        <p className="font-bold text-sm">Hozir hech kim yo'q</p>
                        {waitingList.length > 0 && (
                          <p className="text-xs text-emerald-400/60">"Keyingi" tugmasini bosing</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Waiting list */}
                  <div className="rounded-2xl border border-[#30363D] overflow-hidden" style={{ background: "#161B22" }}>
                    <div className="flex items-center justify-between px-6 py-4 border-b border-[#30363D]">
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <Timer className="w-4 h-4 text-amber-400" /> Kutish Ro'yxati
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-400/10 text-amber-400 border border-amber-400/20">
                        {waitingList.length} kishi
                      </span>
                    </div>

                    {waitingList.length === 0 ? (
                      <div className="p-16 flex flex-col items-center gap-3 text-[#484F58]">
                        <Bell className="w-12 h-12" />
                        <p className="font-bold text-sm">Navbat bo'sh</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#21262D] max-h-[480px] overflow-y-auto">
                        {waitingList.map((q, i) => (
                          <div key={q.id} className="flex items-center gap-4 px-6 py-4 hover:bg-white/[0.02] transition-colors">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm flex-shrink-0 ${
                              i === 0 ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-[#21262D] text-[#8B949E]"
                            }`}>
                              {i + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-white text-sm truncate">{q.user?.name}</div>
                              <div className="text-[#8B949E] text-xs mt-0.5 flex items-center gap-1">
                                <Phone className="w-3 h-3" /> {q.user?.phone}
                              </div>
                            </div>
                            <div className="text-right flex-shrink-0 mr-2">
                              <div className="text-xs font-bold text-[#8B949E] truncate max-w-[80px]">{q.plant?.name}</div>
                              <div className="text-xs text-emerald-400">{q.quantity} ta</div>
                            </div>
                            <div className="flex gap-1.5 flex-shrink-0">
                              <button
                                onClick={() => handleStatus(q.id, "CALLED")}
                                className="p-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-all"
                                title="Chaqirish"
                              >
                                <Bell className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleStatus(q.id, "CANCELLED")}
                                className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all"
                                title="Bekor"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── INVENTORY TAB ── */}
          {tab === "inventory" && (
            <>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                  <h1 className="text-2xl font-black text-white">Ko'chat Inventari</h1>
                  <p className="text-[#8B949E] text-sm mt-0.5">Jami {plants.length} ta mahsulot</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#484F58]" />
                    <input
                      type="text"
                      placeholder="Qidirish..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="pl-10 pr-4 py-2.5 rounded-xl text-sm font-medium text-white border border-[#30363D] outline-none focus:border-emerald-500/50 transition-all w-52"
                      style={{ background: "#161B22" }}
                    />
                  </div>
                  <button
                    onClick={openAdd}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white eco-gradient hover:opacity-90 transition-all shadow-lg"
                  >
                    <Plus className="w-4 h-4" /> Yangi Ko'chat
                  </button>
                </div>
              </div>

              {invLoading ? (
                <div className="flex items-center justify-center py-32 gap-3 text-[#8B949E]">
                  <Loader2 className="w-6 h-6 animate-spin" /> Yuklanmoqda...
                </div>
              ) : (
                <div className="rounded-2xl border border-[#30363D] overflow-hidden" style={{ background: "#161B22" }}>
                  <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-6 py-3 border-b border-[#21262D]">
                    {["Mahsulot", "Tur", "Narx", "Shtok", ""].map(h => (
                      <span key={h} className="text-[10px] font-black text-[#484F58] uppercase tracking-widest">{h}</span>
                    ))}
                  </div>

                  {filteredPlants.length === 0 ? (
                    <div className="py-20 flex flex-col items-center gap-3 text-[#484F58]">
                      <Package className="w-12 h-12" />
                      <p className="text-sm font-bold">Ko'chatlar topilmadi</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#21262D]">
                      {filteredPlants.map(plant => (
                        <div key={plant.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 items-center px-6 py-4 hover:bg-white/[0.02] transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            {plant.image ? (
                              <img src={plant.image} alt={plant.name} className="w-10 h-10 rounded-xl object-cover flex-shrink-0" />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                                <Leaf className="w-5 h-5 text-emerald-500/40" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-white text-sm truncate">{plant.name}</div>
                              <div className="text-xs text-[#484F58] font-mono">{plant.uniqueCode}</div>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-bold w-fit">
                            {plant.type}
                          </span>
                          <span className="font-bold text-white text-sm">{plant.price.toLocaleString()}</span>
                          <div className="flex items-center gap-1.5">
                            <span className={`font-black text-base ${plant.stock <= 5 ? "text-red-400" : "text-white"}`}>
                              {plant.stock}
                            </span>
                            {plant.stock <= 5 && <AlertCircle className="w-3.5 h-3.5 text-red-400" />}
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => openEdit(plant)}
                              className="p-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-all"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(plant.id)}
                              disabled={deleting === plant.id}
                              className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all disabled:opacity-40"
                            >
                              {deleting === plant.id
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <Trash2 className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ── CUSTOMERS TAB ── */}
          {tab === "customers" && (
            <>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl font-black text-white">Mijozlar</h1>
                  <p className="text-[#8B949E] text-sm mt-0.5">
                    Navbatdagi xaridorlar ({uniqueCustomers.length} ta)
                  </p>
                </div>
                <button
                  onClick={fetchQueue}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-[#8B949E] hover:text-white border border-[#30363D] hover:border-[#484F58] transition-all"
                >
                  <RefreshCcw className="w-4 h-4" /> Yangilash
                </button>
              </div>

              {qLoading ? (
                <div className="flex items-center justify-center py-32 gap-3 text-[#8B949E]">
                  <Loader2 className="w-6 h-6 animate-spin" /> Yuklanmoqda...
                </div>
              ) : uniqueCustomers.length === 0 ? (
                <div className="rounded-2xl border border-[#30363D] p-16 flex flex-col items-center gap-3 text-[#484F58]" style={{ background: "#161B22" }}>
                  <Users className="w-12 h-12" />
                  <p className="font-bold text-sm">Hozircha navbatda mijoz yo'q</p>
                  <p className="text-xs text-[#8B949E] text-center max-w-sm">
                    Xaridor navbatga kirganda shu yerda ko'rinadi.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#30363D] overflow-hidden" style={{ background: "#161B22" }}>
                  <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-4 px-6 py-3 border-b border-[#21262D]">
                    {["Mijoz", "Telefon", "Holat", ""].map(h => (
                      <span key={h} className="text-[10px] font-black text-[#484F58] uppercase tracking-widest">{h}</span>
                    ))}
                  </div>
                  <div className="divide-y divide-[#21262D]">
                    {uniqueCustomers.map(({ user: u, waiting, called }) => (
                      <div key={u.id} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-4 items-center px-6 py-4 hover:bg-white/[0.02] transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl eco-gradient flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                            {u.name?.charAt(0)}
                          </div>
                          <span className="font-bold text-white text-sm truncate">{u.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[#8B949E] text-sm">
                          <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate">{u.phone}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {called && (
                            <span className="px-2 py-0.5 rounded-lg bg-blue-500/15 text-blue-400 text-[10px] font-black uppercase">Chaqirilgan</span>
                          )}
                          {waiting > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-400 text-[10px] font-black uppercase">
                              Kutmoqda ({waiting})
                            </span>
                          )}
                          {!called && waiting === 0 && (
                            <span className="text-[#484F58] text-xs">—</span>
                          )}
                        </div>
                        <div />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
          {/* ── REPORTS TAB ── */}
          {tab === "reports" && (
            <>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl font-black text-white">Hisobotlar</h1>
                  <p className="text-[#8B949E] text-sm mt-0.5">Sotilgan ko'chatlar tarixi</p>
                </div>
                <button
                  onClick={fetchOrders}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-[#8B949E] hover:text-white border border-[#30363D] hover:border-[#484F58] transition-all"
                >
                  <RefreshCcw className="w-4 h-4" /> Yangilash
                </button>
              </div>

              {/* Summary cards */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="rounded-2xl p-5 border border-emerald-400/20 bg-emerald-400/10">
                  <div className="text-xs font-bold text-[#8B949E] uppercase tracking-wider mb-2">Jami Sotuvlar</div>
                  <div className="text-4xl font-black text-emerald-400">{orders.length}</div>
                </div>
                <div className="rounded-2xl p-5 border border-blue-400/20 bg-blue-400/10">
                  <div className="text-xs font-bold text-[#8B949E] uppercase tracking-wider mb-2">Jami Summa</div>
                  <div className="text-3xl font-black text-blue-400">
                    {orders.reduce((s, o) => s + (o.totalPrice || 0), 0).toLocaleString()} so'm
                  </div>
                </div>
              </div>

              {ordersLoading ? (
                <div className="flex items-center justify-center py-32 gap-3 text-[#8B949E]">
                  <Loader2 className="w-6 h-6 animate-spin" /> Yuklanmoqda...
                </div>
              ) : orders.length === 0 ? (
                <div className="rounded-2xl border border-[#30363D] p-16 flex flex-col items-center gap-3 text-[#484F58]" style={{ background: "#161B22" }}>
                  <TrendingUp className="w-12 h-12" />
                  <p className="font-bold text-sm">Hozircha sotuv yo'q</p>
                  <p className="text-xs text-[#8B949E] text-center max-w-sm">
                    Xaridor ko'chat olgandan so'ng bu yerda ko'rinadi.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#30363D] overflow-hidden" style={{ background: "#161B22" }}>
                  <div className="grid grid-cols-[2fr_1.5fr_1fr_1fr_1fr] gap-4 px-6 py-3 border-b border-[#21262D]">
                    {["Xaridor", "Ko'chat", "Soni", "Summa", "Sana"].map(h => (
                      <span key={h} className="text-[10px] font-black text-[#484F58] uppercase tracking-widest">{h}</span>
                    ))}
                  </div>
                  <div className="divide-y divide-[#21262D]">
                    {orders.map(order => (
                      <div key={order.id} className="grid grid-cols-[2fr_1.5fr_1fr_1fr_1fr] gap-4 items-center px-6 py-4 hover:bg-white/[0.02] transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl eco-gradient flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                            {order.user?.name?.charAt(0) ?? "?"}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-white text-sm truncate">{order.user?.name ?? "—"}</div>
                            <div className="text-[11px] text-[#8B949E] truncate">{order.user?.phone ?? ""}</div>
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white text-sm truncate">{order.plant?.name ?? "—"}</div>
                          <div className="text-[11px] text-[#8B949E] truncate">{order.plant?.type ?? ""}</div>
                        </div>
                        <div className="font-bold text-emerald-400 text-sm">{order.quantity} ta</div>
                        <div className="font-bold text-blue-400 text-sm">{(order.totalPrice || 0).toLocaleString()} so'm</div>
                        <div className="text-[11px] text-[#8B949E]">
                          {new Date(order.createdAt).toLocaleDateString("uz-UZ", { day: "2-digit", month: "2-digit", year: "2-digit" })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

        </div>
      </main>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative w-full max-w-lg rounded-2xl border border-[#30363D] p-8 space-y-5 max-h-[90vh] overflow-y-auto" style={{ background: "#161B22" }}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-white">
                {modal === "add" ? "Yangi Ko'chat" : "Ko'chatni Tahrirlash"}
              </h2>
              <button onClick={closeModal} className="p-2 rounded-xl hover:bg-white/5 text-[#8B949E] transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {formError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Nomi *", key: "name", col: 2, placeholder: "Olcha, Anor..." },
                { label: "Unikal Kod *", key: "uniqueCode", col: 1, placeholder: "PLT-001" },
              ].map(f => (
                <div key={f.key} className={`col-span-${f.col} space-y-1.5`}>
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#8B949E]">{f.label}</label>
                  <input
                    type="text"
                    placeholder={f.placeholder}
                    value={(form as any)[f.key]}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl text-sm font-medium text-white border border-[#30363D] outline-none focus:border-emerald-500/50 transition-all"
                    style={{ background: "#0D1117" }}
                  />
                </div>
              ))}

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-[#8B949E]">Tur</label>
                <select
                  value={form.type}
                  onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl text-sm font-medium text-white border border-[#30363D] outline-none focus:border-emerald-500/50 transition-all"
                  style={{ background: "#0D1117" }}
                >
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              {[
                { label: "Narx (so'm)", key: "price", type: "number" },
                { label: "Shtok (dona)", key: "stock", type: "number" },
              ].map(f => (
                <div key={f.key} className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#8B949E]">{f.label}</label>
                  <input
                    type={f.type}
                    min={0}
                    value={(form as any)[f.key]}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: Number(e.target.value) }))}
                    className="w-full px-4 py-3 rounded-xl text-sm font-medium text-white border border-[#30363D] outline-none focus:border-emerald-500/50 transition-all"
                    style={{ background: "#0D1117" }}
                  />
                </div>
              ))}

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-[#8B949E]">Rasm</label>
                <input
                  ref={imageFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                {form.image ? (
                  <div className="relative rounded-xl overflow-hidden border border-[#30363D]" style={{ background: "#0D1117" }}>
                    <img
                      src={form.image}
                      alt="preview"
                      className="w-full h-40 object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 hover:opacity-100 transition-opacity bg-black/60">
                      <button
                        type="button"
                        onClick={() => imageFileRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition-all flex items-center gap-1"
                      >
                        <Upload className="w-3 h-3" /> Almashtirish
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm(f => ({ ...f, image: "" }))}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-red-600/80 hover:bg-red-500 transition-all flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> O'chirish
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => imageFileRef.current?.click()}
                    className="w-full h-32 rounded-xl border-2 border-dashed border-[#30363D] hover:border-emerald-500/50 transition-all flex flex-col items-center justify-center gap-2 text-[#8B949E] hover:text-emerald-400"
                    style={{ background: "#0D1117" }}
                  >
                    <ImageIcon className="w-8 h-8" />
                    <span className="text-xs font-bold">Rasm yuklash</span>
                    <span className="text-[10px] opacity-60">PNG, JPG, WEBP · max 5MB</span>
                  </button>
                )}
                <input
                  type="text"
                  placeholder="Yoki URL kiriting: https://..."
                  value={form.image?.startsWith("data:") ? "" : (form.image ?? "")}
                  onChange={e => setForm(f => ({ ...f, image: e.target.value }))}
                  onKeyDown={e => e.key === "Enter" && e.preventDefault()}
                  className="w-full px-4 py-2.5 rounded-xl text-xs font-medium text-[#8B949E] border border-[#30363D] outline-none focus:border-emerald-500/50 transition-all"
                  style={{ background: "#0D1117" }}
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-[#8B949E]">Tavsif</label>
                <textarea
                  rows={2}
                  placeholder="Qisqacha tavsif..."
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl text-sm font-medium text-white border border-[#30363D] outline-none focus:border-emerald-500/50 transition-all resize-none"
                  style={{ background: "#0D1117" }}
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-[#8B949E]">Parvarishlash tavsiyasi</label>
                <textarea
                  rows={2}
                  placeholder="Parvarishlash..."
                  value={form.careGuide}
                  onChange={e => setForm(f => ({ ...f, careGuide: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl text-sm font-medium text-white border border-[#30363D] outline-none focus:border-emerald-500/50 transition-all resize-none"
                  style={{ background: "#0D1117" }}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={closeModal}
                className="flex-1 py-3 rounded-xl text-sm font-bold text-[#8B949E] border border-[#30363D] hover:border-[#484F58] transition-all"
              >
                Bekor
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-[2] py-3 rounded-xl text-sm font-bold text-white eco-gradient hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-40"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Saqlash</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
