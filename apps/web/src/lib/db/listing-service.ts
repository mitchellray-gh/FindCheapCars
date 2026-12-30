import { getDb } from './client';
import { carListings, carScores, carfaxReports, sources } from './schema';
import { alias } from 'drizzle-orm/sqlite-core';
import { eq, and, ne, gte, lte, or, isNull, sql, desc, asc, count, type SQL } from 'drizzle-orm';
import { matchIssues } from '../knowledge/match';
import { marketAverages, marketKey, realHistory } from './score-service';
import { SOURCE_DEFS } from './sources';

export interface ListingFilters {
  make?: string;
  model?: string;
  search?: string;
  yearMin?: number;
  yearMax?: number;
  priceMin?: number;
  priceMax?: number;
  mileageMax?: number;
  minScore?: number;
  tier?: string;
  bodyStyle?: string;
  titleStatus?: string;
  drivetrain?: string;
  /** Leave out cars with a serious known problem. */
  hideSerious?: boolean;
  /** Only these listing ids (saved cars, compare). */
  ids?: number[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// Sites and the VIN decoder name these differently ("AWD", "4WD/4-Wheel Drive/4x4").
const DRIVETRAIN_PATTERNS: Record<string, string[]> = {
  FWD: ['%fwd%', '%front%'],
  RWD: ['%rwd%', '%rear%'],
  AWD: ['%awd%', '%all%wheel%'],
  '4WD': ['%4wd%', '%4x4%', '%four%wheel%'],
};
const BODY_PATTERNS: Record<string, string[]> = {
  suv: ['%suv%', '%crossover%', '%sport utility%'],
  truck: ['%truck%', '%pickup%'],
  van: ['%van%'],
  hatchback: ['%hatchback%'],
};

const likeAny = (col: any, patterns: string[]): SQL => or(...patterns.map((p) => sql`LOWER(${col}) LIKE ${p}`))!;
const sourceLabel = (name: string | null | undefined) => SOURCE_DEFS.find((d) => d.name === name)?.label ?? name ?? null;

export async function getListings(filters: ListingFilters) {
  const db = getDb();
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 25));
  const conditions: SQL[] = [];

  if (filters.ids) {
    if (!filters.ids.length) return { data: [], total: 0, page, limit, totalPages: 0 };
    conditions.push(sql`${carListings.id} IN ${filters.ids}`);
  } else {
    conditions.push(eq(carListings.isActive, true));
    // When several sites list the same car, show only the cheapest.
    const other = alias(carListings, 'other');
    conditions.push(sql`NOT EXISTS (SELECT 1 FROM ${carListings} AS other WHERE ${other.vin} = ${carListings.vin} AND ${other.isActive} = 1
      AND (${other.totalCost} < ${carListings.totalCost} OR (${other.totalCost} = ${carListings.totalCost} AND ${other.id} < ${carListings.id})))`);
  }

