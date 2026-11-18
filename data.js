'use strict';
// ============ the game's data: tanks, rarities, species, eggs, collectors ============

const RARITIES = {
  C: { name: 'commun',     color: '#9aa3b8', value: 45,   feed: 6,  hatch: 20 },
  R: { name: 'rare',       color: '#4fc3ff', value: 150,  feed: 9,  hatch: 45 },
  E: { name: 'épique',     color: '#c77dff', value: 450,  feed: 12, hatch: 90 },
  L: { name: 'légendaire', color: '#ffc94d', value: 1300, feed: 16, hatch: 150 },
  M: { name: 'mythique',   color: '#ff5fa2', value: 3800, feed: 20, hatch: 240 },
};
const RARITY_ORDER = ['C', 'R', 'E', 'L', 'M'];

const TANKS = {
  bocal:    { name: 'Bocal.txt',     desc: 'Un vieux bocal rond. Cosy, mais petit.',            cap: 4, color: '#8fd3ff' },
  terminal: { name: 'Cuve Terminal', desc: 'Écran phosphore vert, l’eau scintille comme un CRT.', cap: 6, color: '#5dff8a' },
  recif:    { name: 'Récif.sh',      desc: 'Coraux en caractères et sable chaud.',             cap: 6, color: '#ff8f6b' },
  abysse:   { name: 'Abysse.exe',    desc: 'Le noir total. Les poissons lumineux y brillent 2× plus.', cap: 6, color: '#7a6bff' },
};

// fish body plans. dors / anal = [start, end, length, rays, sweep] ; tl = tail length ; sp = tail spread
const SHAPES = {
  betta:  { L: .62, H: .19, dors: [.18, .62, .34, 9, .75],  anal: [.26, .66, .40, 11, .55], tail: 'fan',    tl: .58, sp: 1.15 },
  guppy:  { L: .50, H: .15, dors: [.25, .45, .14, 5, .6],   anal: [.35, .48, .10, 4, .5],   tail: 'fan',    tl: .55, sp: .95 },
  gold:   { L: .55, H: .24, dors: [.20, .50, .16, 6, .6],   anal: [.38, .52, .12, 4, .5],   tail: 'double', tl: .50, sp: 1.0 },
  angel:  { L: .50, H: .26, dors: [.15, .50, .50, 7, .9],   anal: [.20, .55, .55, 7, .8],   tail: 'fork',   tl: .35, sp: .85 },
  eel:    { L: 1.0, H: .065, dors: [.20, .95, .06, 30, .3], anal: [.50, .95, .05, 20, .3],  tail: 'ribbon', tl: .14, sp: .5, eel: 1 },
  puffer: { L: .60, H: .28, dors: [.45, .55, .08, 3, .4],   anal: [.45, .55, .07, 3, .4],   tail: 'round',  tl: .20, sp: .75, spikes: 1 },
  shark:  { L: .75, H: .13, dors: [.30, .42, .18, 4, .6],   anal: [.60, .66, .05, 2, .4],   tail: 'fork',   tl: .35, sp: .9, pointy: 1 },
  disc:   { L: .60, H: .30, dors: [.10, .55, .07, 12, .3],  anal: [.12, .55, .07, 12, .3],  tail: 'round',  tl: .18, sp: .8 },
  koi:    { L: .75, H: .14, dors: [.25, .60, .08, 10, .4],  anal: [.55, .65, .06, 4, .4],   tail: 'fan',    tl: .35, sp: .85, whisk: 1 },
  lion:   { L: .55, H: .17, dors: [.10, .55, .45, 13, .4],  anal: [.30, .55, .30, 8, .5],   tail: 'fan',    tl: .30, sp: .9, pecto: 1 },
  sun:    { L: .50, H: .38, dors: [.35, .48, .35, 5, .6],   anal: [.35, .48, .35, 5, .6],   tail: 'none',   tl: 0,   sp: 0 },
  angler: { L: .60, H: .20, dors: [.30, .55, .08, 6, .4],   anal: [.45, .60, .06, 4, .4],   tail: 'round',  tl: .22, sp: .8, lure: 1 },
  catfish: { L: .80, H: .13, dors: [.20, .35, .12, 4, .5],  anal: [.50, .80, .06, 12, .3],  tail: 'fork',   tl: .25, sp: .8, whisk: 1, flat: 1 },
  jelly:   { L: .50, H: .25, dors: [0, 0, 0, 0, 0],          anal: [0, 0, 0, 0, 0],           tail: 'none',   tl: 0,   sp: 0, jelly: 1 },
  axolotl: { L: .85, H: .11, dors: [.35, .85, .06, 20, .2],  anal: [.60, .85, .05, 10, .2],  tail: 'ribbon', tl: .18, sp: .5, gills: 1 },
  sword:   { L: .80, H: .12, dors: [.18, .32, .30, 5, .5],   anal: [.60, .66, .05, 2, .4],   tail: 'fork',   tl: .35, sp: 1, pointy: 1, sword: 1 },
  ray:     { L: .55, H: .07, dors: [.05, .50, .42, 14, .5],  anal: [.05, .50, .42, 14, .5],  tail: 'ribbon', tl: .50, sp: .12, wings: 1 },
};

