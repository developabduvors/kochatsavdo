"use client";

import { useEffect, useState } from "react";
import { WifiOff, RefreshCw, Leaf, Sprout } from "lucide-react";

export default function OfflinePage() {
  const [dots, setDots] = useState(".");

  useEffect(() => {
    const id = setInterval(() => setDots(d => d.length >= 3 ? "." : d + "."), 600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-green-50 to-emerald-50">
      {/* Animated background leaves */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <Leaf
            key={i}
            className="absolute text-green-200 opacity-40 animate-pulse"
            style={{
              width: `${24 + i * 8}px`,
              height: `${24 + i * 8}px`,
              top: `${10 + i * 14}%`,
              left: `${5 + i * 16}%`,
              animationDelay: `${i * 0.4}s`,
              transform: `rotate(${i * 30}deg)`
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-sm space-y-8">
        {/* Icon */}
        <div className="relative">
          <div className="w-28 h-28 bg-white rounded-full shadow-xl shadow-green-200 flex items-center justify-center">
            <Sprout className="w-14 h-14 text-green-600" />
          </div>
          <div className="absolute -top-2 -right-2 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shadow-md">
            <WifiOff className="w-5 h-5 text-red-500" />
          </div>
        </div>

        {/* Text */}
        <div className="space-y-3">
          <h1 className="text-3xl font-black text-green-900 tracking-tight">
            Siz Oflayn Holatsiz
          </h1>
          <p className="text-green-700/70 font-medium leading-relaxed">
            Internet aloqasi yo'q. Ko'chatlaringiz siz kutayotir{dots}
          </p>
        </div>

        {/* Tips */}
        <div className="w-full bg-white/80 backdrop-blur rounded-2xl p-5 border border-green-100 shadow-sm space-y-3 text-left">
          <p className="text-xs font-black text-green-600 uppercase tracking-widest">Nima qilish kerak?</p>
          {[
            "Wi-Fi yoki mobil internetni tekshiring",
            "Router/modemni qayta yoqing",
            "Biroz kutib, sahifani yangilang",
          ].map((tip, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-[10px] font-black text-green-700">{i + 1}</span>
              </div>
              <p className="text-sm text-green-800 font-medium">{tip}</p>
            </div>
          ))}
        </div>

        {/* Retry button */}
        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-3 px-8 py-4 bg-green-600 hover:bg-green-700 active:scale-95 text-white font-black rounded-2xl shadow-lg shadow-green-500/30 transition-all"
        >
          <RefreshCw className="w-5 h-5" />
          Qayta Urinib Ko'rish
        </button>

        <p className="text-xs text-green-600/50 font-medium">Ko'chat Bozor • Smart Nursery</p>
      </div>
    </div>
  );
}
