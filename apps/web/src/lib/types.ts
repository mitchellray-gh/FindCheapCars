import type { Severity, Component } from './knowledge/issues';
import type { Certainty, RiskLevel } from './knowledge/match';

export interface IssueSummary { id: string; component: Component; title: string; severity: Severity; certainty: Certainty }

export interface Listing {
  id: number; vin: string | null; make: string; model: string; modelYear: number; trim: string | null;
  bodyStyle: string | null; exteriorColor: string | null; interiorColor: string | null; mileage: number | null;
  price: number; totalCost: number; titleStatus: string | null; transmission: string | null; engine: string | null;
  drivetrain: string | null; fuelType: string | null; mpgCity: number | null; mpgHighway: number | null;
  dealerName: string | null; dealerCity: string | null; dealerState: string | null;
  listingUrl: string | null; daysOnMarket: number | null; scrapedAt: string | null; isActive: boolean; source: string | null;
  score: {
    compositeScore: number; reliabilityScore: number; valueScore: number; tier: string; issueLevel: RiskLevel | null;
    scoreBreakdown: { reliability?: Record<string, number | null>; value?: Record<string, number | null> } | null;
  } | null;
  history: { owners: number | null; accidents: number | null; serviceRecords: number } | null;
  issues?: IssueSummary[];
  market?: { avg: number; count: number } | null;
  alsoListed?: Array<{ id: number; price: number; url: string; source: string | null }>;
}

export const TIER_LABELS: Record<string, string> = {
  top_pick: 'Top pick', great_value: 'Great value', worth_considering: 'Worth considering', proceed_with_caution: 'Be careful',
};
export const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
export const carTitle = (l: Pick<Listing, 'modelYear' | 'make' | 'model'>) => `${l.modelYear} ${l.make} ${l.model}`;