// patterns: plain stripes bands spots koi gradient neon split matrix
// fx (built-in effect): gold rainbow holo glow void glitch plasma fire
// cs: character set for the body
const SPECIES = [
  // ---- commun
  { id: 'guppy-beta',    name: 'Guppy bzero', src: 'man 3',        r: 'C', shape: 'guppy',  h1: 28,  h2: 205, pat: 'gradient' },
  { id: 'goujon-hello',  name: 'Goujon isalpha', src: 'man 3',     r: 'C', shape: 'shark',  h1: 120, h2: 95,  pat: 'plain', small: 1 },
  { id: 'neon-local',    name: 'Néon isprint', src: 'man 3',         r: 'C', shape: 'guppy',  h1: 188, h2: 355, pat: 'neon' },
  { id: 'carpe-null',    name: 'Carpe memset', src: 'man 3',             r: 'C', shape: 'koi',    h1: 0,   h2: 8,   pat: 'koi', pale: 1 },
  { id: 'sardine-spag',  name: 'Sardine strncmp', src: 'man 3',      r: 'C', shape: 'shark',  h1: 210, h2: 200, pat: 'stripes', lowsat: 1 },
  { id: 'clown-log',     name: 'Poisson-Clown putchar', src: 'man 3', r: 'C', shape: 'gold', h1: 24, h2: 24,  pat: 'bands' },
  { id: 'tetra-typo',    name: 'Tétra toupper', src: 'man 3',             r: 'C', shape: 'guppy',  h1: 52,  h2: 40,  pat: 'split' },
  { id: 'platy-pixel',   name: 'Platy isdigit', src: 'man 3',            r: 'C', shape: 'guppy',  h1: 15,  h2: 50,  pat: 'checker' },
  { id: 'gourami-git',   name: 'Gourami memchr', src: 'man 3',       r: 'C', shape: 'disc',   h1: 200, h2: 330, pat: 'scales' },
  { id: 'cory-cache',    name: 'Corydoras calloc', src: 'man 3',        r: 'C', shape: 'catfish', h1: 35, h2: 25,  pat: 'spots', lowsat: 1 },
  { id: 'meduse-ping',   name: 'Mini-Méduse strnstr', src: 'man 3',       r: 'C', shape: 'jelly',  h1: 200, h2: 280, pat: 'plain', pale: 1 },
  { id: 'molly-todo',    name: 'Molly tolower', src: 'man 3',          r: 'C', shape: 'disc',   h1: 260, h2: 280, pat: 'spots', lowsat: 1 },
  { id: 'c-isalnum',     name: 'Guppy isalnum',          src: 'man 3', r: 'C', shape: 'guppy',  h1: 90,  h2: 150, pat: 'split' },
  { id: 'c-isascii',     name: 'Goujon isascii',         src: 'man 3', r: 'C', shape: 'shark',  h1: 30,  h2: 45,  pat: 'gradient', small: 1 },
  { id: 'c-strlcat',     name: 'Sardine strlcat',        src: 'man 3', r: 'C', shape: 'shark',  h1: 195, h2: 215, pat: 'stripes' },
  { id: 'c-memcmp',      name: 'Platy memcmp',           src: 'man 3', r: 'C', shape: 'guppy',  h1: 330, h2: 20,  pat: 'spots' },
  { id: 'c-strrchr',     name: 'Tétra strrchr',          src: 'man 3', r: 'C', shape: 'guppy',  h1: 165, h2: 200, pat: 'neon' },
  { id: 'c-atoi',        name: 'Molly atoi',             src: 'man 3', r: 'C', shape: 'disc',   h1: 15,  h2: 35,  pat: 'plain' },
  { id: 'c-usleep',      name: 'Corydoras usleep',       src: 'man 3', r: 'C', shape: 'catfish', h1: 230, h2: 250, pat: 'spots', lowsat: 1 },
  { id: 'c-gettime',     name: 'Néon gettimeofday',      src: 'man 2', r: 'C', shape: 'guppy',  h1: 280, h2: 190, pat: 'neon' },
  { id: 'c-access',      name: 'Carpe access',           src: 'man 2', r: 'C', shape: 'koi',    h1: 200, h2: 30,  pat: 'koi' },
  { id: 'c-unlink',      name: 'Poisson-Clown unlink',   src: 'man 2', r: 'C', shape: 'gold',   h1: 140, h2: 150, pat: 'bands' },
  { id: 'c-getenv',      name: 'Mini-Méduse getenv',     src: 'man 3', r: 'C', shape: 'jelly',  h1: 160, h2: 120, pat: 'plain', pale: 1 },
  { id: 'c-perror',      name: 'Gourami perror',         src: 'man 3', r: 'C', shape: 'disc',   h1: 350, h2: 10,  pat: 'stripes' },
  // ---- rare
  { id: 'betta-rec',     name: 'Betta ft_split', src: 'libft',         r: 'R', shape: 'betta',  h1: 318, h2: 235, pat: 'gradient' },
  { id: 'rouge-404',     name: 'Poisson-Rouge open', src: 'man 2',      r: 'R', shape: 'gold',   h1: 8,   h2: 30,  pat: 'plain' },
  { id: 'anguille-regex',name: 'Anguille ft_strjoin', src: 'libft',         r: 'R', shape: 'eel',    h1: 100, h2: 75,  pat: 'spots', cs: '.*+?[]^$' },
  { id: 'ange-indent',   name: 'Ange ft_strtrim', src: 'libft',       r: 'R', shape: 'angel',  h1: 220, h2: 45,  pat: 'stripes', lowsat: 1 },
  { id: 'globe-overflow',name: 'Poisson-Globe ft_itoa', src: 'libft', r: 'R', shape: 'puffer', h1: 48,  h2: 30,  pat: 'spots' },
  { id: 'discus-diff',   name: 'Discus strcmp', src: 'man 3',            r: 'R', shape: 'disc',   h1: 170, h2: 5,   pat: 'stripes', cs: '+-+-=' },
  { id: 'axolotl-404',   name: 'Axolotl dup2', src: 'man 2',      r: 'R', shape: 'axolotl', h1: 335, h2: 350, pat: 'plain', pale: 1 },
  { id: 'espadon-ssh',   name: 'Espadon pipe', src: 'man 2',            r: 'R', shape: 'sword',  h1: 210, h2: 195, pat: 'split' },
  { id: 'zebre-json',    name: 'Poisson-Zèbre close', src: 'man 2',     r: 'R', shape: 'guppy',  h1: 0,   h2: 0,   pat: 'zebra' },
  { id: 'meduse-lag',    name: 'Méduse waitpid', src: 'man 2',             r: 'R', shape: 'jelly',  h1: 300, h2: 190, pat: 'gradient', fx: 'glow' },
  { id: 'leopard-css',   name: 'Léopard kill', src: 'man 2',            r: 'R', shape: 'koi',    h1: 38,  h2: 20,  pat: 'leopard' },
  { id: 'guppy-cron',    name: 'Guppy ft_lstadd_back', src: 'libft bonus',             r: 'R', shape: 'guppy',  h1: 300, h2: 60,  pat: 'gradient' },
  { id: 'r-free',        name: 'Tétra free',             src: 'man 3', r: 'R', shape: 'guppy',  h1: 55,  h2: 0,   pat: 'checker' },
  { id: 'r-strdup',      name: 'Molly ft_strdup',        src: 'libft', r: 'R', shape: 'disc',   h1: 300, h2: 330, pat: 'gradient' },
  { id: 'r-lstmap',      name: 'Corydoras ft_lstmap',    src: 'libft bonus', r: 'R', shape: 'catfish', h1: 40, h2: 80, pat: 'leopard' },
  { id: 'r-sigaction',   name: 'Goujon sigaction',       src: 'man 2', r: 'R', shape: 'shark',  h1: 0,   h2: 15,  pat: 'split' },
  { id: 'r-readline',    name: 'Poisson-Clown readline', src: 'man 3', r: 'R', shape: 'gold',   h1: 200, h2: 60,  pat: 'bands' },
  { id: 'r-getcwd',      name: 'Anguille getcwd',        src: 'man 3', r: 'R', shape: 'eel',    h1: 0,   h2: 350, pat: 'neon', cs: '/~./' },
  // ---- épique
  { id: 'requin-sudo',   name: 'Requin malloc', src: 'man 3',            r: 'E', shape: 'shark',  h1: 215, h2: 220, pat: 'split', cs: '#$%&@' },
  { id: 'rascasse-merge',name: 'Rascasse push_swap', src: 'projet',r: 'E', shape: 'lion',   h1: 0,   h2: 30,  pat: 'stripes', cs: '<<<===>>>' },
  { id: 'betta-dalto',   name: 'Betta so_long', src: 'projet',        r: 'E', shape: 'betta',  h1: 160, h2: 40,  pat: 'gradient', wide: 1 },
  { id: 'koi-kernel',    name: 'Koï write', src: 'man 2',             r: 'E', shape: 'koi',    h1: 22,  h2: 0,   pat: 'koi' },
  { id: 'mole-lunaire',  name: 'Môle Born2beroot', src: 'projet',           r: 'E', shape: 'sun',    h1: 265, h2: 230, pat: 'spots', pale: 1 },
  { id: 'anguille-wifi', name: 'Anguille minitalk', src: 'projet', r: 'E', shape: 'eel',  h1: 55,  h2: 190, pat: 'neon', fx: 'glow' },
  { id: 'manta-cloud',   name: 'Manta NetPractice', src: 'projet',            r: 'E', shape: 'ray',    h1: 220, h2: 200, pat: 'split' },
  { id: 'axolotl-neon',  name: 'Axolotl pipex', src: 'projet',    r: 'E', shape: 'axolotl', h1: 190, h2: 320, pat: 'neon', fx: 'glow' },
  { id: 'ange-echecs',   name: 'Ange fract-ol', src: 'projet',        r: 'E', shape: 'angel',  h1: 0,   h2: 0,   pat: 'checker', lowsat: 1 },
  { id: 'guppy-galaxie', name: 'Guppy FdF', src: 'projet',      r: 'E', shape: 'guppy',  h1: 250, h2: 280, pat: 'galaxy' },
  { id: 'discus-sunset', name: 'Discus get_next_line', src: 'projet',   r: 'E', shape: 'disc',   h1: 10,  h2: 300, pat: 'sunset' },
  { id: 'ange-async',    name: 'Ange ft_printf', src: 'projet',       r: 'E', shape: 'angel',  h1: 195, h2: 330, pat: 'gradient' },
  { id: 'e-fork',        name: 'Requin fork',            src: 'man 2', r: 'E', shape: 'shark',  h1: 280, h2: 300, pat: 'split', cs: '<>' },
  { id: 'e-strlen',      name: 'Betta strlen',           src: 'man 3', r: 'E', shape: 'betta',  h1: 190, h2: 170, pat: 'gradient', wide: 1 },
  { id: 'e-printf',      name: 'Koï printf',             src: 'man 3', r: 'E', shape: 'koi',    h1: 330, h2: 45,  pat: 'koi', cs: '%sdcxp' },
  { id: 'e-execve',      name: 'Espadon execve',         src: 'man 2', r: 'E', shape: 'sword',  h1: 30,  h2: 350, pat: 'gradient' },
  { id: 'e-libft',       name: 'Méduse libft',           src: 'projet', r: 'E', shape: 'jelly', h1: 45,  h2: 90,  pat: 'sunset', fx: 'glow' },
  // ---- légendaire
  { id: 'dragon-bin',    name: 'Dragon Philosophers', src: 'projet',         r: 'L', shape: 'eel',    h1: 130, h2: 140, pat: 'matrix', cs: '01', fx: 'glow', big: 1 },
  { id: 'betta-or',      name: 'Betta cub3D', src: 'projet',  r: 'L', shape: 'betta',  h1: 45,  h2: 38,  pat: 'gradient', fx: 'gold' },
  { id: 'abyssal-seg',   name: 'Baudroie webserv', src: 'projet',       r: 'L', shape: 'angler', h1: 250, h2: 200, pat: 'plain', fx: 'void' },
  { id: 'globe-plasma',  name: 'Poisson-Plasma miniRT', src: 'projet',         r: 'L', shape: 'puffer', h1: 300, h2: 200, pat: 'gradient', fx: 'plasma' },
  { id: 'raie-unicode',  name: 'Raie ft_irc', src: 'projet',           r: 'L', shape: 'disc',   h1: 185, h2: 300, pat: 'spots', cs: 'αβγδλμπσφψω', fx: 'glow' },
  { id: 'kraken-docker', name: 'Kraken Inception', src: 'projet',   r: 'L', shape: 'jelly',  h1: 195, h2: 220, pat: 'gradient', fx: 'glow', big: 1 },
  { id: 'espadon-chrome',name: 'Espadon CPP Module 09', src: 'projet',r: 'L', shape: 'sword',  h1: 0,   h2: 0,   pat: 'plain', fx: 'chrome' },
  { id: 'manta-aurore',  name: 'Manta ft_containers', src: 'projet',   r: 'L', shape: 'ray',    h1: 140, h2: 280, pat: 'plain', fx: 'aurora' },
  { id: 'axolotl-lingot',name: 'Axolotl Exam Rank 06', src: 'exam',         r: 'L', shape: 'axolotl', h1: 45, h2: 40,  pat: 'plain', fx: 'gold' },
  { id: 'lion-root',     name: 'Rascasse Exam Rank 03', src: 'exam',          r: 'L', shape: 'lion',   h1: 0,   h2: 0,   pat: 'plain', fx: 'void' },
  // ---- mythique
  { id: 'leviathan-q',   name: 'Léviathan ft_transcendence', src: 'projet',    r: 'M', shape: 'eel',    h1: 0,   h2: 0,   pat: 'plain', fx: 'holo', big: 1 },
  { id: 'betta-arc',     name: 'Betta minishell', src: 'projet', r: 'M', shape: 'betta', h1: 0,  h2: 0,   pat: 'plain', fx: 'rainbow' },
  { id: 'phenix-prod',   name: 'Phénix Moulinette', src: 'légende de 42',      r: 'M', shape: 'angel',  h1: 20,  h2: 45,  pat: 'gradient', fx: 'fire' },
  { id: 'glitch-prim',   name: 'Glitch Norminette', src: 'légende de 42',      r: 'M', shape: 'koi',    h1: 0,   h2: 0,   pat: 'plain', fx: 'glitch' },
  { id: 'meduse-bigbang',name: 'Méduse Piscine', src: 'légende de 42',        r: 'M', shape: 'jelly',  h1: 250, h2: 300, pat: 'galaxy', fx: 'glow', big: 1 },
  { id: 'pixel-ancestral', name: 'Poisson Pixel -42', src: 'légende de 42', r: 'M', shape: 'gold', h1: 120, h2: 60, pat: 'gradient', fx: 'pixel' },
  { id: 'hydre-thread',  name: 'Hydre Common Core', src: 'légende de 42',      r: 'M', shape: 'ray',    h1: 0,   h2: 0,   pat: 'plain', fx: 'rainbow' },
  { id: 'singularite',   name: 'Singularité Blackhole', src: 'légende de 42',            r: 'M', shape: 'sun',    h1: 45,  h2: 280, pat: 'plain', fx: 'void', ring: 1 },
];
const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

