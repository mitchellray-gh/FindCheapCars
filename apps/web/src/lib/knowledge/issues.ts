/**
 * Documented failure patterns by model, year and engine.
 *
 * Rules for adding entries:
 * - Only add patterns backed by a bulletin, warranty extension, settlement, recall
 *   or a large body of owner reports, and link the source.
 * - `evidence: 'documented'` = manufacturer action or settlement.
 *   `evidence: 'reported'` = owner reports or an unresolved lawsuit.
 * - Year ranges are model years and follow the source, not guesses.
 */
export type Severity = 'serious' | 'moderate';
export type Component = 'Engine' | 'Transmission' | 'Cooling';

export interface VehicleRange {
  make: string;
  models: string[];
  from: number;
  to: number;
}

export interface KnownIssue {
  id: string;
  component: Component;
  severity: Severity;
  evidence: 'documented' | 'reported';
  title: string;
  whatHappens: string;
  warningSigns: string[];
  beforeYouBuy: string;
  vehicles: VehicleRange[];
  /** Engine sizes in litres. Omit when every engine is affected. */
  displacements?: number[];
  /** Only turbo versions of the engine size are affected. */
  turboOnly?: boolean;
  /** Only non-turbo versions of the engine size are affected. */
  nonTurboOnly?: boolean;
  /** Manual-transmission cars are not affected. */
  automaticOnly?: boolean;
  source: { label: string; url: string };
}

const v = (make: string, models: string | string[], from: number, to: number): VehicleRange => ({
  make, models: Array.isArray(models) ? models : [models], from, to,
});

