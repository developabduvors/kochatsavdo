"use client";

import dynamic from "next/dynamic";
import { 
  MapPin, 
  Map as MapIcon, 
  Navigation, 
  Phone, 
  Clock, 
  Leaf, 
  ArrowRight,
  Info 
} from "lucide-react";

// Dynamically import Leaflet components to avoid SSR issues
const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((mod) => mod.Marker), { ssr: false });
const Popup = dynamic(() => import("react-leaflet").then((mod) => mod.Popup), { ssr: false });

import Link from "next/link";
import { useEffect, useState } from "react";

export default function LocationPage() {
  const [isMounted, setIsMounted] = useState(false);
  const position: [number, number] = [41.2858, 69.8485]; // Mock coordinates for Parkent/Nursery

  useEffect(() => {
    setIsMounted(true);
    // Fix for Leaflet marker icons in Next.js
    if (typeof window !== "undefined") {
      const L = require("leaflet");
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
      });
    }
  }, []);

  return (
    <div className="container mx-auto px-4 py-12 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary font-black text-xs uppercase tracking-widest leading-none">
              <MapPin className="w-4 h-4" /> Bizning Manzilimiz
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-secondary tracking-tighter">Xo'jalik <span className="text-primary italic underline underline-offset-8">Manzili</span></h1>
            <p className="text-secondary/50 font-medium max-w-xl text-sm md:text-lg uppercase tracking-wider">Parkent tumani, Zarkent qishlog'i, Ko'chatzor ko'chasi</p>
          </div>
          
          <div className="flex items-center gap-4 p-6 glass rounded-3xl border border-primary/5 shadow-xl shadow-primary/5">
            <div className="w-12 h-12 eco-gradient rounded-2xl flex items-center justify-center text-white shadow-lg">
              <Navigation className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-black text-secondary/40 uppercase tracking-widest leading-none">Yo'lga Chiqish</div>
              <a 
                href={`https://www.google.com/maps/dir/?api=1&destination=${position[0]},${position[1]}`} 
                target="_blank" 
                className="text-sm font-black text-primary hover:underline hover:scale-105 transition-transform block"
              >
                Google Maps orqali yo'nalish
              </a>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Map */}
          <div className="lg:col-span-2 h-[450px] md:h-[600px] glass rounded-3xl md:rounded-[3rem] overflow-hidden border-4 md:border-8 border-white p-2 shadow-2xl relative">
            <div className="absolute top-4 left-4 md:top-8 md:left-8 z-[50] glass p-3 md:p-4 rounded-2xl border border-primary/10 shadow-xl max-w-[200px] md:max-w-xs space-y-2 md:space-y-3">
              <h4 className="font-black text-secondary flex items-center gap-2">
                <Info className="w-5 h-5 text-primary" /> Diqqat!
              </h4>
              <p className="text-xs text-secondary/60 font-medium leading-relaxed leading-relaxed">
                Dalaga kelishdan oldin navbatga turing, shunda kutish vaqtingizni qisqartirasiz.
              </p>
            </div>

            {isMounted && (
              <MapContainer 
                center={position} 
                zoom={13} 
                scrollWheelZoom={false}
                style={{ height: "100%", width: "100%", borderRadius: "2.5rem" }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={position}>
                  <Popup>
                    <div className="p-3 text-center space-y-2">
                      <div className="w-10 h-10 eco-gradient rounded-xl flex items-center justify-center text-white mx-auto shadow-lg">
                        <Leaf className="w-6 h-6" />
                      </div>
                      <h4 className="font-black text-secondary uppercase tracking-tighter">Ko'chat Bozor</h4>
                      <p className="text-[10px] font-bold opacity-60">Sizni kutamiz!</p>
                    </div>
                  </Popup>
                </Marker>
              </MapContainer>
            )}
          </div>

          {/* Details Sidebar */}
          <div className="space-y-8">
            <div className="glass rounded-3xl md:rounded-[3rem] p-6 md:p-10 space-y-8 md:space-y-10 border border-primary/5 shadow-xl">
              <h3 className="text-2xl md:text-3xl font-black text-secondary tracking-tight">Keling, ko'rishamiz!</h3>
              
              <div className="space-y-8">
                <div className="flex items-start gap-6 group">
                  <div className="w-14 h-14 flex-shrink-0 bg-primary/5 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                    <MapPin className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-black text-secondary uppercase text-xs tracking-widest opacity-60">Manzil</h4>
                    <p className="text-lg font-bold text-secondary leading-snug">Parkent tumani, Zarkent qishlog'i, Ko'chatzor ko'chasi, 45-uy</p>
                  </div>
                </div>

                <div className="flex items-start gap-6 group">
                  <div className="w-14 h-14 flex-shrink-0 bg-accent/20 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                    <Clock className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-black text-secondary uppercase text-xs tracking-widest opacity-60">Ish Vaqti</h4>
                    <p className="text-lg font-bold text-secondary leading-snug">Har kuni: 06:00 — 19:00 <br /> <span className="text-accent italic text-sm">Dam olish kunisiz</span></p>
                  </div>
                </div>

                <div className="flex items-start gap-6 group">
                  <div className="w-14 h-14 flex-shrink-0 bg-secondary/5 rounded-2xl flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-white transition-all shadow-sm">
                    <Phone className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-black text-secondary uppercase text-xs tracking-widest opacity-60">Telefon</h4>
                    <p className="text-lg font-black text-secondary leading-snug">+998 90 123 45 67</p>
                    <p className="text-sm font-medium text-secondary/40">+998 90 765 43 21</p>
                  </div>
                </div>
              </div>

              <div className="pt-10 border-t border-secondary/5 space-y-6">
                <h4 className="text-xs font-black text-secondary/40 uppercase tracking-widest">Qulayliklar</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-white/50 rounded-2xl flex flex-col items-center gap-2 text-center border border-primary/5">
                    <div className="w-3 h-3 bg-primary rounded-full animate-pulse" />
                    <span className="text-[10px] font-black uppercase text-secondary">Beplat Parking</span>
                  </div>
                  <div className="p-4 bg-white/50 rounded-2xl flex flex-col items-center gap-2 text-center border border-primary/5">
                    <div className="w-3 h-3 bg-accent rounded-full animate-pulse" />
                    <span className="text-[10px] font-black uppercase text-secondary">Yuklash xizmati</span>
                  </div>
                </div>
              </div>
              
              <Link 
                href="/plants" 
                className="w-full py-5 eco-gradient text-white rounded-[1.5rem] font-black text-lg shadow-2xl shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 group"
              >
                Ko'chat Tanlash
                <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
