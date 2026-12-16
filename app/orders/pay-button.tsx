"use client";

import { openBoldCheckout } from "@/lib/bold-checkout";
import { canPay } from "@/lib/can-pay";
import type { CheckoutConfig } from "@/lib/checkout-config";
import type { Order } from "@/lib/order";
import { createPaymentKey, startPayment } from "@/lib/payment-api";
import { loginPath } from "@/lib/return-path";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import styles from "./order.module.css";

interface PayButtonProps {
  readonly apiOriginUrl: string;
  readonly order: Order;
  readonly returnPath: string;
}

export function PayButton({ apiOriginUrl, order, returnPath }: PayButtonProps) {
  const router = useRouter();
  const keyRef = useRef<string | null>(null);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (!canPay(order, new Date())) return null;

  async function pay(): Promise<void> {
    if (pending) return;
    const key = keyRef.current ?? createPaymentKey();
    keyRef.current = key;
    setPending(true);
    setProblem(null);
    const result = await startPayment(apiOriginUrl, { orderId: order.id, idempotencyKey: key });
    if (result.ok) {
      keyRef.current = null;
      await openCheckout(result.checkout);
      return;
    }
    setPending(false);
    if (result.code !== "network") keyRef.current = null;
    if (result.code === "unauthorized") {
      router.replace(loginPath(returnPath));
      return;
    }
    setProblem(result.message);
  }

  async function openCheckout(checkout: CheckoutConfig): Promise<void> {
    try {
      await openBoldCheckout(checkout);
    } catch {
      setProblem("No se pudo abrir el pago. Inténtalo de nuevo.");
    }
    setPending(false);
  }

  return (
    <>
      {problem ? <p className={styles.alert} role="alert">{problem}</p> : null}
      <button className={styles.submit} type="button" disabled={pending} onClick={() => void pay()}>
        Pagar
      </button>
    </>
  );
}
