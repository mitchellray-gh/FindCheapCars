export interface ValueInput {
  price: number;
  reliabilityScore: number;
  marketAvgPrice: number | null;
  serviceRecordsCount: number | null;
  daysOnMarket: number | null;
}

export interface ValueResult {
  score: number;
  /** Null means we had nothing to judge it on, so it was left out of the score. */
  breakdown: {
    marketComparison: number | null;
    priceReliabilityRatio: number;
    maintenanceScore: number | null;
    daysOnMarketScore: number | null;
  };
}

/** Points for the first limit the value fits under. */
const band = (n: number, steps: Array<[number, number]>, otherwise: number) => steps.find(([limit]) => n <= limit)?.[1] ?? otherwise;

export function computeValueScore(input: ValueInput): ValueResult {
  const marketComparison = input.marketAvgPrice
    ? band(input.price / input.marketAvgPrice, [[0.75, 40], [0.85, 33], [0.95, 25], [1.05, 15], [1.15, 7]], 0)
    : null;

  // Dollars paid per point of reliability.
  const priceReliabilityRatio = input.reliabilityScore > 0
    ? band(input.price / input.reliabilityScore, [[80, 30], [110, 24], [140, 18], [180, 10]], 4)
    : 0;

  const records = input.serviceRecordsCount;
  const maintenanceScore = records === null ? null : records >= 5 ? 15 : records >= 2 ? 10 : records >= 1 ? 5 : 0;

  const days = input.daysOnMarket;
  const daysOnMarketScore = days === null ? null : days >= 60 ? 15 : days >= 30 ? 10 : days >= 14 ? 5 : 2;

  const parts: Array<[number | null, number]> = [[marketComparison, 40], [priceReliabilityRatio, 30], [maintenanceScore, 15], [daysOnMarketScore, 15]];
  const known = parts.filter((p): p is [number, number] => p[0] !== null);
  const score = Math.round((known.reduce((t, [pts]) => t + pts, 0) / known.reduce((t, [, max]) => t + max, 0)) * 100);

  return { score, breakdown: { marketComparison, priceReliabilityRatio, maintenanceScore, daysOnMarketScore } };
}
