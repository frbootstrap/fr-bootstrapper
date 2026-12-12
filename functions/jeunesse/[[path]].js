// Addon Jeunesse FR, servi par Cloudflare : /jeunesse/<config>/manifest.json, /catalog/…, /meta/…
import { handle } from '../../lib/jeunesse.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };

export async function onRequestGet({ request, params, env, waitUntil }) {
  const url = new URL(request.url);
  // Chemin non décodé (params.path l'est déjà) : un nom comme « Monstres & Cie » doit arriver entier
  const path = url.pathname.replace(/^\/jeunesse\/?/, '');
  const [conf, ...rest] = path.split('/');
  // /jeunesse et l'engrenage « Configurer » de Stremio (…/configure) : la page de réglage
  if (!conf || conf === 'configure' || rest[0] === 'configure') return env.ASSETS.fetch(new Request(new URL('/jeunesse-config', request.url)));
  const cache = globalThis.caches?.default;
  // Cache commun SANS le jeton ni les choix d'un parent : un lot de titres est le même pour tous les enfants du même âge
  // v5 : à augmenter quand la forme des réponses change ; le site dans la clé : l'aperçu ne sert pas ses liens au site principal
  const memo = async (key, seconds, make) => {
    const shared = new Request(`https://cache.jeunesse/v5/${url.host}/${key}`);
    const hit = await cache?.match(shared);
    if (hit) return hit.json();
    const data = await make();
    if (cache) waitUntil(cache.put(shared, Response.json(data, { headers: { 'Cache-Control': `public, max-age=${seconds}` } })));
    return data;
  };
  let out;
  try {
    out = await handle(path, { origin: url.origin, memo });
  } catch (err) {
    // TMDB en panne ou jeton refusé : liste vide plutôt qu'une erreur (l'appli affiche juste une rangée vide)
    console.error('jeunesse :', err.message);
    out = { status: 200, body: rest[0] === 'meta' ? { meta: null } : { metas: [] }, maxAge: 60 };
  }
  return Response.json(out.body, { status: out.status, headers: { 'Cache-Control': `public, max-age=${out.maxAge || 0}`, ...CORS } });
}

export const onRequestOptions = () => new Response(null, { headers: CORS });
