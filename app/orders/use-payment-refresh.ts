"use client";

import { getOrder } from "@/lib/order-api";
import type { Order } from "@/lib/order";
import { shouldRefreshPayment } from "@/lib/payment-refresh";
import { loginPath } from "@/lib/return-path";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const PAYMENT_REFRESH_MS = 5000;

export function usePaymentRefresh(
  apiOriginUrl: string,
  orderId: string,
  order: Order | null,
  enabled: boolean,
  returnPath: string,
  setOrder: (order: Order) => void,
): void {
  const router = useRouter();
  const progress = order?.paymentProgress;
  const holdExpiresAt = order?.holdExpiresAt;

  useEffect(() => {
    if (!enabled || progress === undefined || holdExpiresAt === undefined) return;
    if (!shouldRefreshPayment(progress, holdExpiresAt, new Date())) return;
    return watchPayment(apiOriginUrl, orderId, progress, holdExpiresAt, returnPath, setOrder, router.replace);
  }, [apiOriginUrl, enabled, holdExpiresAt, orderId, progress, returnPath, router.replace, setOrder]);
}

function watchPayment(
  apiOriginUrl: string,
  orderId: string,
  progress: string,
  holdExpiresAt: string,
  returnPath: string,
  setOrder: (order: Order) => void,
  replace: (href: string) => void,
): () => void {
  let isCurrent = true;
  let timer = 0;

  const pull = () => {
    if (!isCurrent || document.hidden) return;
    if (!shouldRefreshPayment(progress, holdExpiresAt, new Date())) {
      window.clearInterval(timer);
      timer = 0;
      return;
    }
    void readAgain(apiOriginUrl, orderId, setOrder, () => replace(loginPath(returnPath)), () => isCurrent);
  };

  const start = () => {
    if (timer !== 0 || document.hidden) return;
    timer = window.setInterval(pull, PAYMENT_REFRESH_MS);
  };

  const onVisibility = () => {
    if (document.hidden) {
      window.clearInterval(timer);
      timer = 0;
      return;
    }
    pull();
    start();
  };

  start();
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    isCurrent = false;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

function readAgain(
  apiOriginUrl: string,
  orderId: string,
  setOrder: (order: Order) => void,
  onUnauthorized: () => void,
  isCurrent: () => boolean,
): Promise<void> {
  return getOrder(apiOriginUrl, orderId).then((result) => {
    if (!isCurrent()) return;
    if (result.ok) {
      setOrder(result.order);
      return;
    }
    if (result.code === "unauthorized") onUnauthorized();
  });
}
