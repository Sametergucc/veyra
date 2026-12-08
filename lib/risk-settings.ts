export const defaults = {
  amount: 100,
  disadvantage: 5,
  slippage: 1,
  age: 15,
  preferred: "both" as "both" | "prediction" | "perpetual",
};
export type Limits = typeof defaults;
export function quoteAgeExceeded(observedAt: number, now: number, age: number) {
  return (
    !Number.isFinite(observedAt) ||
    observedAt > now ||
    now - observedAt > age * 1000
  );
}
export function positiveBudgetExceeded(input: number, limit: number) {
  return input > Math.floor(limit * 1_000_000);
}
export function acceptableSlippage(bps: number, limit: number) {
  return Number.isFinite(bps) && bps >= 0 && bps <= limit * 100;
}
export function limits(value?: Partial<Limits>): Limits {
  const result = { ...defaults };
  for (const key of ["amount", "disadvantage", "slippage", "age"] as const) {
    const n = value?.[key];
    if (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 9999999)
      result[key] = n;
  }
  if (value?.preferred === "prediction" || value?.preferred === "perpetual")
    result.preferred = value.preferred;
  return result;
}
export function unitPrice(cash: string, tokens: string) {
  if (
    ![cash, tokens].every(
      (x) =>
        /^\d{1,16}$/.test(x) &&
        Number.isSafeInteger(Number(x)) &&
        Number(x) > 0,
    )
  )
    return null;
  return Number(cash) / Number(tokens);
}
export function rank(
  followed: boolean,
  saved: boolean,
  preferred: boolean,
  time: number,
  now: number,
) {
  const fresh = Math.min(1, Math.max(0, 1 - (now - time) / 86400000)) || 0;
  const reasons = [
    followed && "You follow this wallet.",
    saved && "Related to a saved item.",
    preferred && "Matches your preferred market type.",
    fresh > 0 && "Recent observation.",
  ].filter(Boolean);
  return {
    score:
      40 * Number(followed) +
      30 * Number(saved) +
      20 * Number(preferred) +
      10 * fresh,
    reasons: reasons.length ? reasons : ["Available in the selected feed."],
  };
}
