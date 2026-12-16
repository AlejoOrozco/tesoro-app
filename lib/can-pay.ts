import type { Order } from "@/lib/order";

const PAYABLE_PROGRESS = new Set(["Sin pagar", "Pendiente", "Rechazada", "Fallida", "Anulada"]);

export function canPay(order: Order, now: Date): boolean {
  if (order.paymentStatus !== "Sin pagar") return false;
  if (!PAYABLE_PROGRESS.has(order.paymentProgress)) return false;
  const expiresAt = new Date(order.holdExpiresAt).getTime();
  return Number.isFinite(expiresAt) && expiresAt > now.getTime();
}
