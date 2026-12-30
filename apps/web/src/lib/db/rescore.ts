import { initDatabase } from './client';
import { rescoreAll } from './score-service';

/** Recalculate every score, for example after editing the known-issue list. Run with: npm run rescore */
initDatabase()
  .then(rescoreAll)
  .then((n) => { console.log(`Rescored ${n} listings.`); process.exit(0); })
  .catch((err) => { console.error('Rescore failed:', err); process.exit(1); });
