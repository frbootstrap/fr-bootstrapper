// Règle stricte de Jeunesse FR, sans contacter TMDB
const test = require('node:test');
const assert = require('node:assert');
const { rating, isKidSafe, allowedCerts, readConfig, filterFor, isNoel, discoverParams, CATALOGS, handle } = require('../lib/jeunesse');

const film = (fr, us, genres = []) => ({
  genres: genres.map((id) => ({ id })),
  release_dates: { results: [...(fr ? [{ iso_3166_1: 'FR', release_dates: [{ certification: fr }] }] : []), ...(us ? [{ iso_3166_1: 'US', release_dates: [{ certification: us }] }] : [])] },
});

test('classification : la plus sévère de la française et de l’américaine, sinon rien', () => {
  assert.strictEqual(rating([{ c: 'US', r: 'R' }, { c: 'FR', r: '12' }]), 17);
  assert.strictEqual(rating([{ c: 'US', r: 'PG' }]), 0);
  assert.strictEqual(isKidSafe(film('TP', 'PG-13'), 12, 'movie'), false); // Avengers : TP en France, PG-13 aux USA
  assert.strictEqual(isKidSafe(film('TP', 'PG', [16, 10751]), 7, 'movie'), true); // La Reine des neiges
  assert.strictEqual(rating([{ c: 'DE', r: '6' }]), null);
});

test('non classé, horreur ou âge atteint : refusé', () => {
  assert.strictEqual(isKidSafe(film(null, null), 10, 'movie'), false); // non classé
  assert.strictEqual(isKidSafe(film('TP', null, [27]), 10, 'movie'), false); // horreur
  assert.strictEqual(isKidSafe(film('10', null), 10, 'movie'), false); // « -10 » pour moins de 10 ans
  assert.strictEqual(isKidSafe(film('TP', null, [10752]), 10, 'movie'), false); // guerre avant 12 ans
  assert.strictEqual(isKidSafe(film('TP', 'PG', [16]), 10, 'movie'), true);
  assert.strictEqual(isKidSafe(film(null, 'PG-13'), 12, 'movie'), false);
  assert.strictEqual(isKidSafe(film(null, 'PG-13'), 16, 'movie'), true);
});

test('listes TMDB : seulement des classifications sous l’âge', () => {
  assert.deepStrictEqual(allowedCerts('US', 10).filter((c) => c.startsWith('TV')), ['TV-Y', 'TV-Y7', 'TV-G']);
  assert(!allowedCerts('US', 7).includes('TV-Y7'));
  const p = discoverParams(CATALOGS.find((c) => c[0] === 'jeunesse-studios'), 10, 'Pixar');
  assert.strictEqual(p.with_companies, '3');
  assert.strictEqual(p.certification_country, 'FR');
  assert.match(p.without_genres, /27/);
});

test('dossier de genre : reste dans Famille / Pour les petits', () => {
  const cat = (id) => CATALOGS.find((c) => c[0] === id);
  assert.strictEqual(discoverParams(cat('jeunesse-films'), 12, 'Documentaire').with_genres, '99,10751');
  assert.strictEqual(discoverParams(cat('jeunesse-films'), 12, 'Famille').with_genres, '10751');
  assert.strictEqual(discoverParams(cat('jeunesse-series'), 12, 'Comédie').with_genres, '35,10762');
  assert.strictEqual(discoverParams(cat('jeunesse-series'), 12, 'Pour les petits').with_genres, '10762');
});

test('lien : âge et jeton obligatoires', async () => {
  const ok = Buffer.from(JSON.stringify({ t: 'eyJa.b.c', a: 10 })).toString('base64url');
  assert(readConfig(ok));
  assert.strictEqual(readConfig(Buffer.from(JSON.stringify({ t: 'eyJa.b.c', a: 18 })).toString('base64url')), null);
  assert.strictEqual((await handle('nimporte/manifest.json')).status, 400);
  const m = (await handle(`${ok}/manifest.json`)).body;
  assert.deepStrictEqual(m.resources, ['catalog', 'meta']);
  assert(m.catalogs.some((c) => c.extra.some((e) => e.name === 'search')));
});

