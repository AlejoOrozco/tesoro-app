import type { CheckoutConfig } from "@/lib/checkout-config";

const BOLD_SCRIPT_URL = "https://checkout.bold.co/library/boldPaymentButton.js";

interface BoldCheckoutInstance {
  open(): void;
}

type BoldCheckoutConstructor = new (config: CheckoutConfig) => BoldCheckoutInstance;

let loading: Promise<void> | undefined;

function globalBold(): unknown {
  if (typeof window === "undefined") return undefined;
  const browser: object = window;
  if (!("BoldCheckout" in browser)) return undefined;
  return browser.BoldCheckout;
}

function isBoldConstructor(value: unknown): value is BoldCheckoutConstructor {
  return typeof value === "function";
}

function appendScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = BOLD_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (isBoldConstructor(globalBold())) {
        resolve();
        return;
      }
      script.remove();
      reject(new Error("Bold checkout did not load"));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Bold checkout did not load"));
    };
    document.head.appendChild(script);
  });
}

export function loadBoldCheckout(): Promise<void> {
  if (isBoldConstructor(globalBold())) return Promise.resolve();
  if (loading !== undefined) return loading;
  loading = appendScript().catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

export async function openBoldCheckout(config: CheckoutConfig): Promise<void> {
  await loadBoldCheckout();
  const constructor = globalBold();
  if (!isBoldConstructor(constructor)) {
    throw new Error("Bold checkout did not load");
  }
  new constructor(config).open();
}
