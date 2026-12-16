import { getMe } from "@/lib/auth-api";
import { readCheckout, type CheckoutConfig } from "@/lib/checkout-config";
import { getCsrfToken, setCsrfToken } from "@/lib/csrf-token";

export type PaymentFailureCode =
  | "network"
  | "unauthorized"
  | "forbidden"
  | "missing"
  | "unpayable"
  | "expired"
  | "unavailable"
  | "stock"
  | "amount"
  | "idempotency"
  | "busy"
  | "csrf"
  | "other";

export type PaymentResult =
  | { readonly ok: true; readonly checkout: CheckoutConfig }
  | { readonly ok: false; readonly status: number; readonly code: PaymentFailureCode; readonly message: string };

export interface StartPaymentInput {
  readonly orderId: string;
  readonly idempotencyKey: string;
}

const SERVER_UNREACHABLE_MESSAGE = "No se pudo conectar con el servidor.";
const REQUEST_FAILED_MESSAGE = "No se pudo iniciar el pago.";
const UNAUTHORIZED_MESSAGE = "Inicia sesión para continuar.";
const FORBIDDEN_MESSAGE = "No tienes acceso a este pago.";
const MISSING_MESSAGE = "No encontramos este pedido.";

const VISITOR_MESSAGES: Record<string, { readonly code: PaymentFailureCode; readonly message: string }> = {
  "This order cannot be paid": { code: "unpayable", message: "Este pedido no se puede pagar." },
  "The reservation expired": { code: "expired", message: "La reserva ya venció." },
  "This product is not available": { code: "unavailable", message: "Este producto está oculto." },
  "Not enough stock": { code: "stock", message: "No hay suficientes unidades libres." },
  "The amount is below the minimum": { code: "amount", message: "El monto es menor al mínimo." },
  "Idempotency key already used": { code: "idempotency", message: REQUEST_FAILED_MESSAGE },
  "Idempotency key is required": { code: "idempotency", message: REQUEST_FAILED_MESSAGE },
  "Idempotency key is invalid": { code: "idempotency", message: REQUEST_FAILED_MESSAGE },
  "Order not found": { code: "missing", message: MISSING_MESSAGE },
  "Payment service is unavailable": { code: "busy", message: "El pago no está disponible en este momento." },
  Forbidden: { code: "forbidden", message: FORBIDDEN_MESSAGE },
};

interface PaymentHttp {
  readonly status: number;
  readonly body: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function createPaymentKey(): string {
  return crypto.randomUUID();
}

function readRawMessage(value: unknown): string | null {
  if (!isRecord(value) || typeof value.message !== "string" || value.message.length === 0) return null;
  return value.message;
}

function failure(status: number, raw: string | null): Extract<PaymentResult, { ok: false }> {
  if (status === 0) return { ok: false, status, code: "network", message: SERVER_UNREACHABLE_MESSAGE };
  if (status === 401) return { ok: false, status, code: "unauthorized", message: UNAUTHORIZED_MESSAGE };
  if (status === 404) return { ok: false, status, code: "missing", message: MISSING_MESSAGE };
  if (status === 429) return { ok: false, status, code: "busy", message: "Demasiados intentos. Espera un momento." };
  const known = raw ? VISITOR_MESSAGES[raw] : undefined;
  if (known) return { ok: false, status, code: known.code, message: known.message };
  if (status === 403) return { ok: false, status, code: "forbidden", message: FORBIDDEN_MESSAGE };
  if (status === 503) return { ok: false, status, code: "busy", message: "El pago no está disponible en este momento." };
  return { ok: false, status, code: "other", message: REQUEST_FAILED_MESSAGE };
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text.length === 0) return null;
  try {
    const value: unknown = JSON.parse(text);
    return value;
  } catch {
    return null;
  }
}

async function send(apiOriginUrl: string, orderId: string, idempotencyKey: string, csrfToken: string): Promise<PaymentHttp> {
  try {
    const response = await fetch(`${apiOriginUrl}/orders/${encodeURIComponent(orderId)}/payment`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": csrfToken,
        "Idempotency-Key": idempotencyKey,
      },
    });
    return { status: response.status, body: await readBody(response) };
  } catch {
    return { status: 0, body: null };
  }
}

function checkoutFrom(result: PaymentHttp): PaymentResult {
  const raw = readRawMessage(result.body);
  const checkout = readCheckout(result.body);
  if ((result.status === 200 || result.status === 201) && checkout) return { ok: true, checkout };
  if (raw === "Invalid CSRF token") return { ok: false, status: result.status, code: "csrf", message: REQUEST_FAILED_MESSAGE };
  return failure(result.status, raw);
}

async function postPayment(apiOriginUrl: string, input: StartPaymentInput, csrfToken: string): Promise<PaymentResult> {
  return checkoutFrom(await send(apiOriginUrl, input.orderId, input.idempotencyKey, csrfToken));
}

async function refreshAndStart(apiOriginUrl: string, input: StartPaymentInput): Promise<PaymentResult> {
  const session = await getMe(apiOriginUrl);
  if (!session.ok) return failure(session.status, null);
  setCsrfToken(session.session.csrfToken);
  const second = await postPayment(apiOriginUrl, input, session.session.csrfToken);
  if (!second.ok && second.code === "csrf") return failure(second.status, null);
  return second;
}

export async function startPayment(apiOriginUrl: string, input: StartPaymentInput): Promise<PaymentResult> {
  const csrfToken = getCsrfToken();
  if (!csrfToken) return refreshAndStart(apiOriginUrl, input);
  const first = await postPayment(apiOriginUrl, input, csrfToken);
  if (first.ok || first.code !== "csrf") return first;
  return refreshAndStart(apiOriginUrl, input);
}