test('moins de 7 ans : plus strict que moins de 10 ans', () => {
  const potter = film('TP', 'PG', [12, 14]); // Harry Potter 1 : tous publics, mais ni dessin animé ni famille
  assert.strictEqual(isKidSafe(potter, 7, 'movie'), false);
  assert.strictEqual(isKidSafe(potter, 10, 'movie'), true);
  assert.strictEqual(isKidSafe(film('TP', 'PG', [10751, 35]), 7, 'movie'), false); // film en images réelles, accord parental
  assert.strictEqual(isKidSafe(film('TP', 'G', [10751]), 7, 'movie'), true);
  const noces = { ...film('TP', null, [16, 10751]), id: 3933 }; // Les Noces funèbres : liste « trop dur »
  assert.strictEqual(isKidSafe(noces, 7, 'movie'), false);
  assert.strictEqual(isKidSafe(noces, 10, 'movie'), true);
});

test('série française vérifiée à la main : montrée sans classification, à partir de son âge', () => {
  const s = (id) => ({ id, genres: [{ id: 16 }], content_ratings: { results: [] } });
  assert.strictEqual(isKidSafe(s(136697), 7, 'series'), true); // Petit Ours Brun
  assert.strictEqual(isKidSafe(s(66610), 10, 'series'), false); // Titeuf
  assert.strictEqual(isKidSafe(s(66610), 12, 'series'), true);
  assert.strictEqual(isKidSafe(s(999999), 16, 'series'), false);
});

test('année de naissance : le filtre avance le 1er janvier, jamais trop tôt', () => {
  const le = (d) => new Date(`${d}T12:00:00Z`);
  assert.strictEqual(filterFor(2019, le('2026-12-12')), 7); // 6 ans à coup sûr
  assert.strictEqual(filterFor(2019, le('2027-01-01')), 10); // 7 ans tout juste passés
  assert.strictEqual(filterFor(2014, le('2026-12-12')), 12);
  assert.strictEqual(filterFor(2000, le('2026-12-12')), 16);
  assert.strictEqual(isNoel(le('2026-11-30')), false);
  assert.strictEqual(isNoel(le('2026-12-01')), true);
  assert.strictEqual(isNoel(le('2027-01-07')), false);
});

// Faux TMDB : films 1 à 60 sur 3 pages, les multiples de 3 sont interdits aux moins de 16 ans
const lien = (c) => Buffer.from(JSON.stringify({ t: 'eyJa.b.c', ...c })).toString('base64url');
let appels = 0;
const faux = async (url) => {
  appels++;
  const u = new URL(url);
  const id = +u.pathname.split('/').pop();
  const un = (n) => ({ id: n, title: `Film ${n}`, genres: [{ id: 16 }, { id: 10751 }], ...film(n % 3 ? 'U' : '16', null, [16, 10751]) });
  if (u.pathname.includes('/discover/')) {
    const page = +u.searchParams.get('page');
    return Response.json({ total_pages: 3, results: page > 3 ? [] : Array.from({ length: 20 }, (_, i) => ({ id: (page - 1) * 20 + i + 1 })) });
  }
  if (u.pathname.includes('/search/')) return Response.json({ results: [un(1), un(3)] });
  return Response.json(un(id));
};
const memoire = () => { const m = new Map(); return async (k, s, make) => { if (!m.has(k)) m.set(k, await make()); return m.get(k); }; };
const ids = (r) => r.body.metas.map((m) => +m.id.slice(5));
const permis = Array.from({ length: 60 }, (_, i) => i + 1).filter((n) => n % 3);

test('suite d’une rangée : tous les titres permis, une seule fois, dans l’ordre', async () => {
  const opt = { fetchImpl: faux, memo: memoire() };
  const vus = [];
  for (let i = 0; i < 10; i++) {
    appels = 0;
    const r = ids(await handle(`${lien({ a: 10 })}/catalog/movie/jeunesse-films${vus.length ? `/skip=${vus.length}` : ''}.json`, opt));
    assert(appels <= 45, `${appels} appels en une demande (limite Cloudflare : 50)`);
    if (!r.length) break;
    vus.push(...r);
  }
  assert.deepStrictEqual(vus, permis);
});

