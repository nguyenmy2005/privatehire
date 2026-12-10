"use client";
import { useState } from "react";
import PlacePicker from "@/components/PlacePicker";
import { amendBooking } from "@/controllers/booking.controller";
import { groupsFor, labelsFor } from "@/controllers/route.controller";
import { gbp } from "@/lib/format";
import { toast } from "@/lib/ui";
import type { Booking } from "@/models/booking.model";

// Form đổi lộ trình / giờ đón, dùng chung cho khách (My bookings) và Call Centre
export default function AmendForm({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const [f, setF] = useState({ pickup: booking.pickup, destination: booking.destination, date: booking.date, time: booking.time });
  const [msg, setMsg] = useState("");

  const save = () => {
    try {
      const { booking: b, diff } = amendBooking(booking.id, f);
      const money = diff > 0 ? ` ${gbp(diff)} extra charged.` : diff < 0 ? ` ${gbp(-diff)} refunded.` : "";
      toast(`Booking updated. New total ${gbp(b.price)}.${money} A confirmation email was sent.`);
      onClose();
    } catch (err) {
      setMsg((err as Error).message);
    }
  };

  return (
    <div className="space-y-2 rounded-2xl bg-[#f0f3fa] p-4">
      <PlacePicker className="input" placeholder={labelsFor(booking.service).fromHint} value={f.pickup} onChange={(v) => setF({ ...f, pickup: v })} groups={groupsFor(booking.service, "pickup")} />
      <PlacePicker className="input" placeholder={labelsFor(booking.service).toHint} value={f.destination} onChange={(v) => setF({ ...f, destination: v })} groups={groupsFor(booking.service, "destination")} />
      <div className="grid grid-cols-2 gap-2">
        <input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        <input type="time" className="input" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
      </div>
      <p className="text-xs text-slate-500">The new pick-up time must be at least 24 hours away. Any price difference is charged or refunded to the card.</p>
      {msg && <p className="text-sm text-red-600">{msg}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary btn-sm" onClick={save}>Save changes</button>
        <button className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
