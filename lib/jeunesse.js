// Addon « Jeunesse FR » : rangées, recherche et fiches en français, filtrées par âge.
// Règle stricte : un titre n'est montré que s'il a une classification (française, sinon américaine) strictement
// sous l'âge choisi, et n'est pas de l'horreur. Un titre sans classification est rejeté, sauf ceux vérifiés à la main (SURS).
// Config dans le lien : base64url de { t: jeton TMDB de la personne, … }. Rien n'est gardé.
//   a : âge fixe (7, 10, 12 ou 16)   ou   n : année de naissance (le filtre suit l'âge)   ou   p: 1 : tout-petits (liste à la main)
//   b : titres bloqués, o : titres autorisés par le parent (« m123 » film, « s456 » série, numéros TMDB)
//   l: 1 : version légère (une catégorie ajoutée au compte d'un adulte : quelques rangées, sans recherche)
const { SURS, DURS, HEROS, SAGAS, PETITS } = require('./jeunesse-listes.js');

const ID = 'fr.bootstrapper.jeunesse';
const AGES = [7, 10, 12, 16];
// Genres exclus : horreur toujours ; guerre jusqu'à 12 ans (films : 10752, séries : 10768)
const banned = (type, age) => [type === 'movie' ? 27 : null, age <= 12 ? (type === 'movie' ? 10752 : 10768) : null].filter(Boolean);

// Âge à partir duquel chaque classification est permise
const AGE = {
  FR: { U: 0, TP: 0, 10: 10, 12: 12, 16: 16, 18: 18, '-10': 10, '-12': 12, '-16': 16, '-18': 18 },
  // PG = « accord parental », pas un âge : compté tous publics (sinon La Reine des neiges ou Coco disparaissent en moins de 7 ans)
  US: { G: 0, PG: 0, 'PG-13': 13, R: 17, 'NC-17': 18, 'TV-Y': 0, 'TV-Y7': 7, 'TV-G': 0, 'TV-PG': 10, 'TV-14': 14, 'TV-MA': 17 },
};
// Listes TMDB : classifications permises pour un âge (TMDB écarte d'office les titres non classés)
const allowedCerts = (country, age) => Object.entries(AGE[country]).filter(([c, a]) => a < age && !c.startsWith('-')).map(([c]) => c);

// Classification retenue : la plus sévère des françaises et américaines (Avengers : « TP » en France, PG-13 aux USA) ; null = non classé
function rating(list) {
  const ages = list.filter((x) => AGE[x.c] && x.r in AGE[x.c]).map((x) => AGE[x.c][x.r]);
  return ages.length ? Math.max(...ages) : null;
}
const certsOf = (d) => (d.release_dates
  ? d.release_dates.results.flatMap((r) => r.release_dates.map((x) => ({ c: r.iso_3166_1, r: x.certification.trim() })))
  : (d.content_ratings?.results || []).map((x) => ({ c: x.iso_3166_1, r: x.rating.trim() }))).filter((x) => x.r);
const isKidSafe = (d, age, type) => {
  const certs = certsOf(d);
  const genres = (d.genres || []).map((g) => g.id);
  if (banned(type, age).some((g) => genres.includes(g))) return false;
  if (type !== 'movie' && d.id in SURS) return SURS[d.id] < age;
  if (type === 'movie' && DURS[d.id] >= age) return false;
  const r = rating(certs);
  if (r === null || r >= age) return false;
  if (age > 7) return true;
  // Avant 7 ans, « tous publics » ne suffit pas (Harry Potter l'est) : seulement du dessin animé ou du film pour la famille,
  // et les deux à la fois quand les Américains conseillent l'accord des parents (PG)
  const anime = genres.includes(16);
  const famille = genres.includes(10751) || genres.includes(10762);
  return type === 'movie' && certs.some((c) => c.c === 'US' && c.r === 'PG') ? anime && famille : anime || famille;
};

