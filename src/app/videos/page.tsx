"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PlayCircle, Lock } from "lucide-react";
import Link from "next/link";
import api from "@/lib/api";

// ✏️ Har bir src ga o’z YouTube linkinizni qo’ying (watch?v= yoki embed/ — ikkalasi ishlaydi)
const videos = [
  { src: "https://www.youtube.com/watch?v=F9pA54BVhNc", title: "Bog’ yaratish asoslari", desc: "0 dan uzumchilik va bog’dorchilik intensiv qo’llanma", tag: "Boshlang’ich" },
  { src: "https://www.youtube.com/watch?v=iYNoK7qbX7I", title: "Tuproq tayyorlash", desc: "Ko’chatlar uchun ideal tuproq tarkibini tayyorlash", tag: "Tuproq" },
  { src: "https://www.youtube.com/watch?v=vBqyBhm-kII", title: "Gul ko’chatlari parvarishi", desc: "Chiroyli gul ko’chatlarini uyda o’stirish usullari", tag: "Gullar" },
  { src: "https://www.youtube.com/watch?v=iPSSUXjUZQs", title: "Sug’orish texnikasi", desc: "Ko’chatlarni to’g’ri sug’orish vaqti va miqdori", tag: "Parvarishlash" },
  { src: "https://www.youtube.com/watch?v=cxALJ4Q-mBs", title: "Organik o’g’it ishlatish", desc: "Tabiiy o’g’itlar yordamida ko’chatlarni oziqlantirish", tag: "O’g’it" },
  { src: "https://www.youtube.com/watch?v=ZD5eoOppTx0qa", title: "Meva daraxti ko’chatlari", desc: "Meva daraxtlarini parvarishlash va hosil olish sirlari", tag: "Mevali" },
];

export default function VideosPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) { router.replace("/auth/login"); return; }

    const u = JSON.parse(userStr);
    if (u.role === "TADBIRKOR") { setAllowed(true); return; }
    if (localStorage.getItem("hasOrdered") === "true") { setAllowed(true); return; }

    // localStorage da yo'q — API dan tekshir
    api.get("/order/my").then((res) => {
      if (res.data?.length > 0) {
        localStorage.setItem("hasOrdered", "true");
        setAllowed(true);
      } else {
        setAllowed(false);
      }
    }).catch(() => setAllowed(false));
  }, [router]);

  if (allowed === null) return null;

  if (!allowed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-4 text-center">
        <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center">
          <Lock className="w-10 h-10 text-primary" />
        </div>
        <h2 className="text-3xl font-black text-secondary tracking-tighter">Kirish cheklangan</h2>
        <p className="text-secondary/60 font-medium max-w-sm">
          Videolarni ko'rish uchun kamida bitta ko'chat xarid qilishingiz kerak.
        </p>
        <Link
          href="/plants"
          className="px-8 py-4 eco-gradient text-white rounded-2xl font-black text-base shadow-xl hover:scale-[1.05] transition-all"
        >
          Ko'chatlarni Ko'rish
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-8 pb-24">
      {/* Header */}
      <section className="py-16 px-4 text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full text-primary font-black text-sm uppercase tracking-widest">
          <PlayCircle className="w-4 h-4" /> Foydali Videolar
        </div>
        <h1 className="text-5xl font-black text-secondary tracking-tighter">
          Ko'chatlar haqida{" "}
          <span className="text-primary italic underline underline-offset-8">bilimlar</span>
        </h1>
        <p className="text-lg text-secondary/60 max-w-xl mx-auto font-medium leading-relaxed">
          Ko'chatlarni parvarish qilish, ekish va ularga g'amxo'rlik qilish
          bo'yicha eng yaxshi qo'llanmalar.
        </p>
      </section>

      {/* Videos Grid */}
      <section className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {videos.map((video) => (
            <div
              key={video.src}
              className="glass rounded-[2rem] overflow-hidden eco-card-hover border border-primary/5 group"
            >
              {/* YouTube iframe */}
              <div className="relative w-full" style={{ paddingTop: "56.25%" }}>
                <iframe
                  className="absolute inset-0 w-full h-full"
                  src={video.src.includes("watch?v=") ? video.src.replace("watch?v=", "embed/") : video.src}
                  title={video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>

              {/* Info */}
              <div className="p-6 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-black text-secondary group-hover:text-primary transition-colors leading-tight">
                    {video.title}
                  </h3>
                  <span className="shrink-0 px-2 py-1 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest rounded-full">
                    {video.tag}
                  </span>
                </div>
                <p className="text-sm font-medium text-secondary/50 leading-relaxed">
                  {video.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
