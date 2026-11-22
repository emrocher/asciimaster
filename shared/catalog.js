// The whole card catalogue. The server only needs id / collection / rarity (to seed the database);
// the client uses everything to draw and describe the cards.
import c from './cards/c.js';
import man from './cards/man.js';
import unix from './cards/unix.js';
import p42 from './cards/p42.js';
import algo from './cards/algo.js';
import concept from './cards/concept.js';

// labels: what the generic fields mean for that collection
const DEV = { syntax: 'Syntaxe', args: 'Arguments', ret: 'Valeur de retour', ex: 'Exemple' };
export const COLLECTIONS = [
  { id: 'c', name: 'Fonctions C', short: 'libc', hue: 205, icon: '{}', blurb: 'La bibliothèque standard du C, de strlen à malloc.', labels: DEV, cards: c },
  { id: 'man', name: 'Man Pages', short: 'man', hue: 38, icon: '§', blurb: 'Appels système et pages du manuel : fork, pipe, execve…', labels: DEV, cards: man },
  { id: 'unix', name: 'Linux / Unix', short: 'shell', hue: 140, icon: '$_', blurb: 'Les commandes du terminal, de ls à sudo.', labels: { syntax: 'Utilisation', args: 'Options', ret: 'Code de sortie', ex: 'Exemple' }, cards: unix },
  { id: 'p42', name: 'Projets 42', short: '42', hue: 275, icon: '42', blurb: 'Le cursus, de la Piscine à ft_transcendence.', labels: { syntax: 'Lancement', args: 'Notions', ret: 'À rendre', ex: 'Aperçu' }, cards: p42 },
  { id: 'algo', name: 'Algorithmique', short: 'algo', hue: 330, icon: 'O(n)', blurb: 'Tris, recherches, graphes et grandes questions.', labels: { syntax: 'Complexité', args: 'Points clés', ret: 'Résultat', ex: 'Code' }, cards: algo },
  { id: 'concept', name: 'Concepts', short: 'concepts', hue: 172, icon: 'λ', blurb: 'Les idées derrière le code : mémoire, processus, réseau.', labels: { syntax: 'En bref', args: 'Mots-clés', ret: 'Résultat', ex: 'Exemple' }, cards: concept },
];

export const CARDS = COLLECTIONS.flatMap((col) => col.cards.map((card) => ({ ...card, col: col.id })));
export const CARD = Object.fromEntries(CARDS.map((card) => [card.id, card]));
export const COLLECTION = Object.fromEntries(COLLECTIONS.map((col) => [col.id, col]));
