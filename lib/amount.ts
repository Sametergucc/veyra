const SCALE = 1_000_000n;

export function parseAmount(amount: string): number {
  if (!/^\d{1,7}(\.\d{1,6})?$/.test(amount)) {
    throw new RangeError("Enter a positive mUSDC amount with up to six decimal places.");
  }
  const [whole, fractions = ""] = amount.split(".");
  const raw = BigInt(whole) * SCALE + BigInt(fractions.padEnd(6, "0"));
  if (raw === 0n) throw new RangeError("Enter an amount greater than zero.");
  return Number(raw);
}

export function formatRaw(value: string): string {
  const raw = BigInt(value);
  const fraction = (raw % SCALE).toString().padStart(6, "0").replace(/0+$/, "");
  return (raw / SCALE).toString() + (fraction ? "." + fraction : "");
}
