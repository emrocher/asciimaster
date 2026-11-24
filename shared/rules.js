// Game rules shared by the server (source of truth, seeded into the database) and the client (display only).
// Change a value here and bump RULES_VERSION: the server re-seeds the rarities and boosters tables on its next start.
export const RULES_VERSION = 3;

// rank orders the rarities; sell = Octets given back by the quick sale
export const RARITIES = [
  { code: 'C', rank: 1, name: 'Commune', plural: 'Communes', sell: 1 },
  { code: 'U', rank: 2, name: 'Peu commune', plural: 'Peu communes', sell: 2 },
  { code: 'R', rank: 3, name: 'Rare', plural: 'Rares', sell: 4 },
  { code: 'E', rank: 4, name: 'Épique', plural: 'Épiques', sell: 7 },
  { code: 'L', rank: 5, name: 'Légendaire', plural: 'Légendaires', sell: 12 },
  { code: 'M', rank: 6, name: 'Mythique', plural: 'Mythiques', sell: 20 },
];
export const RARITY = Object.fromEntries(RARITIES.map((r) => [r.code, r]));

// chances for each card slot, in percent. min_rank: the last card is redrawn at that rarity or better
// if none of the others reached it (2 = at least one peu commune).
// Average quick-sale value of a Standard booster ≈ 8.9 Octets for 10 spent: reselling everything slowly loses money.
const STD = { C: 66, U: 22, R: 8.5, E: 2.6, L: 0.75, M: 0.15 };
const KERNEL = { C: 30, U: 34, R: 24, E: 8.5, L: 2.8, M: 0.7 };

export const BOOSTERS = [
  { id: 'std', name: 'Standard', price: 10, size: 5, collection: null, odds: STD, min_rank: 2, sort: 0,
    desc: '5 cartes de toutes les collections, dont au moins une peu commune.' },
  { id: 'c', name: 'libc', price: 12, size: 5, collection: 'c', odds: STD, min_rank: 2, sort: 1, desc: '5 fonctions C.' },
  { id: 'man', name: 'Man Pages', price: 12, size: 5, collection: 'man', odds: STD, min_rank: 2, sort: 2, desc: '5 pages du manuel : appels système et compagnie.' },
  { id: 'unix', name: 'Shell', price: 12, size: 5, collection: 'unix', odds: STD, min_rank: 2, sort: 3, desc: '5 commandes Linux / Unix.' },
  { id: 'p42', name: 'Cursus 42', price: 12, size: 5, collection: 'p42', odds: STD, min_rank: 2, sort: 4, desc: '5 projets de 42, de la Piscine à ft_transcendence.' },
  { id: 'algo', name: 'Algo', price: 12, size: 5, collection: 'algo', odds: STD, min_rank: 2, sort: 5, desc: '5 cartes d’algorithmique.' },
  { id: 'concept', name: 'Concepts', price: 12, size: 5, collection: 'concept', odds: STD, min_rank: 2, sort: 6, desc: '5 concepts informatiques.' },
  { id: 'kernel', name: 'Kernel', price: 40, size: 5, collection: null, odds: KERNEL, min_rank: 3, sort: 9,
    desc: 'Une rare garantie, et trois fois plus de chances de tomber sur une épique, une légendaire ou une mythique.' },
];

export const START_OCTETS = 10;
// free booster of the day: one per calendar day (Paris) if you come by; missed days are lost, nothing piles up.
// Which booster it is gets drawn on the server with these weights.
export const FREE_PACK = { std: 34, c: 9, man: 9, unix: 9, p42: 9, algo: 9, concept: 9, kernel: 3 };
// daily reward by day of the streak (day 8 starts again at the beginning)
export const DAILY = [3, 3, 4, 4, 5, 5, 8];
// rewarded ads: watch `seconds`, get the next reward of the cycle (3 + 3 + 4 = one Standard booster).
// perDay caps the ads per day (Paris time), cooldown = seconds between two ads.
export const ADS = { seconds: 15, minSeconds: 5, rewards: [3, 3, 4], perDay: 9, cooldown: 20 };
// real rewarded ads: Google AdSense "H5 Games Ads" (Ad Placement API). Put the publisher id here (ca-pub-…) once the
// AdSense account is approved; empty = only the house ads. Network ads can be shorter than 15 s, hence minSeconds.
export const AD_NETWORK = { client: '' };
export const XP = { booster: 10, newCard: 4, daily: 5 };
export const levelOf = (xp) => Math.floor(Math.sqrt((+xp || 0) / 40)) + 1;
export const xpFor = (lvl) => 40 * (lvl - 1) ** 2;
