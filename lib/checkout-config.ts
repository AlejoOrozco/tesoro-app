export interface CheckoutConfig {
  readonly orderId: string;
  readonly currency: "COP";
  readonly amount: string;
  readonly apiKey: string;
  readonly integritySignature: string;
  readonly description: string;
  readonly tax: "vat-19";
  readonly redirectionUrl: string;
  readonly originUrl: string;
  readonly expirationDate: number;
  readonly renderMode: "embedded";
  readonly customerData?: string;
}

const ORDER_ID_PATTERN = /^[A-Za-z0-9_-]{1,60}$/;
const AMOUNT_PATTERN = /^[0-9]+$/;
const SIGNATURE_PATTERN = /^[a-f0-9]{64}$/i;
const MIN_AMOUNT_COP = 1000;
const MAX_DESCRIPTION_LENGTH = 100;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function text(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  if (typeof value !== "string" || value.length === 0) return null;
  return value;
}

function httpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return value;
  } catch {
    return null;
  }
}

function amount(value: string): string | null {
  if (!AMOUNT_PATTERN.test(value)) return null;
  const pesos = Number(value);
  if (!Number.isSafeInteger(pesos) || pesos < MIN_AMOUNT_COP) return null;
  return value;
}

function optionalCustomerData(record: Record<string, unknown>): string | null | undefined {
  if (!Object.hasOwn(record, "customerData")) return undefined;
  const value = record.customerData;
  if (typeof value !== "string" || value.length === 0) return null;
  return value;
}

export function readCheckout(value: unknown): CheckoutConfig | null {
  if (!isRecord(value)) return null;
  const orderId = text(value, "orderId");
  const currency = text(value, "currency");
  const rawAmount = text(value, "amount");
  const apiKey = text(value, "apiKey");
  const integritySignature = text(value, "integritySignature");
  const description = text(value, "description");
  const tax = text(value, "tax");
  const redirectionUrl = text(value, "redirectionUrl");
  const originUrl = text(value, "originUrl");
  const renderMode = text(value, "renderMode");
  const expirationDate = value.expirationDate;
  const customerData = optionalCustomerData(value);
  if (!orderId || !ORDER_ID_PATTERN.test(orderId)) return null;
  if (currency !== "COP" || tax !== "vat-19" || renderMode !== "embedded") return null;
  if (!rawAmount || !apiKey || !integritySignature || !description) return null;
  if (!SIGNATURE_PATTERN.test(integritySignature)) return null;
  if (description.length > MAX_DESCRIPTION_LENGTH) return null;
  if (!redirectionUrl || !originUrl || customerData === null) return null;
  if (typeof expirationDate !== "number" || !Number.isFinite(expirationDate)) return null;
  const parsedAmount = amount(rawAmount);
  const resultUrl = httpUrl(redirectionUrl);
  const cancelUrl = httpUrl(originUrl);
  if (!parsedAmount || !resultUrl || !cancelUrl) return null;
  return checkout({
    orderId,
    amount: parsedAmount,
    apiKey,
    integritySignature,
    description,
    redirectionUrl: resultUrl,
    originUrl: cancelUrl,
    expirationDate,
    customerData,
  });
}

function checkout(input: {
  readonly orderId: string;
  readonly amount: string;
  readonly apiKey: string;
  readonly integritySignature: string;
  readonly description: string;
  readonly redirectionUrl: string;
  readonly originUrl: string;
  readonly expirationDate: number;
  readonly customerData: string | undefined;
}): CheckoutConfig {
  const config: CheckoutConfig = {
    orderId: input.orderId,
    currency: "COP",
    amount: input.amount,
    apiKey: input.apiKey,
    integritySignature: input.integritySignature,
    description: input.description,
    tax: "vat-19",
    redirectionUrl: input.redirectionUrl,
    originUrl: input.originUrl,
    expirationDate: input.expirationDate,
    renderMode: "embedded",
  };
  if (input.customerData === undefined) return config;
  return { ...config, customerData: input.customerData };
}