  if (filters.search) {
    for (const word of filters.search.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6)) {
      conditions.push(sql`LOWER(${carListings.modelYear} || ' ' || ${carListings.make} || ' ' || ${carListings.model} || ' ' || COALESCE(${carListings.trim}, '')) LIKE ${`%${word}%`}`);
    }
  }
  if (filters.make) conditions.push(sql`LOWER(${carListings.make}) = LOWER(${filters.make})`);
  if (filters.model) conditions.push(sql`LOWER(${carListings.model}) = LOWER(${filters.model})`);
  if (filters.yearMin) conditions.push(gte(carListings.modelYear, filters.yearMin));
  if (filters.yearMax) conditions.push(lte(carListings.modelYear, filters.yearMax));
  if (filters.priceMin) conditions.push(gte(carListings.totalCost, filters.priceMin));
  if (filters.priceMax) conditions.push(lte(carListings.totalCost, filters.priceMax));
  if (filters.mileageMax) conditions.push(lte(carListings.mileage, filters.mileageMax));
  if (filters.bodyStyle) conditions.push(likeAny(carListings.bodyStyle, BODY_PATTERNS[filters.bodyStyle.toLowerCase()] ?? [`%${filters.bodyStyle.toLowerCase()}%`]));
  if (filters.titleStatus) conditions.push(sql`LOWER(${carListings.titleStatus}) = LOWER(${filters.titleStatus})`);
  if (filters.drivetrain) {
    const patterns = filters.drivetrain.split(',').flatMap((d) => DRIVETRAIN_PATTERNS[d.toUpperCase()] ?? []);
    if (patterns.length) conditions.push(likeAny(carListings.drivetrain, patterns));
  }
  if (filters.minScore) conditions.push(gte(carScores.compositeScore, filters.minScore));
  if (filters.tier) conditions.push(eq(carScores.tier, filters.tier));
  if (filters.hideSerious) conditions.push(or(isNull(carScores.issueLevel), ne(carScores.issueLevel, 'serious'))!);

  const sortDir = filters.sortOrder === 'asc' ? asc : desc;
  const whereClause = and(...conditions);

  const [rows, [{ total }]] = await Promise.all([
    db.select({ listing: carListings, score: carScores, history: carfaxReports, source: sources.name })
      .from(carListings)
      .leftJoin(carScores, eq(carListings.id, carScores.listingId))
      .leftJoin(carfaxReports, eq(carListings.vin, carfaxReports.vin))
      .leftJoin(sources, eq(carListings.sourceId, sources.id))
      .where(whereClause)
      .orderBy(sql`${getSortColumn(filters.sortBy || 'composite_score')} IS NULL`, sortDir(getSortColumn(filters.sortBy || 'composite_score')), asc(carListings.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() })
      .from(carListings)
      .leftJoin(carScores, eq(carListings.id, carScores.listingId))
      .where(whereClause),
  ]);

  const data = rows.map((row) => ({
    ...mapListing(row.listing),
    source: sourceLabel(row.source),
    score: row.score ? mapScore(row.score) : null,
    history: mapHistory(row.history),
    issues: issuesFor(row.listing).map((i) => ({ id: i.id, component: i.component, title: i.title, severity: i.severity, certainty: i.certainty })),
  }));
  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

const issuesFor = (l: typeof carListings.$inferSelect) =>
  matchIssues({ make: l.make, model: l.model, year: l.modelYear, engine: l.engine, transmission: l.transmission });

function getSortColumn(sortBy: string) {
  switch (sortBy) {
    case 'price': return carListings.totalCost;
    case 'mileage': return carListings.mileage;
    case 'model_year': return carListings.modelYear;
    case 'reliability_score': return carScores.reliabilityScore;
    case 'composite_score':
    default: return carScores.compositeScore;
  }
}

function normalizeListingUrl(url: string | null): string | null {
  if (!url) return url;
  // Old CarGurus detail path (/Cars/l-<id>) 404s; canonical form is /Cars/link/<id>
  const m = url.match(/cargurus\.com\/Cars\/l-(\d+)/);
  if (m) return `https://www.cargurus.com/Cars/link/${m[1]}`;
  return url;
}

function mapListing(row: any) {
  return {
    id: row.id, sourceId: row.sourceId, externalId: row.externalId, vin: row.vin,
    make: row.make, model: row.model, modelYear: row.modelYear, trim: row.trim,
    bodyStyle: row.bodyStyle, exteriorColor: row.exteriorColor, interiorColor: row.interiorColor,
    mileage: row.mileage, price: Number(row.price), estimatedFees: Number(row.estimatedFees || 0),
    totalCost: Number(row.totalCost || row.price), titleStatus: row.titleStatus,
    transmission: row.transmission, engine: row.engine, drivetrain: row.drivetrain,
    fuelType: row.fuelType, mpgCity: row.mpgCity ? Number(row.mpgCity) : null,
    mpgHighway: row.mpgHighway ? Number(row.mpgHighway) : null,
    dealerName: row.dealerName, dealerCity: row.dealerCity, dealerState: row.dealerState,
    dealerZip: row.dealerZip, listingUrl: normalizeListingUrl(row.listingUrl), imageUrl: row.imageUrl,
    daysOnMarket: row.daysOnMarket, scrapedAt: row.scrapedAt, isActive: row.isActive,
  };
}

function mapScore(row: any) {
  return {
    id: row.id, listingId: row.listingId,
    reliabilityScore: Number(row.reliabilityScore), valueScore: Number(row.valueScore),
    compositeScore: Number(row.compositeScore), tier: row.tier, issueLevel: row.issueLevel ?? null,
    scoreBreakdown: row.scoreBreakdown ? (typeof row.scoreBreakdown === 'string' ? JSON.parse(row.scoreBreakdown) : row.scoreBreakdown) : null,
    scoredAt: row.scoredAt,
  };
}

