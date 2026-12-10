// CONTROLLER: đặt xe, đổi/huỷ chuyến, hoàn tiền, xe còn trống, đội xe
import "./seed";
import { DURATION, SERVICES } from "@/models/service.model";
import { HOUR, bookings, endMs, saveBooking, startMs, type Booking } from "@/models/booking.model";
import { drivers, saveVehicles, vehicles, type Vehicle } from "@/models/vehicle.model";
import { fmtDate, gbp, money, uid } from "@/lib/format";
import { send } from "./message.controller";
import { offerPercent, releaseOffer } from "./offer.controller";
import { quote, rateForSeats } from "./pricing.controller";
import { checkRoute, tripFare } from "./route.controller";

export { SERVICES, DURATION, bookings, saveBooking };
export { vehicles, drivers, driverOf, saveVehicles, saveDrivers } from "@/models/vehicle.model";
export { loadSearch, saveSearch } from "@/models/search.model";

export const CHANGE_WINDOW_HOURS = 24;
export const CHILD_SEAT = 5;

type When = { date: string; time: string };
export const isFuture = (date: string, time: string) => startMs(date, time) > Date.now();
// Chỉ được đổi/huỷ khi chuyến còn ít nhất 24 giờ nữa mới bắt đầu
export const canChange = (b: When) => startMs(b.date, b.time) - Date.now() >= CHANGE_WINDOW_HOURS * HOUR;
export const hasStarted = (b: When) => startMs(b.date, b.time) <= Date.now();

export function available(minSeats: number, date: string, time: string, service: string, ignoreId = "") {
  const s = startMs(date, time);
  const e = s + (DURATION[service] ?? 1) * HOUR;
  const busy = bookings()
    .filter((b) => b.status === "confirmed" && b.id !== ignoreId && startMs(b.date, b.time) < e && s < endMs(b))
    .map((b) => b.vehicleId);
  return vehicles().filter((v) => v.seats >= minSeats && !busy.includes(v.id));
}

// Giá cuối của một chuyến: giá tuyến + phụ phí xe, giảm 15% nếu đặt online, giảm theo mã, cộng ghế trẻ em
export function priceFor(service: string, car: Vehicle, source: Booking["source"], pct: number, fare: number | undefined, childSeat: boolean) {
  return money(quote(service, car, source, pct, fare).price + (childSeat ? CHILD_SEAT : 0));
}

const findBooking = (id: string) => {
  const b = bookings().find((x) => x.id === id);
  if (!b) throw new Error("Booking not found.");
  return b;
};

const lateMsg = `Changes and cancellations close ${CHANGE_WINDOW_HOURS} hours before pick-up.`;

export type Change = { pickup: string; destination: string; date: string; time: string };

// Đổi lộ trình / giờ đón. Trả về đơn mới và số tiền chênh lệch (dương = thu thêm, âm = hoàn lại).
export function amendBooking(id: string, ch: Change): { booking: Booking; diff: number } {
  const old = findBooking(id);
  if (old.status !== "confirmed") throw new Error("Only upcoming bookings can be changed.");
  if (!canChange(old)) throw new Error(lateMsg);
  const pickup = ch.pickup.trim();
  const destination = ch.destination.trim();
  if (!pickup || !destination) throw new Error("Pick-up and destination are required.");
  if (!ch.date || !ch.time) throw new Error("Please choose a date and time.");
  if (!canChange(ch)) throw new Error(`The new pick-up time must be at least ${CHANGE_WINDOW_HOURS} hours from now.`);
  const moved = pickup !== old.pickup || destination !== old.destination;
  if (moved) {
    const bad = checkRoute(old.service, pickup, destination);
    if (bad) throw new Error(bad);
  }
  if (!available(old.passengers, ch.date, ch.time, old.service, old.id).some((v) => v.id === old.vehicleId)) {
    throw new Error("Your vehicle is not free at that time. Cancel and rebook to choose another vehicle.");
  }
  const car = vehicles().find((v) => v.id === old.vehicleId);
  const price = moved && car
    ? priceFor(old.service, car, old.source, offerPercent(old.offerCode), tripFare(old.service, pickup, destination), !!old.extras?.childSeat)
    : old.price;
  const booking: Booking = { ...old, pickup, destination, date: ch.date, time: ch.time, price };
  const diff = money(price - old.price);
  saveBooking(booking);
  const note = diff > 0 ? `\nA further ${gbp(diff)} has been charged to your card.` : diff < 0 ? `\n${gbp(-diff)} has been refunded to your card.` : "";
  send(old.email, "email", `Booking ${id} updated`,
    `Your booking now runs from ${pickup} to ${destination} on ${fmtDate(ch.date)} at ${ch.time}.\nNew total: ${gbp(price)}.${note}`);
  return { booking, diff };
}

