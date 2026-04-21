"use client";

import { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import {
  Search, Leaf, Plus, Minus, Loader2, X,
  CheckCircle2, ShoppingCart, ArrowRight, SlidersHorizontal, User, ChevronLeft, Lock,
  Save, Package, CreditCard, Handshake, ImagePlus, Link2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import PaymentModal from "@/components/PaymentModal";

const TYPES = ["Mevali daraxt", "Mevali buta", "Tok (liana)", "Boshqa"];
const EMPTY_FORM = { name: "", type: "Mevali daraxt", uniqueCode: "", price: "", stock: "", description: "", image: "", careGuide: "" };

const CATEGORIES = ["Barchasi", "Mevali daraxt", "Mevali buta", "Tok (liana)"];

// step: null | 'tadbirkor' | 'payment' | 'form'
type Step = null | "tadbirkor" | "payment" | "form";

export default function PlantsPage() {
  const [plants, setPlants]             = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState("");
  const [category, setCategory]         = useState("Barchasi");
  const [selected, setSelected]         = useState<any>(null);
  const [quantity, setQuantity]         = useState(1);
  const [queueLoading, setQueueLoading] = useState(false);
  const [success, setSuccess]           = useState(false);
  const [step, setStep]                 = useState<Step>(null);
  const [user, setUser]                 = useState<any>(null);
  const router = useRouter();

  const [tadbirkorlar, setTadbirkorlar] = useState<any[]>([]);
  const [tadbirkor, setTadbirkor]       = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<"face" | "online" | null>(null);
  const [payingQueueId, setPayingQueueId] = useState<string | null>(null);
  const [carPlate, setCarPlate]         = useState("");
  const [custName, setCustName]         = useState("");
  const [custPhone, setCustPhone]       = useState("");

  // Tadbirkor: mahsulot qo'shish
  const [addModal, setAddModal]         = useState(false);
  const [addForm, setAddForm]           = useState({ ...EMPTY_FORM });
  const [addSaving, setAddSaving]       = useState(false);
  const [addError, setAddError]         = useState("");
  const [imageMode, setImageMode]       = useState<"upload" | "url">("upload");
  const imageInputRef                   = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // 1. Load from Auth if available
    const storedUser = localStorage.getItem("user");
    let name = "";
    let phone = "";
    if (storedUser) {
      const u = JSON.parse(storedUser);
      setUser(u);
      name = u.name || "";
      phone = u.phone || "";
    }

    // 2. Load from Guest Persistence (fallbacks)
    const savedPlate = localStorage.getItem("lp_carPlate") || "";
    const savedName = localStorage.getItem("lp_custName") || "";
    const savedPhone = localStorage.getItem("lp_custPhone") || "";

    setCarPlate(savedPlate);
    setCustName(savedName || name);
    setCustPhone(savedPhone || phone);

    Promise.all([
      api.get("/plants"),
      api.get("/auth/tadbirkorlar"),
    ]).then(([r, t]) => {
      setPlants(r.data.filter((p: any, i: number, a: any[]) => a.findIndex((x: any) => x.id === p.id) === i));
      setTadbirkorlar(t.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = plants.filter(p => {
    const q = search.toLowerCase();
    return (p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q))
      && (category === "Barchasi" || p.type === category);
  });

  const closeModal = () => {
    setSelected(null); setStep(null); setSuccess(false);
    setTadbirkor(null); setQuantity(1); setPaymentMethod(null);
  };

  const openTadbirkorStep = () => {
    if (!user) { router.push("/auth/login"); return; }
    setStep("tadbirkor");
  };

  const selectTadbirkor = (t: any) => {
    setTadbirkor(t);
    setStep("payment");
  };

  const selectPaymentMethod = (method: "face" | "online") => {
    setPaymentMethod(method);
    setStep("form");
  };

  const clearForm = () => {
    setCarPlate(""); setCustName(""); setCustPhone("");
    localStorage.removeItem("lp_carPlate");
    localStorage.removeItem("lp_custName");
    localStorage.removeItem("lp_custPhone");
  };

  const handleJoin = async () => {
    if (!carPlate.trim() || !custName.trim() || !custPhone.trim()) {
      alert("Barcha maydonlarni to'ldiring."); return;
    }
    setQueueLoading(true);
    try {
      const { data: queue } = await api.post("/queue/join", {
        plantId: selected.id, quantity,
        tadbirkorId: tadbirkor.id,
        carPlate: carPlate.trim(), customerName: custName.trim(), customerPhone: custPhone.trim(),
      });
      // Persist info
      localStorage.setItem("lp_carPlate", carPlate.trim());
      localStorage.setItem("lp_custName", custName.trim());
      localStorage.setItem("lp_custPhone", custPhone.trim());
      localStorage.setItem("hasOrdered", "true");
      window.dispatchEvent(new CustomEvent("order-created"));

      if (paymentMethod === "online") {
        // Modalni yopib PaymentModal oching
        setSelected(null); setStep(null);
        setTadbirkor(null); setQuantity(1); setPaymentMethod(null);
        setPayingQueueId(queue.id);
      } else {
        setSuccess(true);
        setTimeout(closeModal, 3000);
      }
    } catch (e: any) {
      alert(e.response?.data?.message || "Xato yuz berdi. Tizimga kiring.");
    } finally { setQueueLoading(false); }
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setAddError("Rasm hajmi 5 MB dan oshmasligi kerak"); return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      setAddForm(f => ({ ...f, image: ev.target?.result as string }));
      setAddError("");
    };
    reader.readAsDataURL(file);
  };

  const handleAddPlant = async () => {
    if (!addForm.name.trim() || !addForm.uniqueCode.trim() || !addForm.price) {
      setAddError("Nom, ID kod va narx majburiy."); return;
    }
    setAddSaving(true);
    try {
      await api.post("/plants", {
        ...addForm,
        price: parseFloat(addForm.price),
        stock: parseInt(addForm.stock || "0"),
      });
      const { data } = await api.get("/plants");
      setPlants(data.filter((p: any, i: number, a: any[]) => a.findIndex((x: any) => x.id === p.id) === i));
      setAddModal(false);
      setAddForm({ ...EMPTY_FORM });
      setAddError("");
    } catch (e: any) {
      setAddError(e.response?.data?.message || "Xato yuz berdi.");
    } finally {
      setAddSaving(false);
    }
  };

  return (
    <>
    {payingQueueId && (
      <PaymentModal
        queueId={payingQueueId}
        onClose={() => setPayingQueueId(null)}
        onSuccess={() => setPayingQueueId(null)}
      />
    )}
    <div className="min-h-screen bg-[#F7F9F7]">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3">
          <div className="flex flex-col sm:flex-row gap-2.5 items-start sm:items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <h1 className="text-xl font-black text-gray-900 leading-tight">Ko'chatlar Katalogi</h1>
                <p className="text-xs text-gray-400 font-medium">{filtered.length} ta ko'chat topildi</p>
              </div>
              {user?.role === "TADBIRKOR" && (
                <button
                  onClick={() => { setAddForm({ ...EMPTY_FORM }); setAddError(""); setImageMode("upload"); setAddModal(true); }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white eco-gradient hover:opacity-90 transition-all shadow-md whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" /> Yangi Ko'chat
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300" />
                <input
                  type="text"
                  placeholder="Qidirish..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-700 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all"
                />
              </div>
              <div className="flex items-center gap-0.5 p-1 bg-gray-100 rounded-xl overflow-x-auto no-scrollbar">
                {CATEGORIES.map(c => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex-shrink-0 ${
                      category === c
                        ? "bg-white text-emerald-700 shadow-sm"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-gray-300">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
            <p className="font-bold text-sm">Yuklanmoqda...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-24 gap-3">
            <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center">
              <ShoppingCart className="w-7 h-7 text-gray-300" />
            </div>
            <p className="font-bold text-gray-400">Ko'chatlar topilmadi</p>
            {search && <button onClick={() => setSearch("")} className="text-xs text-emerald-600 font-bold hover:underline">Qidiruvni tozalash</button>}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((plant: any) => (
              <button
                key={plant.id}
                onClick={() => setSelected(plant)}
                className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-50 transition-all duration-300 text-left"
              >
                <div className="relative h-44 sm:h-52 bg-gray-50 overflow-hidden">
                  <img
                    src={plant.image || "https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=400"}
                    onError={e => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=400"; }}
                    alt={plant.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {/* Bottom gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/90 backdrop-blur text-emerald-700 text-[9px] font-black uppercase tracking-wide shadow-sm">
                    {plant.type}
                  </span>
                  {plant.stock <= 5 && plant.stock > 0 && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-amber-500 text-white text-[9px] font-black uppercase">Kam!</span>
                  )}
                  {plant.stock === 0 && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-red-500 text-white text-[9px] font-black uppercase">Tugagan</span>
                  )}
                  {/* Hover CTA */}
                  <div className="absolute bottom-0 inset-x-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <div className="flex items-center justify-center gap-1.5 py-2 bg-white/95 backdrop-blur rounded-xl text-emerald-700 font-black text-xs shadow-lg">
                      Navbatga tur <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <h3 className="font-black text-gray-900 text-sm sm:text-base leading-tight">{plant.name}</h3>
                  <p className="text-gray-400 text-[10px] mt-0.5">#{plant.uniqueCode} · {plant.stock > 0 ? `${plant.stock} ta` : "Tugagan"}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="text-base sm:text-lg font-black text-emerald-600 leading-none">
                      {plant.price?.toLocaleString()} <span className="text-xs font-bold text-gray-400">so'm</span>
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center group-hover:bg-emerald-600 transition-colors duration-300">
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-600 group-hover:text-white transition-colors" />
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tadbirkor: Yangi Ko'chat qo'shish modali */}
      {addModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !addSaving && setAddModal(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl p-8 space-y-5 max-h-[90vh] overflow-y-auto animate-in zoom-in duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl eco-gradient flex items-center justify-center">
                  <Package className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-black text-gray-900">Yangi Ko'chat</h2>
              </div>
              <button onClick={() => setAddModal(false)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">Ko'chat nomi *</label>
                <input
                  type="text"
                  placeholder="Masalan: Olma"
                  value={addForm.name}
                  onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">Turi *</label>
                <select
                  value={addForm.type}
                  onChange={e => setAddForm(f => ({ ...f, type: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all"
                >
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">ID Kod *</label>
                <input
                  type="text"
                  placeholder="PLT-OLM-001"
                  value={addForm.uniqueCode}
                  onChange={e => setAddForm(f => ({ ...f, uniqueCode: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">Narxi (so'm) *</label>
                <input
                  type="number"
                  placeholder="45000"
                  value={addForm.price}
                  onChange={e => setAddForm(f => ({ ...f, price: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">Shtok (dona)</label>
                <input
                  type="number"
                  placeholder="100"
                  value={addForm.stock}
                  onChange={e => setAddForm(f => ({ ...f, stock: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all"
                />
              </div>
              <div className="col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Rasm</label>
                  <div className="flex gap-1 p-0.5 bg-gray-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => { setImageMode("upload"); setAddForm(f => ({ ...f, image: "" })); }}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black transition-all ${imageMode === "upload" ? "bg-white shadow-sm text-emerald-700" : "text-gray-400"}`}
                    >
                      <ImagePlus className="w-3 h-3" /> Yuklash
                    </button>
                    <button
                      type="button"
                      onClick={() => { setImageMode("url"); setAddForm(f => ({ ...f, image: "" })); }}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black transition-all ${imageMode === "url" ? "bg-white shadow-sm text-emerald-700" : "text-gray-400"}`}
                    >
                      <Link2 className="w-3 h-3" /> URL
                    </button>
                  </div>
                </div>

                {imageMode === "upload" ? (
                  <div
                    onClick={() => imageInputRef.current?.click()}
                    className="relative w-full h-36 rounded-xl border-2 border-dashed border-gray-200 hover:border-emerald-400 transition-colors cursor-pointer overflow-hidden bg-gray-50 flex items-center justify-center group"
                  >
                    {addForm.image ? (
                      <>
                        <img src={addForm.image} alt="preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-white text-xs font-black">Rasmni almashtirish</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-gray-300 group-hover:text-emerald-500 transition-colors">
                        <ImagePlus className="w-8 h-8" />
                        <span className="text-xs font-bold">Rasm tanlash uchun bosing</span>
                        <span className="text-[10px]">JPG, PNG, WEBP • max 5 MB</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <input
                    type="text"
                    placeholder="https://... yoki /plants/olma.png"
                    value={addForm.image}
                    onChange={e => setAddForm(f => ({ ...f, image: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all"
                  />
                )}

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageFile}
                />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">Tavsif</label>
                <textarea
                  rows={2}
                  placeholder="Ko'chat haqida qisqacha ma'lumot..."
                  value={addForm.description}
                  onChange={e => setAddForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all resize-none"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">Parvarishlash</label>
                <textarea
                  rows={2}
                  placeholder="Qanday parvarish qilish kerak..."
                  value={addForm.careGuide}
                  onChange={e => setAddForm(f => ({ ...f, careGuide: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all resize-none"
                />
              </div>
            </div>

            {addError && (
              <p className="text-sm text-red-500 font-medium text-center">{addError}</p>
            )}

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => setAddModal(false)}
                disabled={addSaving}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-500 hover:border-gray-300 transition-all disabled:opacity-50"
              >
                Bekor
              </button>
              <button
                onClick={handleAddPlant}
                disabled={addSaving}
                className="flex-[2] py-3 rounded-xl text-sm font-black text-white eco-gradient hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-emerald-100"
              >
                {addSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Saqlash</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {selected && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => { if (!queueLoading) closeModal(); }}
          />
          <div className="relative w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh] sm:max-h-[85vh] animate-in slide-in-from-bottom-4 sm:zoom-in duration-300">
            <button
              onClick={closeModal}
              className="absolute top-4 right-4 z-20 w-9 h-9 bg-black/10 hover:bg-black/20 rounded-full flex items-center justify-center transition-all"
            >
              <X className="w-4 h-4 text-white" />
            </button>

            {/* Image */}
            <div className="w-full md:w-5/12 h-56 md:h-auto relative flex-shrink-0 bg-gray-100">
              <img
                src={selected.image || "https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=400"}
                alt={selected.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            </div>

            {/* Content */}
            <div className="flex-1 p-7 overflow-y-auto space-y-6">
              <div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-wide">
                  {selected.type} • #{selected.uniqueCode}
                </span>
                <h2 className="text-3xl font-black text-gray-900 mt-2">{selected.name}</h2>
                <div className="text-2xl font-black text-emerald-600 mt-1">
                  {selected.price.toLocaleString()} <span className="text-base font-bold text-gray-400">so'm</span>
                </div>
              </div>

              {selected.description && (
                <p className="text-gray-500 text-sm leading-relaxed">{selected.description}</p>
              )}

              {selected.careGuide && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                  <div className="flex items-center gap-2 text-emerald-700 font-black text-xs uppercase tracking-wide mb-2">
                    <Leaf className="w-3.5 h-3.5" /> Parvarishlash
                  </div>
                  <p className="text-gray-600 text-sm leading-relaxed">{selected.careGuide}</p>
                </div>
              )}

              {success ? (
                <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3 animate-in zoom-in duration-300">
                  <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-lg">
                    <CheckCircle2 className="w-9 h-9 text-white" />
                  </div>
                  <h3 className="text-2xl font-black text-emerald-800">Muvaffaqiyatli!</h3>
                  <p className="text-emerald-700 text-sm font-medium">
                    {selected.name} uchun <strong>{tadbirkor?.name}</strong> ga navbatga turdingiz.
                  </p>
                </div>
              ) : step === "tadbirkor" ? (
                /* Step 1: Tadbirkor tanlash */
                <div className="space-y-3 animate-in slide-in-from-bottom-3 duration-200">
                  <p className="text-xs font-black uppercase tracking-widest text-gray-400">Tadbirkorni tanlang</p>
                  {tadbirkorlar.length === 0 ? (
                    <div className="flex items-center justify-center py-8 text-gray-300 gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" /> Yuklanmoqda...
                    </div>
                  ) : (
                    tadbirkorlar.map((t: any) => (
                      <button
                        key={t.id}
                        onClick={() => selectTadbirkor(t)}
                        className="w-full flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-all text-left"
                      >
                        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                          <User className="w-5 h-5 text-emerald-700" />
                        </div>
                        <div>
                          <div className="font-black text-gray-900 text-sm">{t.name}</div>
                          <div className="text-gray-400 text-xs">{t.phone}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-300 ml-auto" />
                      </button>
                    ))
                  )}
                  <button
                    onClick={() => setStep(null)}
                    className="w-full py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-500 hover:border-gray-300 transition-all"
                  >
                    Bekor
                  </button>
                </div>
              ) : step === "payment" ? (
                /* Step 2: To'lov usulini tanlash */
                <div className="space-y-4 animate-in slide-in-from-bottom-3 duration-200">
                  {/* Selected tadbirkor badge */}
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                    <div className="w-8 h-8 rounded-full bg-emerald-200 flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 text-emerald-700" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs text-emerald-600 font-bold">{tadbirkor?.name}</div>
                    </div>
                    <button onClick={() => setStep("tadbirkor")} className="text-emerald-600 hover:text-emerald-800">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs font-black uppercase tracking-widest text-gray-400">To'lov usulini tanlang</p>

                  <button
                    onClick={() => selectPaymentMethod("face")}
                    className="w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-all text-left group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0 group-hover:bg-orange-200 transition-colors">
                      <Handshake className="w-6 h-6 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-black text-gray-900">Yuzma-yuz to'lov</div>
                      <div className="text-gray-400 text-xs mt-0.5">Navbatda naqd yoki terminal orqali</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-500 transition-colors" />
                  </button>

                  <button
                    onClick={() => selectPaymentMethod("online")}
                    className="w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-all text-left group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-200 transition-colors">
                      <CreditCard className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-black text-gray-900">Online to'lov</div>
                      <div className="text-gray-400 text-xs mt-0.5">Karta orqali hoziroq to'lang</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-500 transition-colors" />
                  </button>

                  <button
                    onClick={() => setStep("tadbirkor")}
                    className="w-full py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-500 hover:border-gray-300 transition-all"
                  >
                    Orqaga
                  </button>
                </div>
              ) : step === "form" ? (
                /* Step 2: Ma'lumot kiritish */
                <div className="space-y-3 animate-in slide-in-from-bottom-3 duration-200">
                  {/* Selected tadbirkor + payment method badge */}
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                    <div className="w-8 h-8 rounded-full bg-emerald-200 flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 text-emerald-700" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs text-emerald-600 font-bold">{tadbirkor.name}</div>
                      <div className="text-[10px] text-emerald-500 font-medium">
                        {paymentMethod === "online" ? "Online to'lov" : "Yuzma-yuz to'lov"}
                      </div>
                    </div>
                    <button
                      onClick={() => setStep("payment")}
                      className="text-emerald-600 hover:text-emerald-800 transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quantity */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-600">Soni:</span>
                    <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
                      <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-7 h-7 rounded-lg bg-white shadow-sm flex items-center justify-center text-gray-600 hover:text-red-500 transition-colors">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xl font-black text-gray-900 w-8 text-center">{quantity}</span>
                      <button onClick={() => setQuantity(q => Math.min(q + 1, selected?.stock || 99))} className="w-7 h-7 rounded-lg bg-white shadow-sm flex items-center justify-center text-gray-600 hover:text-emerald-600 transition-colors">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {[
                    { label: "Mashina raqami", value: carPlate, set: setCarPlate, placeholder: "01 A 123 BC", isPlate: true },
                    { label: "To'liq ism", value: custName, set: setCustName, placeholder: "Ismingiz" },
                    { label: "Telefon", value: custPhone, set: setCustPhone, placeholder: "+998 90 123 45 67" },
                  ].map(f => (
                    <div key={f.label}>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{f.label}</label>
                        {f.label === "Mashina raqami" && (carPlate.trim() !== "" || custName.trim() !== "" || custPhone.trim() !== "") && (
                          <button onClick={clearForm} className="text-[10px] font-black uppercase tracking-widest text-emerald-600 hover:text-emerald-800 transition-colors">
                            Yangi? Tozalash
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder={f.placeholder}
                        value={f.value}
                        onChange={e => f.set(f.isPlate ? e.target.value.toUpperCase() : e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50 transition-all uppercase placeholder:normal-case"
                        style={{ textTransform: f.isPlate ? 'uppercase' : 'none' }}
                      />
                    </div>
                  ))}

                  <div className="flex gap-3 pt-1">
                    <button
                      onClick={() => setStep("payment")}
                      className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-500 hover:border-gray-300 transition-all"
                    >
                      Orqaga
                    </button>
                    <button
                      onClick={handleJoin}
                      disabled={queueLoading}
                      className="flex-[2] py-3 rounded-xl text-sm font-black text-white eco-gradient hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {queueLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : paymentMethod === "online" ? (
                        <><CreditCard className="w-4 h-4" /> To'lovga o'tish</>
                      ) : (
                        "Navbatga qo'shish"
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                /* Default: Navbatga Turish button */
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-600">Soni:</span>
                    <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
                      <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-7 h-7 rounded-lg bg-white shadow-sm flex items-center justify-center text-gray-600 hover:text-red-500 transition-colors">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xl font-black text-gray-900 w-8 text-center">{quantity}</span>
                      <button onClick={() => setQuantity(q => Math.min(q + 1, selected?.stock || 99))} className="w-7 h-7 rounded-lg bg-white shadow-sm flex items-center justify-center text-gray-600 hover:text-emerald-600 transition-colors">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={openTadbirkorStep}
                    className="w-full py-4 rounded-2xl font-black text-white eco-gradient flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-emerald-100"
                  >
                    {user ? <ShoppingCart className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                    {user ? "Navbatga Turish" : "Kirish / Ro'yxatdan O'tish"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