const FILM_GENRES = [['Dessins animés', 16], ['Aventure', 12], ['Comédie', 35], ['Fantastique', 14], ['Famille', 10751], ['Musique', 10402], ['Documentaire', 99]];
const SERIE_GENRES = [['Dessins animés', 16], ['Pour les petits', 10762], ['Comédie', 35], ['Aventure', 10759], ['Fantastique', 10765], ['Documentaire', 99]];
// [nom, id TMDB, vignette dans public/tuiles/ (logo en blanc sur dégradé, faites à partir des logos TMDB)]
const STUDIOS = [['Disney', 2, 'disney'], ['Pixar', 3, 'pixar'], ['DreamWorks', 521, 'dreamworks'], ['Illumination', 6704, 'illumination'], ['Studio Ghibli', 10342, 'ghibli'], ['Aardman', 297, 'aardman'], ['Sony Animation', 2251, 'sony-animation'], ['Blue Sky', 9383, 'blue-sky'], ['Laika', 11537, 'laika', null, 10]];
// 4e valeur : chaîne française ; ses séries sont peu classées aux USA et TF1 ou M6 ne sont pas réservées aux enfants,
// donc pas de filtre américain dans la demande, mais seulement les genres enfants
const CHAINES = [['Gulli', 2638, 'gulli', true], ['Okoo (France TV)', '249|255|511|361', 'okoo', true], ['TF1', 290, 'tf1', true], ['M6', 712, 'm6', true], ['Disney Channel', 54, 'disney-channel'], ['Disney Junior', 281, 'disney-junior'], ['Nickelodeon', 13, 'nickelodeon'], ['Cartoon Network', 56, 'cartoon-network']];
const today = () => new Date().toISOString().slice(0, 10);
// Noël : rangée remplie du 1er décembre au 6 janvier, vide le reste de l'année
const isNoel = (d = new Date()) => d.getUTCMonth() === 11 || (d.getUTCMonth() === 0 && d.getUTCDate() <= 6);
// Surprise du jour : une page au hasard, la même toute la journée pour tout le monde
const pageDuJour = (max, jour = today()) => ([...jour].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % max) + 1;

// Choix d'un héros ou d'une saga ; 5e valeur : âge où il y a quelque chose à montrer
const choix = (x) => [x.n, null, null, null, x.a];