function mapHistory(row: typeof carfaxReports.$inferSelect | null) {
  const h = realHistory(row);
  return h ? { owners: h.numOwners, accidents: h.accidentCount, serviceRecords: h.serviceRecordsCount ?? 0 } : null;
}

export async function getListingById(id: number) {
  const db = getDb();
  const [row] = await db.select({ listing: carListings, score: carScores, history: carfaxReports, source: sources.name })
    .from(carListings)
    .leftJoin(carScores, eq(carListings.id, carScores.listingId))
    .leftJoin(carfaxReports, eq(carListings.vin, carfaxReports.vin))
    .leftJoin(sources, eq(carListings.sourceId, sources.id))
    .where(eq(carListings.id, id))
    .limit(1);
  if (!row) return null;
  const l = row.listing;

  const similar = await db.select().from(carListings).where(and(
    eq(carListings.isActive, true), eq(carListings.modelYear, l.modelYear), sql`LOWER(${carListings.model}) = LOWER(${l.model})`,
  ));
  const alsoListed = l.vin
    ? await db.select({ id: carListings.id, price: carListings.price, url: carListings.listingUrl, source: sources.name })
      .from(carListings).leftJoin(sources, eq(carListings.sourceId, sources.id))
      .where(and(eq(carListings.isActive, true), eq(carListings.vin, l.vin), ne(carListings.id, l.id)))
    : [];

  return {
    ...mapListing(l),
    source: sourceLabel(row.source),
    score: row.score ? mapScore(row.score) : null,
    history: mapHistory(row.history),
    market: marketAverages(similar).get(marketKey(l) ?? '') ?? null,
    alsoListed: alsoListed.map((a) => ({ ...a, source: sourceLabel(a.source) })),
  };
}

export async function upsertListing(scraped: any, sourceId: number): Promise<{ id: number; created: boolean }> {
  const db = getDb();
  const [existing] = await db.select({ id: carListings.id }).from(carListings)
    .where(and(eq(carListings.sourceId, sourceId), eq(carListings.externalId, scraped.externalId))).limit(1);

  const values = {
    vin: scraped.vin || null, make: scraped.make, model: scraped.model, modelYear: scraped.modelYear,
    trim: scraped.trim, bodyStyle: scraped.bodyStyle, exteriorColor: scraped.exteriorColor, interiorColor: scraped.interiorColor,
    mileage: scraped.mileage, price: scraped.price, estimatedFees: scraped.estimatedFees || 0,
    totalCost: scraped.price + (scraped.estimatedFees || 0), titleStatus: scraped.titleStatus,
    transmission: scraped.transmission, engine: scraped.engine, drivetrain: scraped.drivetrain, fuelType: scraped.fuelType,
    mpgCity: scraped.mpgCity, mpgHighway: scraped.mpgHighway,
    dealerName: scraped.dealerName, dealerCity: scraped.dealerCity, dealerState: scraped.dealerState, dealerZip: scraped.dealerZip,
    listingUrl: scraped.listingUrl, imageUrl: scraped.imageUrl, daysOnMarket: scraped.daysOnMarket,
    scrapedAt: new Date().toISOString(), isActive: true,
  };

  if (existing) {
    await db.update(carListings).set(values).where(eq(carListings.id, existing.id));
    return { id: existing.id, created: false };
  }
  const [inserted] = await db.insert(carListings).values({ sourceId, externalId: scraped.externalId, ...values }).returning({ id: carListings.id });
  return { id: inserted.id, created: true };
}

export async function getDistinctMakes() {
  const db = getDb();
  return db.select({ make: carListings.make, count: count() })
    .from(carListings).where(eq(carListings.isActive, true))
    .groupBy(carListings.make).orderBy(desc(count()));
}

export async function getModelsByMake(make: string) {
  const db = getDb();
  return db.select({ model: carListings.model, count: count() })
    .from(carListings)
    .where(and(eq(carListings.isActive, true), sql`LOWER(${carListings.make}) = LOWER(${make})`))
    .groupBy(carListings.model).orderBy(desc(count()));
}
