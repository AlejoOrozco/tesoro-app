import type { Metadata } from "next";
import { ReturnPanel } from "../return-panel";

export const metadata: Metadata = {
  title: "Resultado del pago",
};

export default function CheckoutResultPage() {
  return (
    <ReturnPanel
      title="Volviste del pago"
      message="Esta página no confirma el pago. El estado aparece en el pedido cuando Tesoro lo recibe."
    />
  );
}
