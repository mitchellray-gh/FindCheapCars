import Link from 'next/link';
import type { Listing } from '@/lib/types';
import { carTitle, money } from '@/lib/types';
import RiskNote from './RiskNote';
import SaveButton from './SaveButton';
import ScoreBadge from './ScoreBadge';
import VehicleGraphic from './VehicleGraphic';

export default function ListingCard({ car }: { car: Listing }) {
  const specs = [
    car.mileage != null ? `${car.mileage.toLocaleString()} miles` : 'Miles not listed', car.engine, car.transmission,
  ].filter(Boolean).join(' · ');
  const place = [car.dealerCity, car.dealerState].filter(Boolean).join(', ');

  return (
    <li className="card relative flex gap-3 p-3 sm:p-4 hover:border-blue-500/60 transition-colors">
      <VehicleGraphic bodyStyle={car.bodyStyle} color={car.exteriorColor} showLabel={false} className="hidden sm:flex h-16 w-24 rounded flex-shrink-0" />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-white">
          {/* The link covers the card; the save button sits above it. */}
          <Link href={`/listing/${car.id}`} className="after:absolute after:inset-0 hover:text-blue-300">{carTitle(car)}</Link>
          {car.trim && <span className="ml-2 text-sm font-normal text-slate-400">{car.trim}</span>}
        </h3>
        <p className="text-sm text-slate-300 mt-0.5">{specs}</p>
        <div className="mt-1"><RiskNote issues={car.issues ?? []} /></div>
        <p className="text-xs text-slate-500 mt-1">{[place, car.source].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <span className="text-lg font-bold text-white tabular-nums">{money(car.price)}</span>
        {car.score && <ScoreBadge score={car.score.compositeScore} tier={car.score.tier} />}
        <div className="relative z-10 -mr-2"><SaveButton id={car.id} /></div>
      </div>
    </li>
  );
}
