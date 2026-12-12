// Fabrique lib/jeunesse-listes.js : héros, sagas et titres tout-petits, choisis à la main puis contrôlés chez TMDB.
// À relancer après avoir modifié une liste :  TMDB=<jeton de lecture> node outils/fabriquer-listes.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';

const T = async (p, q = {}) => {
  const r = await fetch(`https://api.themoviedb.org/3${p}?${new URLSearchParams({ language: 'fr-FR', ...q })}`, { headers: { Authorization: `Bearer ${process.env.TMDB}` } });
  if (!r.ok) throw new Error(`${p} ${r.status}`);
  return r.json();
};

// Séries sans classification (ou mal classées) connues comme sans risque : [âge à partir duquel les montrer, ids]
const SURS = [
  [0, [121720, 65136, 65984, 15886, 14525, 57662, 6162, 103933, 102725, 65902, 91955, 84328, 118368, 21144, 79655, 79888, 84324, 84044, 136697, 83892, 13246, 71557, 251360, 4403, 41421, 133058, 123591]],
  [7, [13781, 49289, 74125, 9690, 65392, 66762, 65141, 14710, 102082, 90039, 96851, 17546, 5065, 6080, 101652, 98824, 64418, 73945, 104410, 82140]],
  [10, [66610, 140]],
];
// Classés tous publics mais trop durs pour les petits : films [âge, ids]
const DURS = [
  [7, [11704, 10957, 3933, 77174, 14836, 9297, 62214, 9479, 129, 313297, 170687]],
  [10, [11837]],
];
// [nom, séries, sagas, films]
const HEROS = [
  ['Pat’ Patrouille', [57532], [893731]], ['Bluey', [82728, 256953]], ['Peppa Pig', [12225, 222995]], ['Miraculous', [65334], [1241422]],
  ['Pyjamasques', [65417, 224022]], ['Mickey', [3934, 127633, 232869]], ['Spidey', [127635]], ['Gabby', [111474]], ['Masha et Michka', [46080]],
  ['Dora', [79]], ['Bob l’éponge', [387], [275402]], ['Pokémon', [60572, 220150], [34055]], ['Totally Spies', [2808]], ['Oggy', [2777]],
  ['Les Sisters', [74974]], ['Scooby-Doo', [926, 652]], ['Les Schtroumpfs', [123591, 5687], [134897, 125577]], ['Grizzy', [74415]],
  ['Winnie l’ourson', [2005], [], [250480, 51162, 16394]], ['Paddington', [96650], [488924]], ['Ninjago', [212989, 38693]],
  ['Alvin', [64572], [167613]], ['Shaun le mouton', [3902], [899158]], ['My Little Pony', [33765]],
];
const SAGAS = [
  ['Toy Story', 10194], ['La Reine des neiges', 386382], ['Cars', 87118], ['Moi, moche et méchant', 86066], ['Les Minions', 544669], ['Shrek', 2150],
  ['Dragons', 89137], ['L’Âge de glace', 8354], ['Madagascar', 14740], ['Kung Fu Panda', 77816], ['Vaiana', 1241984], ['Le Roi lion', 94032],
  ['Vice-Versa', 1022790], ['Les Indestructibles', 468222], ['Nemo et Dory', 137697], ['Monstres & Cie', 137696], ['Zootopie', 1084247], ['Super Mario', 1434561],
  ['Sonic', 720879], ['Comme des bêtes', 427084], ['Tous en scène', 544670], ['Les Trolls', 489724], ['Baby Boss', 519457], ['Les Croods', 464577],
  ['Hôtel Transylvanie', 185103], ['Les Mondes de Ralph', 404825], ['Kirikou', 338416], ['Astérix (dessins animés)', 94039], ['Le Petit Nicolas', 303872],
  ['Arthur et les Minimoys', 85817], ['Maman, j’ai raté l’avion', 9888], ['Harry Potter', 1241],
];
const PETITS = {
  series: [57532, 82728, 12225, 65417, 3934, 46080, 63775, 57060, 136697, 13246, 71557, 84508, 5200, 4403, 79888, 69926, 41421, 121720, 2437, 37472, 71026, 61194, 74280, 33793, 1458, 3218, 61740, 19889, 153941, 10938, 2304, 111474, 74623, 69501, 40050, 46262, 79, 127635, 9262, 2005, 96650, 118368, 6162, 65984],
  movie: [8392, 12429, 28118, 81684, 250480, 16394, 51162, 675445, 374251, 126319, 681985, 570701, 779611, 152581, 494603, 453191, 655424, 912802, 422803, 10112],
};

