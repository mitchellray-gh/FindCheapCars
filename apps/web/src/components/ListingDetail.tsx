'use client';
import { useState } from 'react';
import type { Listing } from '@/lib/types';
import { carTitle, money } from '@/lib/types';
import type { ReliabilityReport as Report } from '@/lib/db/reliability-service';
import { rateDrivetrain } from '@/lib/scoring/drivetrain';
import BuyerChecklist from './BuyerChecklist';
import CostEstimate from './CostEstimate';
import MoreSites from './MoreSites';
import ReliabilityReport from './ReliabilityReport';
import SaveButton from './SaveButton';
import ScoreBadge from './ScoreBadge';
import VehicleGraphic from './VehicleGraphic';

// Key, label and the most points each part of the score can add.
const RELIABILITY_PARTS: Array<[string, string, number]> = [['baseReliability', 'Model rating', 35], ['mileageScore', 'Miles for its age', 25], ['titleScore', 'Title', 15], ['ownershipScore', 'Owners', 15], ['accidentScore', 'Accidents', 10]];
const VALUE_PARTS: Array<[string, string, number]> = [['marketComparison', 'Price vs similar cars', 40], ['priceReliabilityRatio', 'Reliability for the money', 30], ['maintenanceScore', 'Service records', 15], ['daysOnMarketScore', 'Room to negotiate', 15]];

function Breakdown({ title, score, parts, data }: { title: string; score: number; parts: Array<[string, string, number]>; data?: Record<string, number | null> }) {
  return (
    <div>
      <h3 className="flex justify-between text-sm text-slate-200 font-medium"><span>{title}</span><span className="tabular-nums">{Math.round(score)} / 100</span></h3>
      <ul className="mt-3 space-y-2">
        {parts.map(([key, label, max]) => {
          const val = data?.[key];
          return (
            <li key={key} className="text-xs text-slate-400">
              <span className="flex justify-between"><span>{label}</span><span className="tabular-nums">{val == null ? 'Not known' : `${Math.round(val)} / ${max}`}</span></span>
              <span className="block h-1.5 mt-1 rounded-full bg-slate-800"><span className="block h-full rounded-full bg-blue-500" style={{ width: `${Math.min(100, ((val ?? 0) / max) * 100)}%` }} /></span>
            </li>
          );
        })}
        {!!data?.issuePenalty && <li className="flex justify-between text-xs text-red-400"><span>Known problems</span><span>−{data.issuePenalty}</span></li>}
      </ul>
    </div>
  );
}

function priceNote(l: Listing): string {
  if (!l.market) return 'Not enough similar cars saved yet to say if this is a good price.';
  const diff = l.market.avg - l.price;
  const basis = `the ${l.market.count} similar cars we have (${money(l.market.avg)} average)`;
  if (Math.abs(diff) < l.market.avg * 0.03) return `About the same as ${basis}.`;
  return diff > 0 ? `${money(diff)} less than ${basis}. If it seems too cheap, ask why.` : `${money(-diff)} more than ${basis}. Use that to negotiate.`;
}

export default function ListingDetail({ listing: l }: { listing: Listing }) {
  const [report, setReport] = useState<Report | null>(null);
  const drive = rateDrivetrain(l.drivetrain, l.bodyStyle);
  const place = [l.dealerCity, l.dealerState].filter(Boolean).join(', ');
  const facts: Array<[string, string | number | null]> = [
    ['Miles', l.mileage?.toLocaleString() ?? null], ['Engine', l.engine], ['Transmission', l.transmission], ['Drive', drive.type === 'unknown' ? l.drivetrain : drive.type],
    ['MPG', l.mpgCity && l.mpgHighway ? `${l.mpgCity} city / ${l.mpgHighway} hwy` : null], ['Fuel', l.fuelType], ['Title', l.titleStatus],
    ['Owners', l.history?.owners ?? null], ['Accidents', l.history?.accidents ?? null], ['Color', l.exteriorColor], ['Days listed', l.daysOnMarket], ['VIN', l.vin],
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex gap-4">
          <VehicleGraphic bodyStyle={l.bodyStyle} color={l.exteriorColor} showLabel={false} className="h-20 w-28 rounded-lg flex-shrink-0" />
          <div>
            <h1 className="text-2xl font-bold text-white">{carTitle(l)}</h1>
            <p className="text-slate-400">{[l.trim, place, l.source].filter(Boolean).join(' · ')}</p>
            <div className="mt-2">{l.score && <ScoreBadge score={l.score.compositeScore} tier={l.score.tier} size="lg" />}</div>
          </div>
        </div>
        <div className="sm:text-right space-y-2">
          <p className="text-3xl font-bold text-white tabular-nums">{money(l.price)}</p>
          <div className="flex sm:justify-end gap-2">
            <SaveButton id={l.id} label />
            {l.listingUrl && <a href={l.listingUrl} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center min-h-11">See the listing</a>}
          </div>
        </div>
      </header>

      {!l.isActive && <p className="card p-4 text-amber-300 text-sm">No site has shown this car in the last 30 days, so it has probably sold.</p>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <ReliabilityReport make={l.make} model={l.model} year={l.modelYear} engine={l.engine} transmission={l.transmission} onLoaded={setReport} />
          <BuyerChecklist extra={report?.issues.map((i) => i.beforeYouBuy)} />
        </div>
        <div className="space-y-6 min-w-0">
          <section className="card p-5">
            <h2 className="font-semibold text-white">Is the price fair?</h2>
            <p className="text-sm text-slate-300 mt-2">{priceNote(l)}</p>
            {!!l.alsoListed?.length && <ul className="mt-3 text-sm space-y-1">{l.alsoListed.map((a) => <li key={a.id}><a className="text-blue-400 hover:text-blue-300" href={a.url} target="_blank" rel="noopener noreferrer">Also on {a.source ?? 'another site'} for {money(a.price)}</a></li>)}</ul>}
          </section>
          <CostEstimate price={l.price} mpgCity={l.mpgCity} mpgHighway={l.mpgHighway} />
          <section className="card p-5">
            <h2 className="font-semibold text-white">Details</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {facts.map(([k, val]) => <div key={k} className="flex justify-between gap-4"><dt className="text-slate-400">{k}</dt><dd className={`text-right break-all ${val == null ? 'text-slate-500' : 'text-slate-200'}`}>{val ?? 'Not listed'}</dd></div>)}
            </dl>
            {drive.type !== 'unknown' && <p className="text-sm text-slate-400 mt-4 border-t border-slate-800 pt-4"><strong className="text-slate-200">{drive.label}.</strong> {drive.summary}</p>}
          </section>
          {l.score && (
            <section className="card p-5 space-y-5">
              <h2 className="font-semibold text-white">How it scored</h2>
              <Breakdown title="Reliability" score={l.score.reliabilityScore} parts={report && report.baseRating === null ? [['baseReliability', 'Model rating (none on file, so middle score)', 35], ...RELIABILITY_PARTS.slice(1)] : RELIABILITY_PARTS} data={l.score.scoreBreakdown?.reliability} />
              <Breakdown title="Value" score={l.score.valueScore} parts={VALUE_PARTS} data={l.score.scoreBreakdown?.value} />
              <p className="text-xs text-slate-500">Parts marked “Not known” are left out of the score. Ask the seller about them.</p>
            </section>
          )}
        </div>
      </div>
      <MoreSites make={l.make} model={l.model} maxPrice={Math.ceil(l.price / 1000) * 1000} />
    </div>
  );
}
