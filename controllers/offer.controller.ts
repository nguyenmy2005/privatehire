// CONTROLLER: kiểm tra, dùng và trả lại mã giảm giá
import "./seed";
import { PUBLIC_OFFERS, offers, publicUsed, saveOffers, savePublicUsed } from "@/models/offer.model";

export { PUBLIC_OFFERS, offers, saveOffers };

export const findPublic = (code: string, email: string) => {
  const o = PUBLIC_OFFERS.find((x) => x.code === code.trim().toUpperCase());
  if (!o) return undefined;
  return publicUsed().includes(o.code + "|" + email) ? undefined : o;
};
export const redeemPublic = (code: string, email: string) => savePublicUsed([...publicUsed(), code + "|" + email]);

export const findOffer = (code: string, email: string) =>
  offers().find((o) => o.code === code.trim().toUpperCase() && o.email === email && !o.used);
export const redeemOffer = (code: string) => saveOffers(offers().map((o) => (o.code === code ? { ...o, used: true } : o)));

// Phần trăm giảm của một mã đã gắn vào đơn (mã riêng của khách hoặc mã công khai)
export const offerPercent = (code?: string) =>
  !code ? 0 : offers().find((o) => o.code === code)?.percent ?? PUBLIC_OFFERS.find((o) => o.code === code)?.percent ?? 0;

// Đơn bị huỷ thì khách được dùng lại mã
export function releaseOffer(code: string, email: string) {
  if (PUBLIC_OFFERS.some((o) => o.code === code)) savePublicUsed(publicUsed().filter((x) => x !== code + "|" + email));
  else saveOffers(offers().map((o) => (o.code === code && o.email === email ? { ...o, used: false } : o)));
}
