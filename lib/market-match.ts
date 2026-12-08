export type Instrument =
  | {
      type: "prediction";
      eventId: string;
      rulesId: string;
      expiry: string;
      outcomes: string;
    }
  | {
      type: "perpetual";
      underlying: string;
      settlement: string;
      contractSize: string;
    };
export interface MarketMatchAdapter {
  venue: string;
  instrument(marketId: string): Promise<Instrument | null>;
}
export function comparable(a: Instrument | null, b: Instrument | null) {
  if (!a || !b || a.type !== b.type) return false;
  if (a.type === "prediction" && b.type === "prediction")
    return Boolean(
      a.eventId &&
      a.rulesId &&
      a.expiry &&
      a.outcomes &&
      a.eventId === b.eventId &&
      a.rulesId === b.rulesId &&
      a.expiry === b.expiry &&
      a.outcomes === b.outcomes,
    );
  return (
    a.type === "perpetual" &&
    b.type === "perpetual" &&
    Boolean(
      a.underlying &&
      a.settlement &&
      a.contractSize &&
      a.underlying === b.underlying &&
      a.settlement === b.settlement &&
      a.contractSize === b.contractSize,
    )
  );
}
