export interface ReliabilityInput {
  make: string;
  model: string;
  modelYear: number;
  mileage: number | null;
  titleStatus: string | null;
  numOwners: number | null;
  accidentCount: number | null;
  baseReliabilityScore: number;
  /** Points to remove for known problems with this model, year and engine. */
  issuePenalty?: number;
}

export interface ReliabilityResult {
  score: number;
  breakdown: {
    baseReliability: number;
    mileageScore: number;
    titleScore: number;
    ownershipScore: number | null;
    accidentScore: number | null;
    issuePenalty: number;
  };
}

export function computeReliabilityScore(input: ReliabilityInput): ReliabilityResult {
  const currentYear = new Date().getFullYear();

  const baseReliability = input.baseReliabilityScore * 35;

  let mileageScore: number;
  if (input.mileage === null) {
    mileageScore = 12;
  } else {
    const age = currentYear - input.modelYear;
    const expectedMileage = Math.max(age * 12000, 1);
    const ratio = input.mileage / expectedMileage;
    if (ratio <= 0.7) mileageScore = 25;
    else if (ratio <= 0.9) mileageScore = 20;
    else if (ratio <= 1.1) mileageScore = 15;
    else if (ratio <= 1.3) mileageScore = 10;
    else if (ratio <= 1.5) mileageScore = 6;
    else mileageScore = 0;
  }

  const titleMap: Record<string, number> = {
    clean: 15, rebuilt: 4, salvage: 0, flood: 0, lemon: 0,
  };
  const titleScore = input.titleStatus ? (titleMap[input.titleStatus.toLowerCase()] ?? 8) : 8;

  // Listing sites rarely include history. Leave it out of the score when unknown,
  // rather than marking every car down for it.
  let ownershipScore: number | null = null;
  if (input.numOwners !== null) ownershipScore = input.numOwners <= 1 ? 15 : input.numOwners === 2 ? 11 : input.numOwners === 3 ? 6 : 2;

  let accidentScore: number | null = null;
  if (input.accidentCount !== null) accidentScore = input.accidentCount === 0 ? 10 : input.accidentCount === 1 ? 5 : 0;

  const issuePenalty = input.issuePenalty ?? 0;
  const possible = 35 + 25 + 15 + (ownershipScore === null ? 0 : 15) + (accidentScore === null ? 0 : 10);
  const earned = baseReliability + mileageScore + titleScore + (ownershipScore ?? 0) + (accidentScore ?? 0);
  const score = Math.max(0, Math.min(100, Math.round((earned / possible) * 100 - issuePenalty)));

  return {
    score,
    breakdown: { baseReliability, mileageScore, titleScore, ownershipScore, accidentScore, issuePenalty },
  };
}