// mutations: any fish can be born with one. value = price multiplier
const MUTATIONS = {
  dore:     { name: 'Doré',          value: 3,   chance: .03,  color: '#ffd34d' },
  albinos:  { name: 'Albinos',       value: 1.5, chance: .04,  color: '#ffffff' },
  melan:    { name: 'Mélanique',     value: 1.6, chance: .03,  color: '#8a8aa0' },
  lumi:     { name: 'Lumineux',      value: 2.5, chance: .025, color: '#8affff' },
  arc:      { name: 'Arc-en-ciel',   value: 5,   chance: .008, color: '#ff8af0' },
  holo:     { name: 'Holographique', value: 8,   chance: .003, color: '#c8b6ff' },
  chrome:   { name: 'Chrome',        value: 3.5, chance: .015, color: '#d9dde8' },
  neon:     { name: 'Néon',          value: 2.8, chance: .015, color: '#5dff8a' },
  fantome:  { name: 'Fantôme',       value: 2.2, chance: .02,  color: '#9fe8ff' },
  pixel:    { name: 'Pixel',         value: 2,   chance: .02,  color: '#ff9f43' },
  geant:    { name: 'Géant',         value: 2,   chance: .03,  color: '#ff6b6b' },
  galaxie:  { name: 'Galaxie',       value: 6,   chance: .006, color: '#a78bff' },
};
// a colour variant: same species, colours turned around the wheel
const ALT_CHANCE = .12;