// Rangées : [id, type, nom, réglage TMDB, choix « genre » (null = aucun), choix obligatoire, particularités]
// Particularités : libre = pas de filtre de classification dans la demande à TMDB (chaque titre est revérifié de toute façon) ;
// liste = numéros choisis à la main ; saison = remplie seulement si vrai ; unePage = pas de suite ; leger = gardée dans la version légère
const CATALOGS = [
  ['jeunesse-heros', 'series', 'Héros', null, HEROS.map(choix), false, { liste: 'heros', leger: true }],
  ['jeunesse-noel', 'movie', 'Films de Noël', { with_genres: '16|10751', with_keywords: '207317', sort_by: 'popularity.desc', 'vote_count.gte': 50 }, null, false, { saison: isNoel, leger: true }],
  ['jeunesse-films', 'movie', 'Films pour enfants', { with_genres: '16|10751', sort_by: 'popularity.desc' }, FILM_GENRES, false, { leger: true }],
  ['jeunesse-series', 'series', 'Séries pour enfants', { with_genres: '10762|16', sort_by: 'popularity.desc' }, SERIE_GENRES, false, { leger: true }],
  ['jeunesse-surprise', 'movie', 'Surprise du jour', { with_genres: '16|10751', sort_by: 'popularity.desc', 'vote_count.gte': 150 }, null, false, { unePage: true }],
  ['jeunesse-series-fr', 'series', 'Dessins animés français', { with_genres: '10762|16', with_origin_country: 'FR', sort_by: 'popularity.desc' }, null, false, { libre: true }],
  ['jeunesse-courts', 'movie', 'Films courts (moins d’1 h 15)', { with_genres: '16', 'with_runtime.gte': 20, 'with_runtime.lte': 75, sort_by: 'popularity.desc', 'vote_count.gte': 30 }],
  ['jeunesse-series-courtes', 'series', 'Petits épisodes (moins de 13 min)', { with_genres: '10762|16', 'with_runtime.gte': 1, 'with_runtime.lte': 13, sort_by: 'popularity.desc' }],
  ['jeunesse-films-nouveaux', 'movie', 'Nouveaux films', () => ({ with_genres: '16|10751', sort_by: 'primary_release_date.desc', 'primary_release_date.lte': today(), 'vote_count.gte': 20 })],
  ['jeunesse-series-nouvelles', 'series', 'Nouvelles séries', () => ({ with_genres: '10762|16', sort_by: 'first_air_date.desc', 'first_air_date.lte': today(), 'vote_count.gte': 10 })],
  ['jeunesse-famille', 'movie', 'Soirée en famille', { with_genres: '10751', sort_by: 'popularity.desc', 'vote_count.gte': 3000, 'vote_average.gte': 7 }],
  ['jeunesse-films-cultes', 'movie', 'Les grands classiques', { with_genres: '16|10751', sort_by: 'vote_average.desc', 'vote_count.gte': 1500 }],
  ['jeunesse-sagas', 'movie', 'Sagas', null, SAGAS.map(choix), true, { liste: 'sagas' }],
  ['jeunesse-heros-films', 'movie', 'Films des héros', null, HEROS.filter((h) => h.c.length || h.f.length).map(choix), true, { liste: 'heros' }],
  ['jeunesse-studios', 'movie', 'Studios', { sort_by: 'popularity.desc' }, STUDIOS, true],
  ['jeunesse-chaines', 'series', 'Chaînes', { sort_by: 'popularity.desc' }, CHAINES, true],
];
// Rangées à part : tout-petits (seules affichées dans ce mode) et titres autorisés par le parent
const CAT_PETITS = [
  ['jeunesse-petits-series', 'series', 'Mes dessins animés', null, null, false, { liste: 'petits' }],
  ['jeunesse-petits-films', 'movie', 'Mes films', null, null, false, { liste: 'petits' }],
];
const CAT_PARENTS = [
  ['jeunesse-parents-films', 'movie', 'Films choisis par tes parents', null, null, false, { liste: 'parents' }],
  ['jeunesse-parents-series', 'series', 'Séries choisies par tes parents', null, null, false, { liste: 'parents' }],
];
const lettre = (type) => (type === 'movie' ? 'm' : 's');
const key = (type, id) => `${lettre(type)}${id}`;
const catalogsOf = (cfg) => [
  ...CAT_PARENTS.filter(([, type]) => [...cfg.o].some((k) => k[0] === lettre(type))),
  ...(cfg.p ? CAT_PETITS : cfg.l ? CATALOGS.filter((c) => c[6]?.leger) : CATALOGS),
];

// Âge → filtre. L'année seule ne dit pas si l'anniversaire est passé : on compte l'âge que l'enfant a à coup sûr,
// le filtre s'ouvre donc le 1er janvier qui suit ses 7, 10 et 12 ans (même calcul dans public/enfant.js)
function filterFor(birthYear, now = new Date()) {
  const sure = now.getUTCFullYear() - birthYear - 1;
  return AGES.find((a) => sure < a) || 16;
}
const MAX_TITRES = 40;
const titres = (list) => new Set((Array.isArray(list) ? list : []).filter((x) => /^[ms]\d{1,8}$/.test(x)).slice(0, MAX_TITRES));
function readConfig(text) {
  try {
    const c = JSON.parse(Buffer.from(text, 'base64url').toString('utf8'));
    if (typeof c.t !== 'string' || !/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(c.t)) return null;
    const year = new Date().getUTCFullYear();
    const a = c.p ? 7 : Number.isInteger(c.n) && c.n > year - 25 && c.n <= year ? filterFor(c.n) : c.a;
    if (!AGES.includes(a)) return null;
    return { t: c.t, a, p: !!c.p, l: !!c.l, b: titres(c.b), o: titres(c.o) };
  } catch {
    return null;
  }
}

