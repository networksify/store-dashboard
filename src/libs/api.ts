export function getApiError(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const record = payload as { error?: unknown; issues?: unknown };
    const base =
      typeof record.error === "string" && record.error ? record.error : fallback;
    if (Array.isArray(record.issues) && record.issues.length > 0) {
      return `${base} ${String(record.issues[0])}`;
    }
    return base;
  }
  return fallback;
}
