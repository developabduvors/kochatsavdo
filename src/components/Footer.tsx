"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Leaf } from "lucide-react";

export default function Footer() {
  const pathname = usePathname();

  if (!pathname || pathname.startsWith("/dashboard") || pathname.startsWith("/auth") || pathname.startsWith("/chat")) {
    return null;
  }

  return (
    <footer className="bg-secondary text-white py-16 mt-32 relative overflow-hidden">
      {/* Footer Decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full -mr-48 -mt-48 blur-3xl" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/5 rounded-full -ml-32 -mb-32 blur-2xl" />

      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12 relative z-10">
        <div className="md:col-span-2 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 eco-gradient rounded-xl flex items-center justify-center shadow-lg">
              <Leaf className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black tracking-tighter uppercase drop-shadow-sm">
              Ko'chat<span className="text-accent">Bozor</span>
            </span>
          </div>
          <p className="text-white/60 text-sm leading-relaxed max-w-sm font-medium">
            Daladagi tirbandlikni yo'qotish va ko'chat savdosini raqamlashtirish uchun zamonaviy yechim. Biz bilan tabiatga yaqinroq bo'ling.
          </p>
          <div className="flex items-center gap-4 pt-4">
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-primary transition-all cursor-pointer">
              <span className="text-xs font-black">TG</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-primary transition-all cursor-pointer">
              <span className="text-xs font-black">IG</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-primary transition-all cursor-pointer">
              <span className="text-xs font-black">FB</span>
            </div>
          </div>
        </div>
        
        <div className="space-y-6">
          <h4 className="font-black text-xs uppercase tracking-[0.2em] text-accent/60">Platforma</h4>
          <ul className="space-y-3 text-white/70 text-sm font-bold">
            <li><Link href="/plants" className="hover:text-accent transition-colors">Ko'chatlar Katalogi</Link></li>
            <li><Link href="/queue" className="hover:text-accent transition-colors">Navbatga Turish</Link></li>
            <li><Link href="/location" className="hover:text-accent transition-colors">Bizning Manzil</Link></li>
            <li><Link href="/auth/register" className="hover:text-accent transition-colors">Ro'yxatdan o'tish</Link></li>
          </ul>
        </div>

        <div className="space-y-6">
          <h4 className="font-black text-xs uppercase tracking-[0.2em] text-accent/60">Bog'lanish</h4>
          <div className="space-y-4">
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase text-white/30 tracking-widest leading-none mb-1">Manzil</span>
              <span className="text-sm font-bold text-white/80">Toshkent vil., Parkent tumani</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase text-white/30 tracking-widest leading-none mb-1">Telefon</span>
              <span className="text-sm font-black text-accent">+998 90 123 45 67</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase text-white/30 tracking-widest leading-none mb-1">E-pochta</span>
              <span className="text-sm font-bold text-white/80">info@kochatbozor.uz</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 border-t border-white/5 mt-16 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-white/30 text-[10px] font-black uppercase tracking-widest">
        <span>© 2024 Ko'chatBozor. Barcha huquqlar himoyalangan.</span>
        <div className="flex items-center gap-6">
          <Link href="#" className="hover:text-white transition-colors">Maxfiylik Siyosati</Link>
          <Link href="#" className="hover:text-white transition-colors">Foydalanish Shartlari</Link>
        </div>
      </div>
    </footer>
  );
}