function manifest(cfg) {
  const search = (type) => ({ id: 'jeunesse-recherche', type, name: 'Jeunesse FR', extra: [{ name: 'search', isRequired: true }] });
  return {
    id: ID,
    version: '2.0.0',
    name: 'Jeunesse FR',
    description: 'Films et séries pour enfants, en français, filtrés par âge (classification officielle ; titres non classés et horreur exclus).',
    logo: 'https://fr-bootstrapper.pages.dev/icon-512-fusee.png',
    resources: ['catalog', 'meta'],
    types: ['movie', 'series'],
    idPrefixes: ['tt', 'tmdb:'],
    catalogs: [
      ...catalogsOf(cfg).map(([id, type, name, , genres, required]) => ({
        id, type, name,
        extra: [...(genres ? [{ name: 'genre', options: genres.filter(([, , , , age]) => !age || age <= cfg.a).map(([n]) => n), isRequired: !!required }] : []), { name: 'skip' }],
      })),
      // Tout-petits : pas de recherche. Version légère : la recherche de l'adulte reste seule
      ...(cfg.p || cfg.l ? [] : [search('movie'), search('series')]),
    ],
    behaviorHints: { configurable: true, configurationRequired: false },
  };
}

const img = (p, size = 'w500') => (p ? `https://image.tmdb.org/t/p/${size}${p}` : undefined);
const kind = (type) => (type === 'movie' ? 'movie' : 'tv');

// Petite fiche pour une rangée (l'id tt arrive avec la fiche complète, demandée à l'ouverture)
const preview = (x, type) => ({
  id: `tmdb:${x.id}`, type, name: x.title || x.name, poster: img(x.poster_path), background: img(x.backdrop_path, 'w1280'),
  description: x.overview, releaseInfo: (x.release_date || x.first_air_date || '').slice(0, 4),
});

function discoverParams(cat, age, genre) {
  const [, type, , base, genres, , plus = {}] = cat;
  const p = { ...(typeof base === 'function' ? base() : base), include_adult: 'false', ...(banned(type, age).length && { without_genres: banned(type, age).join(',') }) };
  const pick = genre && genres?.find(([n]) => n === genre);
  const french = cat[0] === 'jeunesse-chaines' && pick?.[3];
  if (!plus.libre && !french) {
    if (type === 'movie') Object.assign(p, { certification_country: 'FR', certification: allowedCerts('FR', age).join('|') });
    else Object.assign(p, { certification_country: 'US', certification: allowedCerts('US', age).filter((c) => c.startsWith('TV')).join('|') });
  }
  if (pick) {
    if (cat[0] === 'jeunesse-studios') p.with_companies = String(pick[1]);
    else if (cat[0] === 'jeunesse-chaines') Object.assign(p, { with_networks: String(pick[1]), ...(french && { with_genres: '10762|16' }) });
    // Le genre s'ajoute au filtre enfant (Famille / Pour les petits) au lieu de le remplacer : sinon « Documentaire » = tous les documentaires
    else {
      const kid = type === 'movie' ? 10751 : 10762;
      p.with_genres = pick[1] === kid ? String(kid) : `${pick[1]},${kid}`;
    }
  }
  return p;
}

