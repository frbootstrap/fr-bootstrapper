// Vérifie la règle « on n'installe que ce qui marche » sans contacter les vrais sites
const test = require('node:test');
const assert = require('node:assert');
const { buildLinks, tmdbKeys } = require('../lib/addons');

const sent = [];
const offline = async (url, opt) => {
  sent.push([String(url), opt && opt.body]);
  throw new Error('hors ligne (test)');
};
global.fetch = offline;
const names = async (input) => (await buildLinks(input)).map((a) => a.name);
// Faux jeton TMDB v4 : seul le champ aud (clé v3) compte
const TMDB = `x.${Buffer.from(JSON.stringify({ aud: 'a'.repeat(32) })).toString('base64url')}.y`;

test('debrid seul : ni Stream-Fusion, ni WaStream', async () => {
  const n = await names({ alldebrid: 'ADKEY12345' });
  assert.deepStrictEqual(n, ['Lumio', 'AIOSources', 'UwU-FR', 'Torrentio', 'Comet', 'TorrentsDB', 'Anime Catalogs', 'SubSense', 'OpenSubtitles v3+', 'FKStream']);
});

test('TMDB seul : WaStream en plus, pas Stream-Fusion', async () => {
  const n = await names({ alldebrid: 'ADKEY12345', tmdbToken: TMDB });
  assert(n.includes('WaStream') && !n.includes('Stream-Fusion'));
});

test('TMDB + tr4ker : tout, et la clé tr4ker part chez UwU', async () => {
  const links = await buildLinks({ alldebrid: 'ADKEY12345', torbox: 'TBKEY12345', tmdbToken: TMDB, trackers: { tr4ker: 'TRK123456' } });
  const by = Object.fromEntries(links.map((a) => [a.name, a]));
  assert(by['Stream-Fusion'] && by.WaStream);
  const dec = (u) => JSON.parse(Buffer.from(u.split('/')[3], 'base64').toString());
  assert.strictEqual(dec(by['UwU-FR'].url).tr4ker_key, 'TRK123456');
  assert.match(by.Torrentio.url, /alldebrid=ADKEY12345/);
});

test('NekoBT seul : UwU le reçoit, mais pas de Stream-Fusion', async () => {
  const n = await names({ torbox: 'TBKEY12345', tmdbToken: TMDB, trackers: { nekobt: 'NEKO12345' } });
  assert(!n.includes('Stream-Fusion'));
});

test('« j’ai déjà un compte » : on reprend le lien sans rien créer', async () => {
  sent.length = 0;
  const links = await buildLinks({ alldebrid: 'ADKEY12345', mine: { lumio: 'https://mylumio.tv/x/manifest.json', wastream: 'https://wastream.noplay.fr/y/manifest.json' } });
  assert.strictEqual(links.find((a) => a.name === 'WaStream').url, 'https://wastream.noplay.fr/y/manifest.json');
  assert(!sent.some(([u]) => u.includes('mylumio') || u.includes('wastream')));
});

test('AIOSources : liens en cache seulement, jamais de téléchargement direct', async () => {
  sent.length = 0;
  await buildLinks({ alldebrid: 'ADKEY12345', torbox: 'TBKEY12345' });
  const body = JSON.parse(sent.find(([u]) => u.includes('aiosources'))[1]);
  assert.strictEqual(body.preferences.cached_only, true);
  assert.deepStrictEqual(body.preferences.services, ['alldebrid', 'torbox']);
});

test('addons décochés : ni lien ni compte créé', async () => {
  sent.length = 0;
  const n = await names({ alldebrid: 'ADKEY12345', tmdbToken: TMDB, skip: ['WaStream', 'Torrentio'] });
  assert(!n.includes('WaStream') && !n.includes('Torrentio') && n.includes('Lumio'));
  assert(!sent.some(([u]) => u.includes('wastream')));
});

test('jeton TMDB invalide refusé', () => {
  assert.strictEqual(tmdbKeys('nimporte-quoi'), null);
  assert.strictEqual(tmdbKeys(TMDB).key, 'a'.repeat(32));
});

test('vérif tracker : valide, refusée, ou vérificateur en panne', async () => {
  const { checkTracker } = require('../lib/addons');
  const reply = (status) => { global.fetch = async (url) => ({ json: async () => (String(url).includes('csrf') ? { token: 't' } : { status }) }); };
  reply('valid'); assert.deepStrictEqual(await checkTracker('tr4ker', 'KEY12345'), {});
  reply('invalid'); assert(await checkTracker('tr4ker', 'KEY12345').then((r) => r.error));
  reply('unknown'); assert(await checkTracker('tr4ker', 'KEY12345').then((r) => r.note));
});

