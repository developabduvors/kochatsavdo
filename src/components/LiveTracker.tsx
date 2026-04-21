"use client";

import { useEffect, useState, useRef } from "react";
import { io, Socket } from "socket.io-client";
import socket from "@/lib/socket";
import { Bell, CheckCircle2, Clock, XCircle, Loader2, Leaf } from "lucide-react";

type QueueStatusUpdate = {
  queueId: string;
  status: "WAITING" | "CALLED" | "COMPLETED" | "CANCELLED";
  plantName: string;
  plantImage?: string;
  position: number;
  pin: string;
  timestamp: string;
};

type LiveTrackerProps = {
  userId: string;
  activeQueues: any[];
};

const STEPS = ["WAITING", "CALLED", "COMPLETED"] as const;
type VisibleQueueStatus = (typeof STEPS)[number];

const stepLabel: Record<string, string> = {
  WAITING: "Kutilmoqda",
  CALLED: "Chaqirildi",
  COMPLETED: "Yakunlandi",
};

const stepIcon = (step: string, current: string) => {
  const idx = STEPS.indexOf(step as any);
  const curIdx = STEPS.indexOf(current as any);
  if (idx < curIdx) return <CheckCircle2 className="w-5 h-5 text-green-500" />;
  if (idx === curIdx) return <Loader2 className="w-5 h-5 text-primary animate-spin" />;
  return <Clock className="w-5 h-5 text-secondary/20" />;
};

const getStepIndex = (status: QueueStatusUpdate["status"]) =>
  status === "CANCELLED" ? -1 : STEPS.indexOf(status as VisibleQueueStatus);

export default function LiveTracker({ userId, activeQueues }: LiveTrackerProps) {
  const [updates, setUpdates] = useState<Record<string, QueueStatusUpdate>>({});
  const socketRef = useRef<Socket | null>(null);

  // Seed initial statuses from activeQueues
  useEffect(() => {
    const initial: Record<string, QueueStatusUpdate> = {};
    activeQueues.forEach((q: any) => {
      initial[q.id] = {
        queueId: q.id,
        status: q.status,
        plantName: q.plant?.name ?? "",
        plantImage: q.plant?.image,
        position: q.position,
        pin: String(q.position).padStart(3, "0"),
        timestamp: q.updatedAt ?? q.createdAt,
      };
    });
    setUpdates(initial);
  }, [activeQueues]);

  useEffect(() => {
    if (!userId) return;
    if (!socket.connected) socket.connect();

    socket.emit("join-xaridor", userId);

    const onUpdate = (data: QueueStatusUpdate) => {
      setUpdates((prev) => ({ ...prev, [data.queueId]: data }));
    };
    socket.on("queue-status-update", onUpdate);

    return () => {
      socket.off("queue-status-update", onUpdate);
    };
  }, [userId]);

  const visible = Object.values(updates).filter(
    (u) => u.status !== "CANCELLED"
  );

  if (visible.length === 0) return null;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <span className="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-[11px] font-black uppercase tracking-widest text-secondary/40">
          Jonli kuzatuv
        </span>
      </div>

      {visible.map((u) => (
        <TrackerCard key={u.queueId} update={u} />
      ))}
    </div>
  );
}

function TrackerCard({ update }: { update: QueueStatusUpdate }) {
  const { status, plantName, plantImage, position, pin } = update;
  const isCalled = status === "CALLED";
  const isDone = status === "COMPLETED";

  return (
    <div
      className={`relative rounded-[2.5rem] p-8 border-2 overflow-hidden transition-all duration-700 ${
        isCalled
          ? "border-blue-400 bg-blue-50 shadow-2xl shadow-blue-500/20"
          : isDone
          ? "border-green-400 bg-green-50 shadow-lg shadow-green-500/10"
          : "border-primary/10 glass"
      }`}
    >
      {/* Pulsing ring for CALLED */}
      {isCalled && (
        <span className="absolute inset-0 rounded-[2.5rem] border-2 border-blue-400 animate-ping opacity-30 pointer-events-none" />
      )}

      <div className="flex items-center gap-5 mb-6">
        {plantImage ? (
          <img
            src={plantImage}
            alt={plantName}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-md flex-shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Leaf className="w-8 h-8 text-primary" />
          </div>
        )}
        <div>
          <h4 className="text-xl font-black text-secondary">{plantName}</h4>
          <p className="text-xs font-bold text-secondary/40 uppercase tracking-widest">
            Navbat #{position}
          </p>
        </div>
      </div>

      {/* Step progress */}
      <div className="flex items-center gap-2 mb-6">
        {STEPS.map((step, i) => (
          <div key={step} className="flex items-center gap-2">
            <div className="flex flex-col items-center gap-1">
              {stepIcon(step, status)}
              <span
                className={`text-[9px] font-black uppercase tracking-widest ${
                  step === status ? "text-primary" : "text-secondary/30"
                }`}
              >
                {stepLabel[step]}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`h-0.5 w-8 rounded-full mb-4 transition-colors duration-500 ${
                  getStepIndex(status) > i ? "bg-green-400" : "bg-secondary/10"
                 }`}
               />
            )}
          </div>
        ))}
      </div>

      {/* CALLED — PIN banner */}
      {isCalled && (
        <div className="p-5 bg-blue-600 rounded-2xl text-white text-center shadow-xl shadow-blue-600/30">
          <div className="flex items-center justify-center gap-3 mb-3">
            <Bell className="w-6 h-6 animate-bounce" />
            <span className="font-black text-lg">Sizning Navbatingiz Keldi!</span>
          </div>
          <p className="text-blue-200 text-sm mb-4">
            Iltimos, kassa oldiga keling va quyidagi PIN ni ko'rsating:
          </p>
          <div className="inline-block px-8 py-4 bg-white rounded-2xl shadow-inner">
            <span className="text-4xl font-black text-blue-700 tracking-[0.3em]">{pin}</span>
          </div>
        </div>
      )}

      {/* COMPLETED banner */}
      {isDone && (
        <div className="p-5 bg-green-600 rounded-2xl text-white text-center shadow-xl shadow-green-600/30">
          <CheckCircle2 className="w-8 h-8 mx-auto mb-2" />
          <p className="font-black text-lg">Buyurtmangiz yakunlandi!</p>
          <p className="text-green-200 text-sm mt-1">
            Ekish qo'llanmasi quyida ko'rsatilgan.
          </p>
        </div>
      )}
    </div>
  );
}