// Petite fabrique d'appels TMDB avec le jeton de la personne
const tmdbClient = (token, fetchImpl = fetch) => async (path, params = {}) => {
  const q = new URLSearchParams({ language: 'fr-FR', ...params });
  const r = await fetchImpl(`https://api.themoviedb.org/3${path}?${q}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`TMDB ${r.status}`);
  return r.json();
};

// Les listes TMDB gardent un titre dès qu'UNE de ses classifications passe : chaque titre est donc revérifié (un appel par titre)
const details = async (T, type, ids) => (await Promise.all(ids.map((id) => T(`/${kind(type)}/${id}`, {
  append_to_response: type === 'movie' ? 'release_dates' : 'content_ratings',
}).catch(() => null)))).filter(Boolean);
const safeOnly = async (T, age, type, list) => (await details(T, type, list.map((x) => x.id))).filter((d) => isKidSafe(d, age, type));

const LOT = 20; // titres par lot, comme une page TMDB
// Numéros des listes choisies à la main
async function handPicked(T, cfg, cat, genre) {
  const [, type, , , , , { liste }] = cat;
  if (liste === 'petits') return PETITS[type];
  if (liste === 'parents') return [...cfg.o].filter((k) => k[0] === lettre(type)).map((k) => +k.slice(1));
  const parts = async (ids) => (await Promise.all(ids.map((c) => T(`/collection/${c}`)))).flatMap((c) => c.parts || [])
    .sort((x, y) => (x.release_date || '9').localeCompare(y.release_date || '9')).map((x) => x.id);
  if (liste === 'sagas') return parts(SAGAS.filter((x) => x.n === genre).map((x) => x.c));
  const heros = HEROS.filter((h) => !genre || h.n === genre);
  if (type === 'movie') return [...new Set(heros.flatMap((h) => h.f).concat(await parts(heros.flatMap((h) => h.c))))];
  return heros.flatMap((h) => (genre ? h.s : h.s.slice(0, 1))); // sans choix : une vignette par héros
}

// Un lot d'une rangée : { items: titres permis, last: plus rien après }
async function lot(T, cfg, cat, genre, n) {
  const [, type, , , , , plus = {}] = cat;
  if (plus.liste) {
    const ids = await handPicked(T, cfg, cat, genre);
    const part = await details(T, type, ids.slice((n - 1) * LOT, n * LOT));
    // Tout-petits et parents : déjà choisis par quelqu'un, pas de classification exigée
    const trusted = plus.liste === 'petits' || plus.liste === 'parents';
    return { items: part.filter((d) => trusted || isKidSafe(d, cfg.a, type)).map((d) => preview(d, type)), last: n * LOT >= ids.length };
  }
  const ask = (page) => T(`/discover/${kind(type)}`, { ...discoverParams(cat, cfg.a, genre), page: String(page) });
  let d = await ask(plus.unePage ? pageDuJour(10) : n);
  if (plus.unePage && !d.results?.length) d = await ask(1); // moins de 10 pages à cet âge
  // Titre resté en japonais, chinois, russe, arabe… = jamais sorti en français
  const items = (await safeOnly(T, cfg.a, type, d.results || [])).map((x) => preview(x, type)).filter((m) => !/[\u0400-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(m.name));
  return { items, last: !!plus.unePage || n >= Math.min(d.total_pages || 1, 50) };
}

async function catalog(T, cfg, type, id, extra, memo) {
  const keep = (list) => list.filter((m) => !cfg.b.has(key(type, m.id.slice(5))));
  if (id === 'jeunesse-recherche') {
    if (!extra.search || cfg.p || cfg.l) return { metas: [] };
    const q = extra.search.trim().toLowerCase();
    const s = await memo(`recherche/age-${cfg.a}/${type}/${encodeURIComponent(q)}`, 21600, async () => {
      const found = (await T(`/search/${kind(type)}`, { query: q, include_adult: 'false' })).results || [];
      const safe = new Set((await safeOnly(T, cfg.a, type, found)).map((d) => d.id));
      return found.map((d) => ({ ok: safe.has(d.id), m: preview(d, type) }));
    });
    return { metas: keep(s.filter((x) => x.ok || cfg.o.has(key(type, x.m.id.slice(5)))).map((x) => x.m)) };
  }
  const cat = catalogsOf(cfg).find((c) => c[0] === id && c[1] === type);
  if (!cat) return { metas: [] };
  const [, , , , genres, required, plus = {}] = cat;
  if ((required && !extra.genre) || (extra.genre && !genres?.some(([n]) => n === extra.genre))) return { metas: [] };
  if (plus.saison && !plus.saison()) return { metas: [] };
  // Un lot de 20 titres en garde un nombre variable une fois revérifié : on avance lot par lot jusqu'à dépasser ce que
  // l'appli a déjà reçu (skip), et on complète avec le lot suivant s'il y a trop peu. Les lots passés sont en cache.
  const skip = Math.max(0, Number(extra.skip) || 0);
  const out = [];
  let seen = 0;
  let fresh = 0;
  const STOP = new Error('assez d’appels pour cette demande');
  for (let n = 1; n <= 50 && out.length < 10; n++) {
    const make = () => {
      // Cloudflare gratuit : 50 appels par demande ; un lot neuf en coûte 22 (liste, 20 titres, mise en cache), un lot en cache 1
      if (n + 22 * (fresh + 1) > 48) throw STOP;
      fresh++;
      return lot(T, cfg, cat, extra.genre, n);
    };
    const shared = `lot/${cfg.p ? 'petits' : `age-${cfg.a}`}/${id}/${encodeURIComponent(extra.genre || '-')}/${plus.unePage ? today() : 'x'}/${n}`;
    let part;
    try {
      part = await (plus.liste === 'parents' ? make() : memo(shared, 21600, make));
    } catch (err) {
      // shortcut: longue rangée pas encore en cache : elle s'arrête là pour cette fois, la suite revient à la visite suivante
      if (err === STOP || out.length) break;
      throw err;
    }
    const mine = keep(part.items);
    out.push(...mine.slice(Math.max(0, skip - seen)));
    seen += mine.length;
    if (part.last) break;
  }
  return { metas: out };
}

// Fiche complète, la même pour tous ; « regle » sert à vérifier l'âge ensuite (dans meta)
async function fiche(T, type, id) {
  let tmdbId = id.startsWith('tmdb:') ? id.slice(5) : null;
  if (!tmdbId) {
    const f = await T(`/find/${id}`, { external_source: 'imdb_id' });
    tmdbId = (type === 'movie' ? f.movie_results : f.tv_results)?.[0]?.id;
    if (!tmdbId) return null;
  }
  const d = await T(`/${kind(type)}/${tmdbId}`, { append_to_response: `external_ids,credits,${type === 'movie' ? 'release_dates' : 'content_ratings'}` });
  const regle = { id: d.id, genres: d.genres, release_dates: d.release_dates, content_ratings: d.content_ratings };
  const tt = d.external_ids?.imdb_id || null;
  const m = {
    id: tt || `tmdb:${tmdbId}`, type, name: d.title || d.name, poster: img(d.poster_path), background: img(d.backdrop_path, 'original'),
    description: d.overview, releaseInfo: (d.release_date || d.first_air_date || '').slice(0, 4), genres: (d.genres || []).map((g) => g.name),
    runtime: d.runtime ? `${d.runtime} min` : undefined, cast: (d.credits?.cast || []).slice(0, 6).map((c) => c.name),
    imdbRating: d.vote_average ? d.vote_average.toFixed(1) : undefined,
  };
  if (type === 'movie') {
    // Les addons de liens ne connaissent que les ids tt : la vidéo du film porte l'id tt
    if (tt) m.behaviorHints = { defaultVideoId: tt };
    return { regle, meta: m };
  }
  // Épisodes : 20 saisons par appel (limite TMDB), saison 0 (bonus) comprise
  const seasons = (d.seasons || []).map((s) => s.season_number).slice(0, 40);
  const chunks = [];
  for (let i = 0; i < seasons.length; i += 20) chunks.push(seasons.slice(i, i + 20));
  const parts = await Promise.all(chunks.map((c) => T(`/tv/${tmdbId}`, { append_to_response: c.map((n) => `season/${n}`).join(',') })));
  const base = tt || `tmdb:${tmdbId}`;
  m.videos = parts.flatMap((p) => Object.entries(p).filter(([k]) => k.startsWith('season/')).flatMap(([, s]) => (s.episodes || []).map((e) => ({
    id: `${base}:${e.season_number}:${e.episode_number}`, title: e.name || `Épisode ${e.episode_number}`, season: e.season_number, episode: e.episode_number,
    released: e.air_date ? new Date(e.air_date).toISOString() : undefined, overview: e.overview, thumbnail: img(e.still_path, 'w300'),
  }))));
  return { regle, meta: m };
}

// La fiche aussi est filtrée : sinon un titre trop âgé s'ouvrirait par un lien ou depuis un autre addon
async function meta(T, cfg, type, id, memo) {
  const f = await memo(`fiche/${type}/${encodeURIComponent(id)}`, 86400, () => fiche(T, type, id));
  if (!f) return { meta: null };
  const k = key(type, f.regle.id);
  const allowed = !cfg.b.has(k) && (cfg.o.has(k) || (cfg.p ? PETITS[type]?.includes(f.regle.id) : isKidSafe(f.regle, cfg.a, type)));
  return { meta: allowed ? f.meta : null };
}

// Collections Nuvio (dossiers avec image) : chaque dossier lit une rangée de CET addon, donc reste filtrée
async function collections(T, cfg, origin) {
  if (cfg.p) return [];
  const src = (type, catalogId, genre) => ({ provider: 'addon', addonId: ID, type, catalogId, ...(genre && { genre }) });
  // Image d'un dossier de genre : le fond d'un titre de la rangée (déjà filtrée), jamais deux fois le même
  const used = new Set();
  const cover = async (type, catId, genre) => {
    const cat = CATALOGS.find((c) => c[0] === catId && c[1] === type);
    const d = await T(`/discover/${kind(type)}`, discoverParams(cat, cfg.a, genre)).catch(() => ({}));
    // 3 candidats vérifiés au plus par dossier (7 dossiers : reste sous la limite d'appels de Cloudflare)
    const x = (await safeOnly(T, cfg.a, type, (d.results || []).filter((r) => r.backdrop_path && !used.has(r.backdrop_path)).slice(0, 3)))[0];
    if (x) used.add(x.backdrop_path);
    return img(x?.backdrop_path, 'w780');
  };
  const folder = (id, title, sources, coverImageUrl, hideTitle = false) => ({ id, title, tileShape: 'LANDSCAPE', hideTitle, focusGifEnabled: false, sources, coverImageUrl });
  const tuile = (slug) => `${origin}/tuiles/tuile-${slug}.jpg`;
  const genres = [];
  // Un dossier après l'autre (et non en parallèle) : sinon deux dossiers prendraient la même image
  for (const [i, [n]] of FILM_GENRES.entries()) {
    const serie = SERIE_GENRES.some(([s]) => s === n);
    genres.push(folder(`jeunesse-genre-${i}`, n, [src('movie', 'jeunesse-films', n), ...(serie ? [src('series', 'jeunesse-series', n)] : [])], await cover('movie', 'jeunesse-films', n)));
  }
  // Héros et sagas : images fixes (jeunesse-listes.js), seulement ceux qui ont quelque chose à montrer à cet âge
  const heros = HEROS.filter((h) => h.a <= cfg.a).map((h) => folder(`jeunesse-heros-${h.s[0]}`, h.n,
    [src('series', 'jeunesse-heros', h.n), ...(h.c.length || h.f.length ? [src('movie', 'jeunesse-heros-films', h.n)] : [])], img(h.i, 'w780')));
  const sagas = SAGAS.filter((x) => x.a <= cfg.a).map((x) => folder(`jeunesse-saga-${x.c}`, x.n, [src('movie', 'jeunesse-sagas', x.n)], img(x.i, 'w780')));
  // Studios et chaînes : vignette logo (le nom est dans le logo, donc pas de titre en dessous)
  const studios = STUDIOS.flatMap(([n, , slug, , age], i) => (age > cfg.a ? [] : [folder(`jeunesse-studio-${i}`, n, [src('movie', 'jeunesse-studios', n)], tuile(slug), true)]));
  const chaines = CHAINES.map(([n, , slug], i) => folder(`jeunesse-chaine-${i}`, n, [src('series', 'jeunesse-chaines', n)], tuile(slug), true));
  const coll = (id, title, folders) => ({ id, title, pinToTop: false, focusGlowEnabled: true, viewMode: 'TABBED_GRID', showAllTab: false, folders });
  return [coll('jeunesse-heros', 'Héros', heros), coll('jeunesse-genres', 'Genres', genres), coll('jeunesse-sagas', 'Sagas', sagas),
    coll('jeunesse-studios', 'Studios', studios), coll('jeunesse-chaines', 'Chaînes', chaines)];
}

// Ordre de l'accueil Nuvio (même forme que celui du Catalogue FR)
function accueil(cfg) {
  const row = (id) => { const c = catalogsOf(cfg).find((x) => x[0] === id); return c && { type: c[1], id, titre: c[2] }; };
  const ids = cfg.p ? ['jeunesse-petits-series', 'jeunesse-petits-films'] : [
    // Les héros parlent aux petits ; à partir de 12 ans, les films et les sagas d'abord
    ...(cfg.a <= 10 ? ['c:jeunesse-heros'] : []), 'jeunesse-noel', 'jeunesse-films', 'jeunesse-series', 'c:jeunesse-sagas', 'jeunesse-surprise', 'c:jeunesse-genres',
    'jeunesse-series-fr', 'jeunesse-courts', 'jeunesse-series-courtes', 'jeunesse-films-nouveaux', 'jeunesse-series-nouvelles',
    'c:jeunesse-studios', 'jeunesse-famille', 'c:jeunesse-chaines', 'jeunesse-films-cultes', ...(cfg.a > 10 ? ['c:jeunesse-heros'] : []),
  ];
  return { addon: ID, ordre: ['jeunesse-parents-films', 'jeunesse-parents-series', ...ids].map((x) => (x.startsWith('c:') ? { collection: x.slice(2) } : row(x))).filter(Boolean) };
}

// Lit « genre=Aventure&skip=20 » (dernier morceau de l'adresse Stremio)
const readExtra = (s) => Object.fromEntries(new URLSearchParams(s || '').entries());

// Point d'entrée : chemin après /jeunesse/ ; renvoie { status, body, maxAge }
// memo(clé, secondes, fabrique) : cache commun à tous ; les clés ne contiennent jamais le jeton ni les choix d'un parent
async function handle(path, { fetchImpl, origin = 'https://fr-bootstrapper.pages.dev', memo = (k, s, make) => make() } = {}) {
  const parts = path.split('/').filter(Boolean);
  const cfg = readConfig(decodeURIComponent(parts[0] || ''));
  if (!cfg) return { status: 400, body: { error: 'lien Jeunesse FR invalide : repasse par le bootstrapper' } };
  const T = tmdbClient(cfg.t, fetchImpl);
  const rest = parts.slice(1);
  const rawLast = (rest[rest.length - 1] || '').replace(/\.json$/, '');
  if (rest[0] === 'manifest.json') return { status: 200, body: manifest(cfg), maxAge: 3600 };
  if (rest[0] === 'collections.json') return { status: 200, body: await memo(`collections/${cfg.p ? 'petits' : `age-${cfg.a}`}`, 86400, () => collections(T, cfg, origin)), maxAge: 3600 };
  if (rest[0] === 'accueil.json') return { status: 200, body: accueil(cfg), maxAge: 3600 };
  if (rest[0] === 'catalog' && rest.length >= 3) {
    // Le dernier morceau se lit AVANT décodage : « Monstres & Cie » serait coupé à son &
    const extra = rest.length >= 4 ? readExtra(rawLast) : {};
    const id = rest.length >= 4 ? rest[2] : rawLast;
    return { status: 200, body: await catalog(T, cfg, rest[1], decodeURIComponent(id), extra, memo), maxAge: 3600 };
  }
  if (rest[0] === 'meta' && rest.length === 3) return { status: 200, body: await meta(T, cfg, rest[1], decodeURIComponent(rawLast), memo), maxAge: 3600 };
  return { status: 404, body: { error: 'introuvable' } };
}

module.exports = { ID, AGES, handle, rating, isKidSafe, allowedCerts, readConfig, filterFor, isNoel, discoverParams, CATALOGS };
