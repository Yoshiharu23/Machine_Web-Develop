export type ContactHealth = Record<"pending" | "retrying" | "exhausted" | "stalled" | "expired_leases" | "accepted", number>;
export function contactHealth(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid health result");
  const input = value as Record<string, unknown>, counts = {} as ContactHealth;
  for (const key of ["pending", "retrying", "exhausted", "stalled", "expired_leases", "accepted"] as const) {
    const count = input[key];
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) throw new Error("Invalid health result");
    counts[key] = count;
  }
  return { counts, attention: counts.exhausted > 0 || counts.stalled > 0 || counts.expired_leases > 0 };
}
