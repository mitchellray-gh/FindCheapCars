const BASE = [
  'Ask for a cold start. Come early, and feel the hood before the seller starts it.',
  'Pull the dipstick. Low, milky or gritty oil is a reason to walk away.',
  'Look for leaks under the car and dried coolant around the engine.',
  'Drive at least 20 minutes, including the highway and stop-and-go traffic.',
  'Plug in a cheap code reader. Recently cleared codes can hide a problem.',
  'Match the VIN on the dash, door and title. The seller’s name should be on the title.',
  'Get a history report and ask for service records.',
  'Pay an independent mechanic to inspect it before you pay for the car.',
];

export default function BuyerChecklist({ extra = [] }: { extra?: string[] }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-white">Before you hand over money</h2>
      <ul className="mt-3 space-y-1">
        {[...extra, ...BASE].map((t, i) => (
          <li key={t}><label className="flex gap-3 py-1.5 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" className="peer mt-0.5 rounded bg-slate-800 border-slate-600 text-blue-600" />
            <span className="peer-checked:line-through peer-checked:text-slate-500">{i < extra.length && <strong className="text-white">This car: </strong>}{t}</span>
          </label></li>
        ))}
      </ul>
    </section>
  );
}