// Les classifications à la main doivent être en place avant de charger la règle d'âge
const FICHIER = new URL('../lib/jeunesse-listes.js', import.meta.url);
const plat = (l) => JSON.stringify(Object.fromEntries(l.flatMap(([a, ids]) => ids.map((i) => [i, a]))));
const line = (l) => l.map((x) => `  ${JSON.stringify(x)},`).join('\n');
const ecrire = (heros, sagas) => fs.writeFileSync(FICHIER, `// Listes choisies à la main pour Jeunesse FR. Fichier fabriqué par outils/fabriquer-listes.mjs : modifier là-bas.
// Séries sans classification utilisable, vérifiées à la main : { id: âge }
const SURS = ${plat(SURS)};
// Films classés tous publics mais trop durs avant cet âge : { id: âge }
const DURS = ${plat(DURS)};
// n nom, s séries, c sagas, f films, a plus petit âge (7, 10, 12, 16) où il y a quelque chose à montrer, i image
const HEROS = [
${line(heros)}
];
const SAGAS = [
${line(sagas)}
];
// Mode tout-petits : rien d'autre que ces titres
const PETITS = ${JSON.stringify(PETITS)};

module.exports = { SURS, DURS, HEROS, SAGAS, PETITS };
`);
ecrire([], []);

const { isKidSafe } = createRequire(import.meta.url)('../lib/jeunesse.js');
const AGES = [7, 10, 12, 16];
const film = (id) => T(`/movie/${id}`, { append_to_response: 'release_dates' });
const serie = (id) => T(`/tv/${id}`, { append_to_response: 'content_ratings' });
const firstAge = (list, type) => AGES.find((a) => list.some((d) => isKidSafe(d, a, type)));
const used = new Set();
const image = (...ds) => {
  const d = ds.find((x) => x?.backdrop_path && !used.has(x.backdrop_path)) || ds.find((x) => x?.backdrop_path);
  if (d) used.add(d.backdrop_path);
  return d?.backdrop_path || null;
};

const heros = [];
for (const [n, s, c = [], f = []] of HEROS) {
  const ds = await Promise.all(s.map(serie));
  const a = firstAge(ds, 'series');
  console.log('héros', n, '| dès', a, '|', ds.map((d) => `${d.id} ${d.name}`).join(', '));
  heros.push({ n, s, c, f, a, i: image(...ds) });
}
const sagas = [];
for (const [n, c] of SAGAS) {
  const d = await T(`/collection/${c}`);
  const films = await Promise.all(d.parts.map((x) => film(x.id)));
  const a = firstAge(films, 'movie');
  console.log('saga', n, '|', d.name, '| dès', a, '|', AGES.map((x) => `<${x}: ${films.filter((y) => isKidSafe(y, x, 'movie')).length}/${films.length}`).join(' '));
  sagas.push({ n, c, a, i: image(d, ...films) });
}
for (const id of PETITS.series) { const d = await serie(id); console.log('petits série', id, d.name, isKidSafe(d, 7, 'series') ? '' : '  <<< non classée « tous publics »'); }
for (const id of PETITS.movie) { const d = await film(id); console.log('petits film', id, d.title, isKidSafe(d, 7, 'movie') ? '' : '  <<< non classé « tous publics »'); }
ecrire(heros, sagas);
