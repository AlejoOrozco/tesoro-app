const PENDING_PROGRESS = "Pendiente";

export function shouldRefreshPayment(progress: string, holdExpiresAt: string, now: Date): boolean {
  if (progress !== PENDING_PROGRESS) return false;
  const expiresAt = new Date(holdExpiresAt).getTime();
  return Number.isFinite(expiresAt) && expiresAt > now.getTime();
}
