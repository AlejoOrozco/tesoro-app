import type { Metadata } from "next";
import { ReturnPanel } from "../return-panel";

export const metadata: Metadata = {
  title: "Pago cancelado",
};

export default function CheckoutCancelledPage() {
  return (
    <ReturnPanel
      title="Saliste del pago"
      message="Esta página no cambia el pedido. Si la reserva sigue vigente, puedes pagarlo desde el pedido."
    />
  );
}