test('notes sur les affiches : clé RPDB seulement si la case est cochée', async () => {
  const anime = async (input) => (await buildLinks({ alldebrid: 'ADKEY12345', ...input })).find((a) => a.name === 'Anime Catalogs').url;
  assert(decodeURIComponent(await anime({})).includes('rpdbkey'));
  assert(!decodeURIComponent(await anime({ notes: false })).includes('rpdbkey'));
});

test('pas de 4K : chaque addon qui sait filtrer reçoit le filtre', async () => {
  global.fetch = offline; // un test plus haut le remplace
  sent.length = 0;
  const links = await buildLinks({ alldebrid: 'ADKEY12345', tmdbToken: TMDB, trackers: { tr4ker: 'TRK123456' }, qualite: { res: ['1080p', '720p', '480p'] } });
  const by = Object.fromEntries(links.map((a) => [a.name, a]));
  const dec = (u) => JSON.parse(Buffer.from(u.split('/')[3], 'base64').toString());
  assert.match(by.Torrentio.url, /\/qualityfilter=4k,cam,scr\|debridoptions=nocatalog\|/);
  assert.deepStrictEqual(dec(by.TorrentsDB.url).qualityfilter, ['4k', 'cam', 'scr']);
  assert.strictEqual(dec(by.Comet.url).resolutions.r2160p, false);
  assert.strictEqual(dec(by['UwU-FR'].url).exc_4k, true);
  const body = (host) => { const hit = sent.find(([u]) => u.includes(host)); assert(hit, `pas d'appel à ${host} : ${sent.map(([u]) => u).join(' ')}`); return JSON.parse(hit[1]); };
  assert.deepStrictEqual(body('mylumio').payload.res, [1, 2, 3]);
  assert(!body('wastream').config.resolutions.includes('2160p'));
  // Par défaut : toutes les résolutions, CAM écartés, cache ou non
  const plain = Object.fromEntries((await buildLinks({ alldebrid: 'ADKEY12345' })).map((a) => [a.name, a]));
  assert.match(plain.Torrentio.url, /\/qualityfilter=cam,scr\|debridoptions=nocatalog\|/);
  assert(!dec(plain.Comet.url).resolutions && dec(plain['UwU-FR'].url).exc_cam === true);
});

test('720p seul, CAM gardés', async () => {
  global.fetch = offline;
  sent.length = 0;
  const links = await buildLinks({ alldebrid: 'ADKEY12345', tmdbToken: TMDB, qualite: { res: ['720p'], cam: false } });
  const by = Object.fromEntries(links.map((a) => [a.name, a]));
  const dec = (u) => JSON.parse(Buffer.from(u.split('/')[3], 'base64').toString());
  assert.match(by.Torrentio.url, /\/qualityfilter=4k,1080p,480p\|debridoptions=nocatalog\|/);
  assert.strictEqual(dec(by.Comet.url).resolutions.r1080p, false);
  assert.strictEqual(dec(by.Comet.url).resolutions.r720p, undefined);
  assert.strictEqual(dec(by['UwU-FR'].url).exc_1080p, true);
  assert.strictEqual(dec(by['UwU-FR'].url).exc_cam, false);
  const body = (host) => JSON.parse(sent.find(([u]) => u.includes(host))[1]);
  assert.deepStrictEqual(body('mylumio').payload.res, [2]);
  assert.strictEqual(body('mylumio').payload.cam, 0);
  assert.deepStrictEqual(body('wastream').config.resolutions, ['720p']);
});

test('qualité : au moins une résolution', () => {
  const { readQualite } = require('../lib/addons');
  assert.strictEqual(readQualite({ res: [] }), null);
  assert.strictEqual(readQualite({ res: ['8k'] }), null);
  assert.deepStrictEqual(readQualite({}).res, ['4k', '1080p', '720p', '480p']);
});

test('enfant, VF seulement : ni VOSTFR ni VO, et pas d’addon qui ne sait pas filtrer', async () => {
  const links = await buildLinks({ alldebrid: 'ADKEY12345', tmdbToken: TMDB, vf: true });
  const by = Object.fromEntries(links.map((a) => [a.name, a]));
  assert(!by.Torrentio && !by.TorrentsDB);
  const dec = (u) => JSON.parse(Buffer.from(u.split('/')[3], 'base64').toString());
  assert.strictEqual(dec(by['UwU-FR'].url).fallback_vo, false);
  assert(!dec(by['UwU-FR'].url).sort_languages.includes('VOSTFR'));
  assert.deepStrictEqual(dec(by.Comet.url).languages.required, ['fr']);
});
