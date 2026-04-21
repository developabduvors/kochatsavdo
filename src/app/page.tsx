"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import socket from "@/lib/socket";
import {
  ArrowRight,
  Leaf,
  Users,
  Clock,
  ShieldCheck,
  ShoppingBag,
  MoveRight,
  Plus,
  Timer
} from "lucide-react";

export default function Home() {
  const [plants, setPlants] = useState([]);
  const [stats, setStats] = useState({ waiting: 0, called: 0, completed: 0 });
  const [hasOrdered, setHasOrdered] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let buyerUser: { id?: string; role?: string } | null = null;
    const stored = localStorage.getItem("user");
    if (stored) {
      const u = JSON.parse(stored);
      buyerUser = u;
      if (u.role === "TADBIRKOR") { router.replace("/dashboard"); return; }

      if (localStorage.getItem("hasOrdered") === "true") {
        setHasOrdered(true);
      } else {
        // API dan tekshir (oldin xarid qilgan foydalanuvchilar uchun)
        api.get("/orders/my").then((res) => {
          if (res.data?.length > 0) {
            localStorage.setItem("hasOrdered", "true");
            setHasOrdered(true);
          }
        }).catch(() => {});
      }
    }

    const loadBuyerStats = async () => {
      if (buyerUser?.role !== "XARIDOR") return;
      try {
        const [myQueueRes, myOrdersRes] = await Promise.all([
          api.get("/queue/my"),
          api.get("/orders/my"),
        ]);

        const myQueues = Array.isArray(myQueueRes.data) ? myQueueRes.data : [];
        const myOrders = Array.isArray(myOrdersRes.data) ? myOrdersRes.data : [];

        setStats({
          waiting: myQueues.filter((q: any) => q.status === "WAITING").length,
          called: myQueues.filter((q: any) => q.status === "CALLED").length,
          completed: myOrders.length,
        });

        if (myOrders.length > 0) {
          localStorage.setItem("hasOrdered", "true");
          setHasOrdered(true);
        }
      } catch (err) {
        console.error("Buyer statistikani yuklashda xato:", err);
      }
    };

    const handleOrderCreated = () => {
      setHasOrdered(true);
      void loadBuyerStats();
    };
    window.addEventListener("order-created", handleOrderCreated);

    const fetchData = async () => {
      try {
        const [plantsRes] = await Promise.all([api.get("/plants")]);
        setPlants(plantsRes.data.slice(0, 4));

        if (buyerUser?.role === "XARIDOR") {
          await loadBuyerStats();
        } else {
          setStats({ waiting: 0, called: 0, completed: 0 });
        }
      } catch (err) {
        console.error("Ma'lumotlarni yuklashda xato:", err);
      }
    };
    fetchData();

    if (buyerUser?.id && buyerUser.role === "XARIDOR") {
      if (!socket.connected) socket.connect();
      socket.on("order-created", ({ userId }: { userId: string }) => {
        if (userId === buyerUser?.id) {
          setHasOrdered(true);
          void loadBuyerStats();
        }
      });
      socket.on("queue-status-changed", ({ userId }: { userId: string }) => {
        if (userId === buyerUser?.id) {
          void loadBuyerStats();
        }
      });
    }

    return () => {
      window.removeEventListener("order-created", handleOrderCreated);
      socket.off("order-created");
      socket.off("queue-status-changed");
    };
  }, [router]);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] pt-24 pb-24 md:pt-32 md:pb-40 flex items-center overflow-hidden bg-[url('https://images.unsplash.com/photo-1592150621344-964ef510aae1?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center">
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl space-y-6 md:space-y-8 animate-in slide-in-from-left-20 duration-1000">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-primary/20 backdrop-blur-md border border-primary/30 rounded-full text-accent font-bold text-xs md:text-sm uppercase tracking-widest shadow-2xl">
              <Leaf className="w-3 h-3 md:w-4 md:h-4" /> Aqlli Ko'chat Tizimi
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-black text-white leading-[0.95] tracking-tighter uppercase drop-shadow-lg">
              KO'CHAT <br />
              <span className="text-accent underline decoration-accent/30 decoration-4 md:decoration-8 underline-offset-4 md:underline-offset-8 italic">TANLANG</span> <br />
              NAVBATDA <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-white">TURMANG</span>
            </h1>
            <p className="text-base md:text-xl text-white/80 max-w-xl font-medium leading-relaxed drop-shadow-md">
              O'zbekistondagi ilk raqamli ko'chat bozori. Dalaga bormasdan navbatga turing,
              ko'chat tanlang va parvarishlash qo'llanmasini bot orqali oling.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-4 md:pt-8">
              <Link
                href="/plants"
                className="px-8 py-4 md:px-10 md:py-5 eco-gradient text-white rounded-2xl font-black text-base md:text-lg shadow-2xl shadow-primary/40 hover:scale-[1.03] active:scale-[0.97] transition-all flex items-center justify-center gap-3 group"
              >
                Ko'chat Tanlash
                <ShoppingBag className="w-5 h-5 md:w-6 md:h-6 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/location"
                className="px-8 py-4 md:px-10 md:py-5 bg-white/10 backdrop-blur-xl border-2 border-white/20 text-white rounded-2xl font-black text-base md:text-lg hover:bg-white/20 transition-all flex items-center justify-center gap-3"
              >
                Bizning Manzil
                <ArrowRight className="w-5 h-5 md:w-6 md:h-6" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-10 relative z-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {[
              { icon: Timer, bg: "bg-orange-50", iconColor: "text-orange-500", value: stats.waiting, label: "Kutilmoqda", border: "border-orange-100" },
              { icon: Users, bg: "bg-blue-50", iconColor: "text-blue-500", value: stats.called, label: "Chaqirilgan", border: "border-blue-100" },
              { icon: ShieldCheck, bg: "bg-emerald-50", iconColor: "text-emerald-600", value: stats.completed, label: "Yakunlangan", border: "border-emerald-100" },
            ].map(({ icon: Icon, bg, iconColor, value, label, border }) => (
              <div key={label} className={`glass border ${border} p-5 md:p-6 rounded-2xl eco-card-hover flex flex-col items-center text-center justify-center min-h-[120px] md:min-h-[140px]`}>
                <div className={`w-9 h-9 md:w-11 md:h-11 ${bg} rounded-xl flex items-center justify-center mb-2.5 ${iconColor}`}>
                  <Icon className="w-4 h-4 md:w-5 md:h-5" />
                </div>
                <span className="text-2xl md:text-3xl font-black text-secondary leading-none">{value}</span>
                <span className="text-[10px] font-bold text-secondary/40 uppercase tracking-widest mt-1">{label}</span>
              </div>
            ))}
            <div className="eco-gradient p-5 md:p-6 rounded-2xl shadow-xl flex flex-col items-center justify-center text-center text-white min-h-[120px] md:min-h-[140px] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer group col-span-2 md:col-span-1">
              <Plus className="w-7 h-7 md:w-9 md:h-9 mb-2 group-hover:rotate-90 transition-transform duration-500" />
              <span className="text-sm md:text-base font-black leading-tight uppercase tracking-tight">Navbatga Turish</span>
              <Link href="/plants" className="mt-2.5 text-[10px] font-black uppercase tracking-widest bg-white/20 px-4 py-1 rounded-full hover:bg-white/40 transition-colors">Hoziroq</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Plants */}
      <section className="py-14 bg-white/50">
        <div className="container mx-auto px-4">
          <div className="flex items-end justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center gap-2 text-primary font-black uppercase text-xs tracking-widest mb-2">
                <ShoppingBag className="w-4 h-4" /> Mashhur Ko'chatlar
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-secondary tracking-tighter">Eng ko'p <span className="text-primary italic">sotilayotgan</span></h2>
            </div>
            <Link href="/plants" className="group flex items-center gap-2 text-primary font-black text-sm hover:translate-x-1 transition-transform whitespace-nowrap">
              Barchasini ko'rish <MoveRight className="w-5 h-5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {plants.map((plant: any) => (
              <Link
                key={plant.id}
                href="/plants"
                className="glass rounded-3xl overflow-hidden eco-card-hover group border border-primary/5 block"
              >
                <div className="h-48 sm:h-56 relative bg-secondary/5 overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent z-10" />
                  <div className="absolute top-3 left-3 z-20 px-2.5 py-0.5 bg-white/90 backdrop-blur text-primary text-[9px] font-black uppercase tracking-widest rounded-full shadow-sm max-w-[80%] truncate">
                    {plant.type}
                  </div>
                  <div className="absolute bottom-3 left-3 z-20">
                    <div className="text-white font-black text-base sm:text-lg leading-tight drop-shadow">{plant.name}</div>
                    <div className="text-white/60 text-[10px] font-bold">#{plant.uniqueCode}</div>
                  </div>
                  <img
                    src={plant.image || "https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?q=80&w=2070&auto=format&fit=crop"}
                    alt={plant.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                </div>
                <div className="p-4 sm:p-5 flex items-center justify-between">
                  <div>
                    <div className="text-[9px] font-black text-secondary/40 uppercase tracking-widest">Narxi</div>
                    <div className="text-base sm:text-xl font-black text-primary leading-none">{plant.price.toLocaleString()} <span className="text-xs font-bold text-secondary/40">so'm</span></div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="text-right">
                      <div className="text-[9px] font-black text-secondary/40 uppercase tracking-widest">Mavjud</div>
                      <div className="text-sm font-black text-secondary">{plant.stock} ta</div>
                    </div>
                    <div className="w-8 h-8 rounded-xl bg-secondary/5 group-hover:bg-primary transition-colors flex items-center justify-center flex-shrink-0">
                      <ArrowRight className="w-3.5 h-3.5 text-secondary group-hover:text-white transition-colors" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* YouTube Videos Section — faqat xarid qilganlar ko'radi */}
      {hasOrdered && <section className="py-24 bg-white/80">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 text-primary font-black uppercase text-sm tracking-widest">
              <Leaf className="w-5 h-5" /> Foydali Videolar
            </div>
            <h2 className="text-5xl font-black text-secondary tracking-tighter">
              Ko'chatlar haqida <span className="text-primary italic underline underline-offset-8">bilimlar</span>
            </h2>
            <p className="text-lg text-secondary/60 max-w-2xl mx-auto font-medium">
              Ko'chatlarni parvarish qilish, ekish va ularga g'amxo'rlik qilish bo'yicha eng yaxshi qo'llanmalar.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                id: "dQw4w9WgXcQ",
                title: "Ko'chat ekish asoslari",
                desc: "Yangi boshlanuvchilar uchun ko'chat ekish bo'yicha to'liq qo'llanma"
              },
              {
                id: "ZZ5LpwO-An4",
                title: "Meva daraxti ko'chatlari",
                desc: "Meva daraxtlarini parvarishlash va hosil olish sirlari"
              },
              {
                id: "8mSmNKE3Ne0",
                title: "Gul ko'chatlari parvarishi",
                desc: "Chiroyli gul ko'chatlarini uyda o'stirish usullari"
              },
              {
                id: "ktvTqknDobU",
                title: "Tuproq tayyorlash",
                desc: "Ko'chatlar uchun ideal tuproq tarkibini tayyorlash"
              },
              {
                id: "l2eABGh0AhY",
                title: "Sug'orish texnikasi",
                desc: "Ko'chatlarni to'g'ri sug'orish vaqti va miqdori"
              },
              {
                id: "OPf0YbXqDm0",
                title: "Organik o'g'it ishlatish",
                desc: "Tabiiy o'g'itlar yordamida ko'chatlarni oziqlantiris"
              },
            ].map((video) => (
              <div key={video.id} className="glass rounded-[2rem] overflow-hidden eco-card-hover border border-primary/5 group">
                <div className="relative w-full" style={{ paddingTop: "56.25%" }}>
                  <iframe
                    className="absolute inset-0 w-full h-full"
                    src={`https://www.youtube.com/embed/${video.id}?rel=0&modestbranding=1`}
                    title={video.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="text-lg font-black text-secondary group-hover:text-primary transition-colors">{video.title}</h3>
                  <p className="text-sm font-medium text-secondary/50 leading-relaxed">{video.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>}

      {/* Features Showcase */}
      <section className="py-16 eco-gradient text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -mr-24 -mt-24 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-accent/10 rounded-full -ml-24 -mb-24 blur-3xl" />
        <div className="container mx-auto px-4 relative z-10">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tighter text-center mb-10 uppercase italic">Nega bizni tanlashadi?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10">
            {[
              { icon: Clock, title: "Vaqtni Tejang", desc: "Dalada uzoq vaqt navbat kutishni unuting. Hammasi onlayn." },
              { icon: Leaf, title: "Sifatli Ko'chatlar", desc: "Har bir ko'chat mutaxassislar nazoratidan o'tgan.", bg: "bg-accent/20 border-accent/20" },
              { icon: ShoppingBag, title: "Raqamli Nazorat", desc: "Ko'chatlar tarixi va qo'llanmalari hamisha qo'lingizda." },
            ].map(({ icon: Icon, title, desc, bg }) => (
              <div key={title} className="flex flex-col items-center text-center gap-5">
                <div className={`w-16 h-16 ${bg || "bg-white/10 border-white/20"} border-2 rounded-2xl flex items-center justify-center hover:rotate-6 transition-transform`}>
                  <Icon className="w-8 h-8 text-accent" />
                </div>
                <div>
                  <h3 className="text-xl font-black mb-2">{title}</h3>
                  <p className="text-white/70 text-sm font-medium leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
