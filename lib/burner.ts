import { Keypair } from "@solana/web3.js";

// Local key lifecycle adapted from https://predict-pm-amm.dev/burner/burner.ts.
const KEY = "veyra:solana-devnet:burner:v1";

export function loadBurner(): Keypair {
  const saved = localStorage.getItem(KEY);
  if (saved) {
    const bytes: unknown = JSON.parse(saved);
    if (!Array.isArray(bytes) || bytes.length !== 64 || !bytes.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255)) {
      throw new Error("Saved devnet burner is invalid.");
    }
    return Keypair.fromSecretKey(Uint8Array.from(bytes));
  }
  const burner = Keypair.generate();
  localStorage.setItem(KEY, JSON.stringify(Array.from(burner.secretKey)));
  return burner;
}

export function prepareBurner(): string {
  const address = loadBurner().publicKey.toBase58();
  localStorage.setItem("veyra:burner-address",address);
  return address;
}
