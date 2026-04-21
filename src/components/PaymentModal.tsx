"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import {
  X, CreditCard, Lock, CheckCircle2, Loader2,
  Leaf, Receipt, AlertCircle, ShieldCheck
} from "lucide-react";

interface PaymentInfo {
  queueId: string;
  plantName: string;
  plantImage: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

interface Receipt {
  orderId: string;
  plantName: string;
  quantity: number;
  amount: number;
  cardType: string;
  cardLast4: string;
  paidAt: string;
}

interface Props {
  queueId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const formatCardNumber = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
};

const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return digits.slice(0, 2) + '/' + digits.slice(2);
  return digits;
};

const detectCardType = (num: string): { label: string; color: string } => {
  const n = num.replace(/\s/g, '');
  if (n.startsWith('8600')) return { label: 'Uzcard', color: 'text-blue-600' };
  if (n.startsWith('9860')) return { label: 'Humo', color: 'text-purple-600' };
  if (n.startsWith('4')) return { label: 'Visa', color: 'text-blue-800' };
  if (/^5[1-5]/.test(n)) return { label: 'Mastercard', color: 'text-red-600' };
  return { label: '', color: '' };
};

export default function PaymentModal({ queueId, onClose, onSuccess }: Props) {
  const [info, setInfo] = useState<PaymentInfo | null>(null);
  const [infoLoading, setInfoLoading] = useState(true);
  const [infoError, setInfoError] = useState("");

  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [showCvv, setShowCvv] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [payError, setPayError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    api.get(`/payment/info/${queueId}`)
      .then(r => setInfo(r.data))
      .catch(e => setInfoError(e.response?.data?.message || "Ma'lumot yuklanmadi"))
      .finally(() => setInfoLoading(false));
  }, [queueId]);

  const cardType = detectCardType(cardNumber);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError("");
    setProcessing(true);
    try {
      const { data } = await api.post('/payment/process', {
        queueId,
        cardNumber: cardNumber.replace(/\s/g, ''),
        expiry,
        cvv,
        cardHolder
      });
      setReceipt(data.receipt);
    } catch (err: any) {
      setPayError(err.response?.data?.message || "To'lovda xatolik yuz berdi. Qaytadan urinib ko'ring.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDone = () => {
    onSuccess();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={receipt ? undefined : onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="eco-gradient px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-white font-black text-lg leading-none">Online To'lov</div>
              <div className="text-white/70 text-xs font-medium">Xavfsiz va tez</div>
            </div>
          </div>
          {!processing && !receipt && (
            <button onClick={onClose} className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center hover:bg-white/20 transition-colors">
              <X className="w-5 h-5 text-white" />
            </button>
          )}
        </div>

        <div className="p-6">
          {/* Loading info */}
          {infoLoading && (
            <div className="flex flex-col items-center py-12 gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-secondary/50 font-medium text-sm">Ma'lumot yuklanmoqda...</p>
            </div>
          )}

          {/* Info error */}
          {infoError && (
            <div className="flex flex-col items-center py-10 gap-4 text-center">
              <AlertCircle className="w-10 h-10 text-red-500" />
              <p className="text-red-600 font-semibold">{infoError}</p>
              <button onClick={onClose} className="px-6 py-2 bg-secondary/10 rounded-xl font-bold text-secondary text-sm">Yopish</button>
            </div>
          )}

          {/* Receipt (success screen) */}
          {receipt && (
            <div className="space-y-5">
              <div className="flex flex-col items-center pt-2 pb-4 gap-3">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center animate-in zoom-in duration-300">
                  <CheckCircle2 className="w-9 h-9 text-green-600" />
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-black text-secondary">To'lov Muvaffaqiyatli!</h3>
                  <p className="text-secondary/50 text-sm font-medium">Chek saqlab qoling</p>
                </div>
              </div>

              <div className="bg-secondary/5 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <Receipt className="w-4 h-4 text-primary" />
                  <span className="text-xs font-black text-primary uppercase tracking-widest">Chek</span>
                </div>
                {[
                  { label: "Ko'chat", value: receipt.plantName },
                  { label: "Miqdor", value: `${receipt.quantity} ta` },
                  { label: "To'lov usuli", value: `${receipt.cardType} •••• ${receipt.cardLast4}` },
                  { label: "Sana", value: new Date(receipt.paidAt).toLocaleString('uz-UZ') },
                  { label: "Buyurtma ID", value: `#${receipt.orderId.slice(-8).toUpperCase()}` },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center text-sm">
                    <span className="text-secondary/50 font-medium">{label}</span>
                    <span className="text-secondary font-bold">{value}</span>
                  </div>
                ))}
                <div className="border-t border-secondary/10 pt-3 flex justify-between items-center">
                  <span className="font-black text-secondary">Jami to'landi</span>
                  <span className="font-black text-primary text-lg">{receipt.amount.toLocaleString()} so'm</span>
                </div>
              </div>

              <button
                onClick={handleDone}
                className="w-full py-4 eco-gradient text-white font-black rounded-2xl shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                <Leaf className="w-5 h-5" /> Tayyor
              </button>
            </div>
          )}

          {/* Payment form */}
          {info && !receipt && (
            <form onSubmit={handlePay} className="space-y-4">
              {/* Order summary */}
              <div className="flex items-center gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/10">
                <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={info.plantImage} alt={info.plantName} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <div className="font-black text-secondary">{info.plantName}</div>
                  <div className="text-xs text-secondary/50 font-medium">{info.quantity} ta × {info.unitPrice.toLocaleString()} so'm</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-secondary/40 font-medium">Jami</div>
                  <div className="font-black text-primary text-lg">{info.amount.toLocaleString()}</div>
                  <div className="text-[10px] text-secondary/40">so'm</div>
                </div>
              </div>

              {payError && (
                <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-xl">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-red-600 text-sm font-medium">{payError}</p>
                </div>
              )}

              {/* Card number */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-secondary/60 uppercase tracking-wider ml-1">Karta raqami</label>
                <div className="relative">
                  <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary/30" />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="0000 0000 0000 0000"
                    className="w-full pl-12 pr-24 py-3.5 border border-border rounded-xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-secondary font-mono text-base placeholder:text-secondary/25 bg-white"
                    value={cardNumber}
                    onChange={e => setCardNumber(formatCardNumber(e.target.value))}
                    required
                    maxLength={19}
                  />
                  {cardType.label && (
                    <span className={`absolute right-4 top-1/2 -translate-y-1/2 text-sm font-black ${cardType.color}`}>
                      {cardType.label}
                    </span>
                  )}
                </div>
              </div>

              {/* Card holder */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-secondary/60 uppercase tracking-wider ml-1">Karta egasi</label>
                <input
                  type="text"
                  placeholder="AZIZ KARIMOV"
                  className="w-full px-4 py-3.5 border border-border rounded-xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-secondary font-mono uppercase placeholder:text-secondary/25 placeholder:normal-case bg-white"
                  value={cardHolder}
                  onChange={e => setCardHolder(e.target.value.toUpperCase())}
                />
              </div>

              {/* Expiry + CVV */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-secondary/60 uppercase tracking-wider ml-1">Muddat</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="OO/YY"
                    className="w-full px-4 py-3.5 border border-border rounded-xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-secondary font-mono text-center placeholder:text-secondary/25 bg-white"
                    value={expiry}
                    onChange={e => setExpiry(formatExpiry(e.target.value))}
                    required
                    maxLength={5}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-secondary/60 uppercase tracking-wider ml-1">CVV</label>
                  <div className="relative">
                    <input
                      type={showCvv ? "text" : "password"}
                      inputMode="numeric"
                      placeholder="•••"
                      className="w-full px-4 pr-10 py-3.5 border border-border rounded-xl focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-secondary font-mono text-center placeholder:text-secondary/25 bg-white"
                      value={cvv}
                      onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      required
                      maxLength={4}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCvv(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary/30 hover:text-secondary/60"
                    >
                      <Lock className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Security note */}
              <div className="flex items-center gap-2 text-xs text-secondary/40 font-medium px-1">
                <ShieldCheck className="w-4 h-4 text-green-500 flex-shrink-0" />
                Ma'lumotlaringiz 256-bit SSL orqali himoyalangan
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-4 eco-gradient text-white font-black rounded-2xl shadow-lg shadow-primary/20 hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    To'lov amalga oshirilmoqda...
                  </>
                ) : (
                  <>
                    <Lock className="w-5 h-5" />
                    {info.amount.toLocaleString()} so'm To'lash
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
