// רשימת המשחקים ליחיד. משחק חדש = view.js בתיקייה משלו + שורה כאן.
import tribes from './games/tribes/view.js';
import archive from './games/archive/view.js';
import chain from './games/chain/view.js';
import mountain from './games/mountain/view.js';
import desert from './games/desert/view.js';
import mishkan from './games/mishkan/view.js';
import year from './games/year/view.js';
import roads from './games/roads/view.js';
export const GAMES = [tribes, archive, chain, mountain, desert, mishkan, year, roads];
export const byId = id => GAMES.find(g => g.id === id);