export const KNOWN_ISSUES: KnownIssue[] = [
  {
    id: 'theta2-gdi', component: 'Engine', severity: 'serious', evidence: 'documented',
    title: 'Theta II engine can seize',
    whatHappens: 'The 2.0L and 2.4L direct-injection engines can fail without much warning. Hyundai and Kia settled a class action and offered lifetime engine warranties on covered cars.',
    warningSigns: ['Knocking that rises with engine speed', 'Low oil between changes', 'Oil pressure or check-engine light'],
    beforeYouBuy: 'Have a Hyundai or Kia dealer run the VIN. Confirm the engine software update was done and that the engine warranty still applies to a new owner.',
    vehicles: [v('Hyundai', 'Sonata', 2011, 2019), v('Hyundai', 'Santa Fe', 2013, 2019), v('Hyundai', 'Tucson', 2014, 2015), v('Hyundai', 'Tucson', 2018, 2019), v('Kia', ['Optima', 'Sorento', 'Sportage'], 2011, 2019)],
    displacements: [2.0, 2.4],
    source: { label: 'Hyundai / Kia settlement announcement', url: 'https://prnewswire.com/news-releases/hyundai-motor-america-and-kia-motors-america-resolve-engine-litigation-300937047.html' },
  },
  {
    id: 'theta2-mpi', component: 'Engine', severity: 'serious', evidence: 'documented',
    title: 'Theta II 2.4L engine can fail',
    whatHappens: 'A later settlement added port-injected 2.4L engines that can seize or, in some cases, catch fire.',
    warningSigns: ['Knocking', 'High oil use', 'Oil pressure light'],
    beforeYouBuy: 'Ask a Hyundai dealer to check the VIN for settlement coverage and past engine work.',
    vehicles: [v('Hyundai', 'Tucson', 2010, 2013)], displacements: [2.4],
    source: { label: 'ClassAction.org settlement summary', url: 'https://classaction.org/blog/new-hyundai-kia-engine-failure-settlement-covers-2m-additional-vehicles' },
  },
  {
    id: 'nissan-cvt', component: 'Transmission', severity: 'serious', evidence: 'documented',
    title: 'CVT automatic is prone to failure',
    whatHappens: 'The CVT can shudder, hesitate, overheat or fail. Nissan extended the transmission warranty on many of these cars, but most of that coverage has now run out.',
    warningSigns: ['Shudder at 20–40 mph', 'Revs climb but speed does not', 'Whine or sudden loss of power on the highway'],
    beforeYouBuy: 'Test drive for at least 20 minutes, including the highway. Ask for proof of CVT fluid changes or a replacement transmission.',
    vehicles: [v('Nissan', 'Altima', 2013, 2018), v('Nissan', 'Sentra', 2013, 2019), v('Nissan', 'Rogue', 2014, 2018), v('Nissan', 'Pathfinder', 2013, 2018), v('Nissan', 'Versa', 2012, 2019), v('Nissan', 'Juke', 2013, 2017), v('Nissan', 'Murano', 2015, 2018), v('Nissan', 'Maxima', 2016, 2018)],
    automaticOnly: true,
    source: { label: 'Nissan warranty extension notice (NHTSA)', url: 'https://static.nhtsa.gov/odi/tsbs/2019/MC-10167413-0001.pdf' },
  },
  {
    id: 'ford-15-ecoboost', component: 'Engine', severity: 'serious', evidence: 'documented',
    title: '1.5L EcoBoost coolant leak into cylinders',
    whatHappens: 'Coolant can leak into the cylinders. Ford’s repair is a new engine block.',
    warningSigns: ['Coolant level drops with no visible leak', 'White exhaust smoke at startup', 'Rough cold start or misfire'],
    beforeYouBuy: 'Check the coolant level cold, then have a shop pressure-test the cooling system. Ask if the engine was replaced.',
    vehicles: [v('Ford', 'Fusion', 2014, 2019), v('Ford', 'Escape', 2017, 2019)], displacements: [1.5],
    source: { label: 'The Truth About Cars', url: 'https://www.thetruthaboutcars.com/cars/news-blog/ford-s-ecoboost-coolant-problem-reaches-nhtsa-s-desk-45136324' },
  },
  {
    id: 'ford-20-ecoboost', component: 'Engine', severity: 'serious', evidence: 'documented',
    title: '2.0L EcoBoost coolant leak into cylinders',
    whatHappens: 'Coolant can leak into the cylinders and damage the engine. Ford issued bulletins calling for engine block replacement.',
    warningSigns: ['Unexplained coolant loss', 'White exhaust smoke at startup', 'Misfire codes'],
    beforeYouBuy: 'Have a shop pressure-test the cooling system and look for repair records on the engine block.',
    vehicles: [v('Ford', ['Escape', 'Fusion'], 2015, 2019), v('Ford', 'Edge', 2015, 2018), v('Lincoln', 'MKC', 2015, 2019), v('Lincoln', 'MKZ', 2017, 2019)],
    displacements: [2.0], source: { label: 'Ford Authority', url: 'https://fordauthority.com/2020/12/new-lawsuit-targets-ford-ecoboost-four-cylinder-coolant-leaks' },
  },
  {
    id: 'ford-16-ecoboost', component: 'Cooling', severity: 'serious', evidence: 'documented',
    title: '1.6L EcoBoost overheating recall',
    whatHappens: 'Low coolant can overheat the engine and crack the cylinder head, which can leak oil and start a fire.',
    warningSigns: ['Coolant loss', 'Temperature warning', 'Oil smell'],
    beforeYouBuy: 'Run the VIN at nhtsa.gov/recalls and confirm every engine recall is closed.',
    vehicles: [v('Ford', 'Escape', 2013, 2014), v('Ford', 'Fusion', 2013, 2014), v('Ford', 'Transit Connect', 2013, 2015), v('Ford', 'Fiesta', 2014, 2015)],
    displacements: [1.6], turboOnly: true, source: { label: 'Ford recall 17V-209 (NHTSA)', url: 'https://static.nhtsa.gov/odi/rcl/2017/RCMN-17V209-1124.pdf' },
  },
  {
    id: 'ford-dps6', component: 'Transmission', severity: 'serious', evidence: 'documented',
    title: 'PowerShift automatic shudders and fails',
    whatHappens: 'The dual-clutch automatic can shudder, slip or lose drive, and repairs often do not last. Ford settled a class action and extended the clutch warranty.',
    warningSigns: ['Shudder pulling away from a stop', 'Delayed engagement', 'Transmission warning message'],
    beforeYouBuy: 'Best avoided with the automatic. The manual version does not have this problem.',
    vehicles: [v('Ford', 'Focus', 2012, 2016), v('Ford', 'Fiesta', 2011, 2016)], automaticOnly: true,
    source: { label: 'CBS News', url: 'https://www.cbsnews.com/detroit/news/ford-extends-transmission-warranty-for-560k-fiestas-focuses/' },
  },
  {
    id: 'ford-cyclone-pump', component: 'Cooling', severity: 'serious', evidence: 'reported',
    title: 'Water pump inside the engine can ruin it',
    whatHappens: 'The 3.5L and 3.7L V6 have a water pump driven by the timing chain. When it leaks, coolant can mix with the oil and destroy the engine. Replacing it is a big job.',
    warningSigns: ['Milky oil', 'Coolant drip near the alternator', 'Falling coolant level'],
    beforeYouBuy: 'Check the oil for a milky look and ask if the water pump has been replaced, especially past 80,000 miles.',
    vehicles: [v('Ford', 'Explorer', 2011, 2019), v('Ford', 'Edge', 2007, 2018), v('Ford', 'Flex', 2009, 2019), v('Ford', 'Taurus', 2008, 2019)],
    displacements: [3.5, 3.7], nonTurboOnly: true,
    source: { label: 'The Autopian', url: 'https://theautopian.com/heres-how-a-bad-water-pump-design-can-total-an-older-ford-explorer-taurus-or-flex' },
  },
  {
    id: 'gm-24-oil', component: 'Engine', severity: 'serious', evidence: 'documented',
    title: '2.4L Ecotec burns oil',
    whatHappens: 'Worn piston rings burn oil. Run low, the timing and balance chains can stretch and damage the engine. GM ran special coverage programs for it.',
    warningSigns: ['More than a quart used every 2,000 miles', 'Chain rattle on cold start', 'Low oil on the dipstick'],
    beforeYouBuy: 'Check the dipstick yourself and ask for proof the pistons and rings were replaced.',
    vehicles: [v('Chevrolet', 'Equinox', 2010, 2013), v('GMC', 'Terrain', 2010, 2013)], displacements: [2.4],
    source: { label: 'GM Authority', url: 'https://gmauthority.com/blog/2021/06/general-motors-hit-with-class-action-lawsuit-over-2-4l-engine-oil-consumption/amp/' },
  },
  {
    id: 'gm-53-oil', component: 'Engine', severity: 'moderate', evidence: 'documented',
    title: '5.3L V8 can burn oil',
    whatHappens: 'Piston ring wear and the cylinder-shutoff system can cause heavy oil use on some 5.3L engines. A lawsuit over it was settled in 2022.',
    warningSigns: ['Low oil between changes', 'Fouled spark plugs', 'Blue smoke'],
    beforeYouBuy: 'Check the dipstick and ask how often oil is added.',
    vehicles: [v('Chevrolet', ['Silverado', 'Tahoe', 'Suburban', 'Avalanche'], 2010, 2013), v('GMC', ['Sierra', 'Yukon'], 2010, 2013)], displacements: [5.3],
    source: { label: 'Jalopnik', url: 'https://jalopnik.com/1871656/gm-vortec-5-3-engine-worst-years/' },
  },
  {
    id: 'gm-afm-lifters', component: 'Engine', severity: 'moderate', evidence: 'reported',
    title: 'V8 lifters can fail',
    whatHappens: 'Owners report lifter failures tied to the cylinder-shutoff system on 5.3L and 6.2L V8s. A lawsuit is pending and has not been proven.',
    warningSigns: ['Ticking that does not go away when warm', 'Misfire', 'Check-engine light'],
    beforeYouBuy: 'Listen for ticking on a cold start and scan for misfire codes.',
    vehicles: [v('Chevrolet', ['Silverado', 'Tahoe', 'Suburban'], 2014, 2021), v('GMC', ['Sierra', 'Yukon'], 2014, 2021)], displacements: [5.3, 6.2],
    source: { label: 'CarComplaints.com', url: 'https://carcomplaints.com/news/2021/gm-lifter-recall-class-action-lawsuit.shtml' },
  },
  {
    id: 'cruze-water-pump', component: 'Cooling', severity: 'moderate', evidence: 'documented',
    title: '1.4L turbo water pump leaks',
    whatHappens: 'The water pump can leak coolant and lead to overheating. GM issued special coverage for it.',
    warningSigns: ['Sweet coolant smell', 'Low coolant', 'Pink crust around the pump'],
    beforeYouBuy: 'Look for dried coolant around the pump and ask if it has been replaced.',
    vehicles: [v('Chevrolet', 'Cruze', 2011, 2014), v('Chevrolet', 'Sonic', 2012, 2014)], displacements: [1.4],
    source: { label: 'GM coverage bulletin on CarComplaints.com', url: 'https://carcomplaints.com/Chevrolet/Cruze/2012/tsbs/tsb-14371a.shtml' },
  },
  {
    id: 'subaru-fb-oil', component: 'Engine', severity: 'moderate', evidence: 'documented',
    title: 'Boxer engine can burn oil',
    whatHappens: 'Early 2.0L and 2.5L FB engines can burn oil between changes. Subaru settled a class action and extended the warranty to 8 years or 100,000 miles.',
    warningSigns: ['Low-oil light between changes', 'Oil topped up often'],
    beforeYouBuy: 'Check the dipstick and ask for oil-consumption test results or engine repair records.',
    vehicles: [v('Subaru', 'Forester', 2011, 2014), v('Subaru', ['Legacy', 'Outback'], 2013, 2013), v('Subaru', 'Impreza', 2012, 2013), v('Subaru', ['Crosstrek', 'XV Crosstrek'], 2013, 2013)], displacements: [2.0, 2.5],
    source: { label: 'CarComplaints.com', url: 'https://carcomplaints.com/news/2016/subaru-oil-consumption-lawsuit.shtml' },
  },
  {
    id: 'subaru-cvt', component: 'Transmission', severity: 'moderate', evidence: 'documented',
    title: 'CVT needed a warranty extension',
    whatHappens: 'Subaru extended the CVT warranty to 10 years or 100,000 miles on these cars. That coverage has expired on most of them.',
    warningSigns: ['Shudder at low speed', 'Stall when stopping', 'Whine that follows road speed'],
    beforeYouBuy: 'Test drive in stop-and-go traffic and ask for transmission records.',
    vehicles: [v('Subaru', ['Legacy', 'Outback'], 2010, 2015), v('Subaru', 'Impreza', 2012, 2015), v('Subaru', ['Crosstrek', 'XV Crosstrek'], 2013, 2015), v('Subaru', 'Forester', 2014, 2015), v('Subaru', 'WRX', 2015, 2015)], automaticOnly: true,
    source: { label: 'CarComplaints.com', url: 'https://carcomplaints.com/news/2017/subaru-transmission-warranty-extension.shtml' },
  },
  {
    id: 'honda-15t', component: 'Engine', severity: 'moderate', evidence: 'documented',
    title: '1.5L turbo can get gas in the oil',
    whatHappens: 'Fuel can thin the engine oil, mostly on short trips in cold weather. Honda extended the warranty on some engine parts.',
    warningSigns: ['Oil level above the full mark', 'Gas smell on the dipstick', 'Weak cabin heat'],
    beforeYouBuy: 'Check the dipstick for overfilled or gas-smelling oil. A car from a warm climate or with highway miles is a safer bet.',
    vehicles: [v('Honda', 'CR-V', 2017, 2018), v('Honda', 'Civic', 2016, 2018)], displacements: [1.5],
    source: { label: 'WardsAuto', url: 'https://wardsauto.com/engines/honda-extends-warranty-address-15l-gas-oil-dilution-problem' },
  },
  {
    id: 'honda-vcm', component: 'Engine', severity: 'moderate', evidence: 'documented',
    title: 'V6 can burn oil and misfire',
    whatHappens: 'The cylinder-shutoff system can cause oil burning, fouled spark plugs and misfires. Honda settled a class action over it.',
    warningSigns: ['Misfire codes', 'Low oil between changes', 'Vibration at steady speed'],
    beforeYouBuy: 'Scan for misfire codes. Ask about spark plug, piston ring and timing belt history.',
    vehicles: [v('Honda', 'Accord', 2008, 2012), v('Honda', 'Odyssey', 2008, 2013), v('Honda', 'Pilot', 2009, 2013), v('Honda', ['Crosstour', 'Accord Crosstour'], 2010, 2013)], displacements: [3.5],
    source: { label: 'Autoblog', url: 'https://www.autoblog.com/2013/10/23/honda-settles-class-action-lawsuit-engines/' },
  },
  {
    id: 'toyota-2az', component: 'Engine', severity: 'moderate', evidence: 'documented',
    title: '2.4L engine can burn oil',
    whatHappens: 'Piston and ring design can cause heavy oil use. Toyota ran a warranty program that replaced them, which has now ended.',
    warningSigns: ['Low oil between changes', 'Blue smoke at startup'],
    beforeYouBuy: 'Check the dipstick and ask if the pistons and rings were replaced under Toyota’s program.',
    vehicles: [v('Toyota', 'Camry', 2007, 2009), v('Toyota', 'RAV4', 2006, 2008)], displacements: [2.4],
    source: { label: 'Toyota AZ engine (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Toyota_AZ_engine' },
  },
  {
    id: 'bmw-n20', component: 'Engine', severity: 'serious', evidence: 'documented',
    title: '2.0L turbo timing chain can fail',
    whatHappens: 'Plastic timing chain guides can become brittle and break, which can destroy the engine. BMW settled a class action over it.',
    warningSigns: ['Whine that rises with engine speed', 'Plastic bits in the oil pan', 'Rattle at startup'],
    beforeYouBuy: 'Ask for proof the timing chain and guides were replaced. Without it, budget for the job or walk away.',
    vehicles: [v('BMW', 'X1', 2012, 2015), v('BMW', 'X3', 2013, 2015), v('BMW', ['3 Series', '328i', '320i'], 2012, 2015), v('BMW', ['2 Series', '228i'], 2014, 2015), v('BMW', ['4 Series', '428i'], 2014, 2015), v('BMW', ['5 Series', '528i'], 2012, 2015), v('BMW', 'X4', 2015, 2015)], displacements: [2.0],
    source: { label: 'CarComplaints.com', url: 'https://carcomplaints.com/news/2020/bmw-timing-chain-lawsuit-settlement-reached.shtml' },
  },
  {
    id: 'mercedes-m271', component: 'Engine', severity: 'moderate', evidence: 'reported',
    title: '1.8L turbo timing chain and cam gear wear',
    whatHappens: 'Owners report stretched timing chains and worn camshaft gears.',
    warningSigns: ['Rattle for a few seconds on cold start', 'Camshaft position codes'],
    beforeYouBuy: 'Insist on a cold start and have a shop scan for camshaft codes.',
    vehicles: [v('Mercedes-Benz', ['C-Class', 'C250', 'C 250'], 2012, 2014)], displacements: [1.8],
    source: { label: 'CarComplaints.com owner reports', url: 'https://www.carcomplaints.com/Mercedes-Benz/C250/2012/engine/engine-3.shtml' },
  },
  {
    id: 'vw-ea888', component: 'Engine', severity: 'serious', evidence: 'documented',
    title: '2.0L turbo timing chain tensioner can fail',
    whatHappens: 'If the tensioner fails, the chain can jump and destroy the engine. Volkswagen settled a class action over it.',
    warningSigns: ['Rattle on cold start', 'Check-engine light for cam timing'],
    beforeYouBuy: 'Ask for proof the updated tensioner is installed.',
    vehicles: [v('Volkswagen', ['GTI', 'Golf GTI'], 2008, 2012), v('Volkswagen', ['Tiguan', 'Passat', 'Jetta', 'Eos'], 2008, 2012), v('Volkswagen', 'CC', 2009, 2013), v('Volkswagen', 'Beetle', 2012, 2012), v('Audi', ['A3', 'A4', 'A5', 'TT'], 2008, 2012), v('Audi', 'Q5', 2009, 2012), v('Audi', 'A6', 2010, 2012)], displacements: [2.0], turboOnly: true,
    source: { label: 'CarComplaints.com', url: 'https://www.carcomplaints.com/news/2016/volkswagen-timing-chain-tensioner-lawsuit.shtml' },
  },
  {
    id: 'pentastar-head', component: 'Engine', severity: 'moderate', evidence: 'documented',
    title: '3.6L V6 cylinder head can fail',
    whatHappens: 'The left cylinder head can fail on early 3.6L engines. Chrysler extended its warranty to 10 years or 150,000 miles, which has now expired on most cars.',
    warningSigns: ['Ticking', 'Misfire', 'Check-engine light'],
    beforeYouBuy: 'Scan for misfire codes and ask if the left cylinder head was replaced.',
    vehicles: [v('Chrysler', ['200', '300', 'Town & Country', 'Town and Country'], 2011, 2013), v('Dodge', ['Charger', 'Challenger', 'Durango', 'Grand Caravan', 'Journey', 'Avenger'], 2011, 2013), v('Jeep', 'Grand Cherokee', 2011, 2013), v('Jeep', 'Wrangler', 2012, 2013), v('Ram', '1500', 2013, 2013)], displacements: [3.6],
    source: { label: 'Left Lane News', url: 'https://leftlanenews.com/2014/06/16/chrysler-extends-pentastar-v6-warranty-over-cylinder-head-failure/' },
  },
  {
    id: 'zf-9speed', component: 'Transmission', severity: 'moderate', evidence: 'documented',
    title: '9-speed automatic shifts badly',
    whatHappens: 'Rough, delayed or sudden shifts. Chrysler settled a class action and extended the transmission warranty, which has now expired.',
    warningSigns: ['Hard or late shifts', 'Lurching at low speed', 'Dropping into neutral'],
    beforeYouBuy: 'Test drive from cold and in traffic. Ask if the transmission software was updated.',
    vehicles: [v('Jeep', 'Cherokee', 2014, 2015), v('Jeep', 'Renegade', 2015, 2015), v('Chrysler', '200', 2015, 2015)], automaticOnly: true,
    source: { label: 'CarComplaints.com', url: 'https://carcomplaints.com/news/2018/chrysler-9-speed-zf-9hp-transmission-lawsuit.shtml' },
  },
];