// Huỷ miễn phí khi còn >= 24 giờ: hoàn toàn bộ tiền và trả lại mã giảm giá đã dùng
export function cancelBooking(id: string): Booking {
  const b = findBooking(id);
  if (b.status !== "confirmed") throw new Error("Only upcoming bookings can be cancelled.");
  if (!canChange(b)) throw new Error(lateMsg);
  const done: Booking = { ...b, status: "cancelled", refund: b.price };
  saveBooking(done);
  if (b.offerCode) releaseOffer(b.offerCode, b.email);
  send(b.email, "email", `Booking ${id} cancelled`,
    `Your booking from ${b.pickup} to ${b.destination} on ${fmtDate(b.date)} at ${b.time} has been cancelled.\n${gbp(b.price)} has been refunded to your card.${b.offerCode ? `\nYour offer code ${b.offerCode} can be used again.` : ""}`);
  return done;
}

// Tài xế/nhân viên xác nhận chuyến đã chạy xong (chỉ khi chuyến đã bắt đầu)
export function completeBooking(id: string): Booking {
  const b = findBooking(id);
  if (b.status !== "confirmed") throw new Error("Only upcoming bookings can be completed.");
  if (!hasStarted(b)) throw new Error("A journey can only be completed after its pick-up time.");
  const done: Booking = { ...b, status: "completed" };
  saveBooking(done);
  send(b.email, "email", `How was your journey? ${id}`, "Your journey is complete. You can rate the trip, the car and the driver in My bookings.");
  return done;
}

export const vehicleTypes = () => Array.from(new Set(vehicles().map((v) => v.type).filter((t): t is string => !!t))).sort();

export type VehicleInput = { plate: string; name: string; colour: string; seats: number; type: string; driverId?: string };

// Thêm hoặc cập nhật xe theo biển số. Một tài xế chỉ lái một xe để không bị xếp hai chuyến cùng lúc.
export function saveVehicle(v: VehicleInput): "added" | "updated" {
  const plate = v.plate.trim().toUpperCase();
  if (!plate || !v.name.trim() || !v.colour.trim() || !v.type.trim()) throw new Error("Plate, make and model, colour and type are required.");
  const all = vehicles();
  const i = all.findIndex((x) => x.plate.toUpperCase() === plate);
  const old = i >= 0 ? all[i] : undefined;
  if (v.driverId) {
    const other = all.find((x) => x.driverId === v.driverId && x.plate.toUpperCase() !== plate);
    if (other) {
      const name = drivers().find((d) => d.id === v.driverId)?.name ?? "This driver";
      throw new Error(`${name} already drives the ${other.name} (${other.plate}). Unassign them there first.`);
    }
  }
  if (old && v.seats < old.seats) {
    const tooBig = bookings().find((b) => b.vehicleId === old.id && b.status === "confirmed" && b.passengers > v.seats);
    if (tooBig) throw new Error(`Booking ${tooBig.id} needs ${tooBig.passengers} seats in this minicab.`);
  }
  const nv: Vehicle = {
    id: old?.id ?? "v" + uid(), plate, name: v.name.trim(), colour: v.colour.trim(), seats: v.seats, type: v.type.trim(),
    rate: old && old.seats === v.seats ? old.rate : rateForSeats(v.seats), driverId: v.driverId || undefined,
  };
  if (old) all[i] = nv;
  else all.push(nv);
  saveVehicles(all);
  return old ? "updated" : "added";
}
