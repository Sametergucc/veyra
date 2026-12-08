import { createPublicKey, randomUUID, verify } from "node:crypto";
import { PublicKey } from "@solana/web3.js";
const state = globalThis as typeof globalThis & {
  veyraOwnership?: {
    challenges: Map<
      string,
      { wallet: string; expires: number; message: string }
    >;
    owners: Map<string, number>;
  };
};
const { challenges, owners } = (state.veyraOwnership ??= {
  challenges: new Map(),
  owners: new Map(),
});
export function verified(wallet: string) {
  return (owners.get(wallet) ?? 0) > Date.now();
}
export function issue(wallet: string, origin: string) {
  for (const [id, c] of challenges)
    if (c.expires <= Date.now()) challenges.delete(id);
  if (challenges.size >= 512) throw Error("Challenge capacity reached");
  const id = randomUUID(),
    expires = Date.now() + 120000;
  const message = [
    "Veyra wallet ownership",
    origin,
    "Solana devnet",
    wallet,
    id,
    new Date(expires).toISOString(),
  ].join("\n");
  challenges.set(id, { wallet, expires, message });
  return { id, message, expires };
}
export function prove(wallet: string, id: string, signature: string) {
  const c = challenges.get(id);
  if (!c || c.wallet !== wallet || c.expires <= Date.now()) return false;
  challenges.delete(id);
  const key = createPublicKey({
    format: "der",
    type: "spki",
    key: Buffer.concat([
      Buffer.from("302a300506032b6570032100", "hex"),
      new PublicKey(wallet).toBuffer(),
    ]),
  });
  if (
    !verify(null, Buffer.from(c.message), key, Buffer.from(signature, "base64"))
  )
    return false;
  owners.set(wallet, Date.now() + 86400000);
  return true;
}
