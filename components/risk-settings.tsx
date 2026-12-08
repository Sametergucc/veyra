"use client";
import { usePreferences } from "@/lib/preferences";
import { defaults } from "@/lib/risk-settings";
export function RiskSettings({ expanded = false }: { expanded?: boolean } = {}) {
  const { risk, update } = usePreferences();
  const fields = {
    amount: "Maximum copy amount (mUSDC)",
    disadvantage: "Maximum entry disadvantage (%)",
    slippage: "Maximum slippage (%)",
    age: "Maximum quote age (seconds)",
  };
  return (
    <details open={expanded || undefined}>
      <summary>Copy limits and feed preferences</summary>
      {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
        <label key={key}>
          {fields[key]}
          <input
            type="number"
            min="0"
            max="9999999"
            step="any"
            value={risk[key]}
            onChange={(e) => {
              const n = e.target.valueAsNumber;
              if (Number.isFinite(n) && n >= 0 && n <= 9999999)
                update({ risk: { ...risk, [key]: n } });
            }}
          />
        </label>
      ))}
      <label>
        Preferred market type
        <select
          value={risk.preferred}
          onChange={(e) =>
            update({
              risk: {
                ...risk,
                preferred: e.target.value as typeof risk.preferred,
              },
            })
          }
        >
          <option value="both">Both</option>
          <option value="prediction">Prediction</option>
          <option value="perpetual">Perpetual</option>
        </select>
      </label>
      <button onClick={() => update({ risk: { ...risk, preferred: "both" } })}>
        Reset feed preference
      </button>
      <button onClick={() => update({ risk: defaults })}>
        Restore defaults
      </button>
    </details>
  );
}

