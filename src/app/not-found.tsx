import Link from "next/link";
import { Leaf, Home, LayoutDashboard } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-200px)] flex flex-col items-center justify-center px-4 py-20 text-center">
      <div className="w-16 h-16 eco-gradient rounded-2xl flex items-center justify-center mb-6 shadow-lg">
        <Leaf className="w-8 h-8 text-white" />
      </div>
      <h1 className="text-6xl font-black text-primary tracking-tighter">404</h1>
      <p className="mt-4 text-secondary/70 font-medium max-w-md">
        Bu sahifa mavjud emas yoki manzil noto‘g‘ri kiritilgan.
      </p>
      <div className="mt-10 flex flex-wrap gap-4 justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl eco-gradient text-white font-bold text-sm shadow-lg hover:opacity-90 transition-opacity"
        >
          <Home className="w-4 h-4" /> Bosh sahifa
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-primary/30 text-primary font-bold text-sm hover:bg-primary/5 transition-colors"
        >
          <LayoutDashboard className="w-4 h-4" /> Dashboard
        </Link>
        <Link
          href="/plants"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-secondary/20 text-secondary font-bold text-sm hover:bg-secondary/5 transition-colors"
        >
          Ko&apos;chatlar
        </Link>
      </div>
    </div>
  );
}