test('bloquer / autoriser : vaut pour les rangées, la recherche et les fiches, sans changer le cache des autres', async () => {
  const opt = { fetchImpl: faux, memo: memoire() };
  const parent = lien({ a: 10, b: ['m1'], o: ['m3'] });
  const autre = lien({ a: 10 });
  assert(!ids(await handle(`${parent}/catalog/movie/jeunesse-films.json`, opt)).includes(1));
  assert(ids(await handle(`${autre}/catalog/movie/jeunesse-films.json`, opt)).includes(1));
  assert.deepStrictEqual(ids(await handle(`${parent}/catalog/movie/jeunesse-recherche/search=film.json`, opt)), [3]);
  assert.deepStrictEqual(ids(await handle(`${autre}/catalog/movie/jeunesse-recherche/search=film.json`, opt)), [1]);
  const fiche = async (c, id) => (await handle(`${c}/meta/movie/tmdb:${id}.json`, opt)).body.meta?.name || null;
  assert.strictEqual(await fiche(parent, 1), null);
  assert.strictEqual(await fiche(parent, 3), 'Film 3');
  assert.strictEqual(await fiche(autre, 1), 'Film 1');
  assert.strictEqual(await fiche(autre, 3), null); // fiche trop âgée : refusée
  assert.deepStrictEqual(ids(await handle(`${parent}/catalog/movie/jeunesse-parents-films.json`, opt)), [3]);
  assert.strictEqual((await handle(`${parent}/manifest.json`)).body.catalogs[0].id, 'jeunesse-parents-films');
});

test('tout-petits : deux rangées, pas de recherche, aucune fiche hors de la liste', async () => {
  const opt = { fetchImpl: faux, memo: memoire() };
  const p = lien({ p: 1 });
  const m = (await handle(`${p}/manifest.json`)).body;
  assert.deepStrictEqual(m.catalogs.map((c) => c.id), ['jeunesse-petits-series', 'jeunesse-petits-films']);
  assert.deepStrictEqual(ids(await handle(`${p}/catalog/movie/jeunesse-recherche/search=film.json`, opt)), []);
  assert.deepStrictEqual(ids(await handle(`${p}/catalog/movie/jeunesse-films.json`, opt)), []);
  assert.strictEqual((await handle(`${p}/meta/movie/tmdb:1.json`, opt)).body.meta, null);
});

test('version légère (catégorie) : peu de rangées, pas de recherche', async () => {
  const m = (await handle(`${lien({ a: 10, l: 1 })}/manifest.json`)).body;
  assert.deepStrictEqual(m.catalogs.map((c) => c.id), ['jeunesse-heros', 'jeunesse-noel', 'jeunesse-films', 'jeunesse-series']);
});

test('lien avec des titres bizarres : ignorés, jamais plus de 40', () => {
  const c = readConfig(lien({ a: 10, b: ['m1', 'x2', '<b>', 5, 's3'], o: Array.from({ length: 99 }, (_, i) => `m${i}`) }));
  assert.deepStrictEqual([...c.b], ['m1', 's3']);
  assert.strictEqual(c.o.size, 40);
});

test('un nom avec & arrive entier', async () => {
  const opt = { fetchImpl: async (url) => (url.includes('/collection/') ? Response.json({ parts: [{ id: 1 }] }) : faux(url)), memo: memoire() };
  assert.deepStrictEqual(ids(await handle(`${lien({ a: 10 })}/catalog/movie/jeunesse-sagas/genre=${encodeURIComponent('Monstres & Cie')}.json`, opt)), [1]);
});

test('dossier sans rien à montrer avant un âge : absent', async () => {
  const studios = async (a) => (await handle(`${lien({ a })}/manifest.json`)).body.catalogs.find((c) => c.id === 'jeunesse-studios').extra[0].options;
  assert.ok(!(await studios(7)).includes('Laika'));
  assert.ok((await studios(10)).includes('Laika'));
});
