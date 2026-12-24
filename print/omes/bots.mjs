// מאמן את שחקני המחשב של "בעגלה" אונליין ושומר טבלה: לכל גודל שולחן ולכל תחנה, משקל לכל קלף 1 עד 7.
// הרצה: node print/omes/bots.mjs [hard]   (פחות מדקה). hard: הטבלה של הרמה האתגרית
import fs from 'node:fs';
import path from 'node:path';
import { train } from './sim.mjs';
import { LIFTS } from './logic.mjs';
import { STATIONS } from '../mefanim/deck.mjs';
const hard = process.argv[2] === 'hard', limits = LIFTS.map((l, i) => (hard ? STATIONS[i].hard : l)), T = {};
for (const n of [3, 4, 5, 6]) T[n] = train(n, limits.map(l => l[n]), 250000).table.map(r => r.map(x => Math.max(1, Math.round(x * 1000))));
fs.writeFileSync(path.join(import.meta.dirname, `../../lib/lab/mefanim-bots${hard ? '-hard' : ''}.js`), `// נוצר על ידי print/omes/bots.mjs${hard ? ' hard' : ''}, לא לערוך ביד. [שחקנים][תחנה][קלף 1 עד 7] = משקל הבחירה\nmodule.exports = {\n${Object.entries(T).map(([n, t]) => `  ${n}: [${t.map(r => `[${r}]`).join(', ')}],`).join('\n')}\n};\n`);