// eggs sold in the pet shop. drop = chance of each rarity ; boost = mutation chances ×
const EGG_TIERS = [
  { id: 'e1', name: 'Pas-Encore-Compilé', price: 40,   drop: { C: 85, R: 14, E: 1 },          boost: 1 },
  { id: 'e2', name: 'Hotfix',             price: 130,  drop: { C: 30, R: 60, E: 9, L: 1 },     boost: 1.3 },
  { id: 'e3', name: 'Branche-Expé',       price: 380,  drop: { R: 40, E: 50, L: 9, M: 1 },     boost: 1.8 },
  { id: 'e4', name: 'Legacy Doré',        price: 1000, drop: { E: 45, L: 50, M: 5 },           boost: 2.5 },
  { id: 'e5', name: 'Zéro-Day',           price: 2800, drop: { L: 55, M: 45 },                 boost: 4 },
];
const EGG_WORDS = ['tacheté', 'qui ronronne', 'tiède', 'mal indenté', 'en boucle', 'minifié', 'sans tests', 'compressé', 'chiffré', 'vintage', 'encore chaud', 'qui clignote', 'déprécié', 'en cache', 'fragile', 'non signé', 'mystère'];

// collectors who buy fish. like(fish) returns a multiplier
const COLLECTORS = [
  { id: 'baron', name: '@ByteBaron', avatar: '[$_$]', line: 'Je ne paie bien que l’or et le légendaire.',
    like: (f, sp) => (f.mut === 'dore' || sp.fx === 'gold' ? 1.6 : 1) * ('LM'.includes(sp.r) ? 1.25 : .8) },
  { id: 'hexa', name: 'Mme Hexadécimale', avatar: '(0xF)', line: 'Ce qui brille dans le noir, et les gros spécimens.',
    like: (f, sp) => (f.mut === 'lumi' || sp.fx === 'glow' || sp.fx === 'void' ? 1.6 : .95) * (f.growth >= 1 ? 1.2 : .9) },
  { id: 'kernel', name: 'le_vieux_kernel', avatar: '{-_-}', line: 'J’achète tout. Même les bébés. Surtout les bébés.',
    like: (f) => f.growth < .4 ? 1.25 : .95 },
  { id: 'glitch', name: 'xX_Gl1tch_Xx', avatar: '<#@!>', line: 'arc-en-ciel, holo, glitch = je paie le DOUBLE. le reste bof',
    like: (f, sp) => (['arc', 'holo'].includes(f.mut) || ['rainbow', 'holo', 'glitch', 'plasma'].includes(sp.fx) ? 2 : .6) },
];

// what dirty water looks like: code that crashes
const BUGS = ['TypeError', 'undefined', 'NaN', 'segfault', '0xDEADBEEF', '}}};', 'null', '404', 'panic!', 'StackOverflow', 'rm -rf', '[object Object]', 'NullPointerException', 'EADDRINUSE', 'merge conflict', 'Uncaught', 'core dumped', '¿?', 'while(true)', 'ERR!', ';;;', 'deprecated', 'OOM', 'timeout'];
