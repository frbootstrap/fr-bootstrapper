// Fiche d'un enfant, partagée par la page principale et /jeunesse : année de naissance (ou filtre choisi), titres bloqués ou autorisés.
// Les textes venus de TMDB ou d'un lien sont posés en textContent (pas d'injection).
window.Enfant = (() => {
  const AGES = [7, 10, 12, 16];
  const VOIT = {
    7: 'Dessins animés et films pour les petits.',
    10: 'Films et séries tous publics.',
    12: 'Tous publics, plus quelques films un peu plus intenses.',
    16: 'Presque tout, sauf les films interdits aux moins de 16 ans.',
    petits: 'Une soixantaine de titres choisis à la main (Petit Ours Brun, T’choupi, Totoro…), et rien d’autre. Pas de recherche.',
  };
  const MAX = 40; // même limite que lib/jeunesse.js
  const annee = new Date().getFullYear();

  const b64url = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const lire = (s) => {
    try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { return null; }
  };
  // Réglage contenu dans un lien …/jeunesse/<réglage>/…
  const confDe = (url) => lire(/\/jeunesse\/([\w-]+)(\/|$)/.exec(url || '')?.[1] || '');
  const base = (tmdb, conf) => `${location.origin}/jeunesse/${b64url({ t: tmdb, ...conf })}`;

  // Même calcul que filterFor (lib/jeunesse.js) : l'âge que l'enfant a à coup sûr, anniversaire passé ou non
  const filtre = (conf) => (conf.p ? 7 : conf.n ? AGES.find((a) => annee - conf.n - 1 < a) || 16 : conf.a);
  const nom = (conf) => (conf.p ? 'tout-petits' : `moins de ${filtre(conf)} ans`);

  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  let numero = 0;

  // avecNom : nom du profil à créer ; jeton() : clé TMDB du moment ; change() : appelé à chaque modification
  function fiche({ avecNom = false, nomDefaut = '', jeton, change, retirer }) {
    const id = `enfant${++numero}`;
    const titres = new Map(); // 'm123' → { nom, choix: 'b' bloqué | 'o' autorisé }

    const prenom = el('input', { type: 'text', id: `${id}-nom`, maxLength: 20, value: nomDefaut });
    const ne = el('select', { id: `${id}-ne` }, new Option('Choisis…', ''), ...Array.from({ length: 18 }, (_, i) => new Option(annee - i, annee - i)));
    const mode = el('select', { id: `${id}-mode` },
      new Option('Suit son âge (conseillé)', 'auto'), new Option('Tout-petits : liste choisie à la main', 'p'),
      ...AGES.map((a) => new Option(`Toujours « moins de ${a} ans »`, a)));
    const phrase = el('p', { className: 'form-hint kid-phrase' });
    phrase.setAttribute('aria-live', 'polite');
    const champ = (texte, entree, classe = '') => el('div', { className: `field ${classe}` }, el('label', { htmlFor: entree.id, textContent: texte }), entree);
    const champNe = champ('Année de naissance', ne);

    // Bloquer / autoriser
    const cherche = el('input', { type: 'text', id: `${id}-q`, placeholder: 'Nom d’un film ou d’une série', autocomplete: 'off' });
    const go = el('button', { type: 'button', className: 'btn', textContent: 'Chercher' });
    const info = el('p', { className: 'form-hint' });
    info.setAttribute('aria-live', 'polite');
    const trouves = el('ul', { className: 'titres' });
    const choisis = el('ul', { className: 'titres' });
    const plus = el('details', { className: 'more' },
      el('summary', { textContent: 'Interdire ou autoriser un titre précis (facultatif)' }),
      el('p', { className: 'form-hint', textContent: '« Jamais » cache un titre, même s’il est de son âge. « Toujours » le montre, même s’il n’est pas classé ou au-dessus de son âge : il arrive dans une rangée « choisis par tes parents ».' }),
      el('div', { className: 'field' }, el('label', { htmlFor: cherche.id, textContent: 'Chercher un titre' }), el('div', { className: 'row' }, cherche, go)),
      info, trouves, choisis);

    const tete = el('div', { className: 'kid-tete' });
    const racine = el('section', { className: 'kid-fiche' }, tete,
      ...(avecNom ? [champ('Nom du profil', prenom)] : []),
      el('div', { className: 'grid2' }, champNe, champ('Ce qu’il peut voir', mode)), phrase, plus);
    if (retirer) {
      const b = el('button', { type: 'button', className: 'btn btn-ghost', textContent: 'Retirer cet enfant' });
      b.addEventListener('click', () => retirer(api));
      tete.append(b);
    }

    const conf = () => {
      const c = mode.value === 'p' ? { p: 1 } : mode.value === 'auto' ? { n: +ne.value || undefined } : { a: +mode.value };
      for (const k of ['b', 'o']) {
        const l = [...titres].filter(([, t]) => t.choix === k).map(([x]) => x);
        if (l.length) c[k] = l;
      }
      return c;
    };
    const manque = () => (mode.value === 'auto' && !ne.value ? 'Choisis l’année de naissance' : '');

    function redessine() {
      champNe.hidden = mode.value !== 'auto';
      const c = conf();
      phrase.classList.toggle('a-faire', !!manque());
      if (manque()) phrase.textContent = 'Choisis son année de naissance pour continuer.';
      else {
        const f = filtre(c);
        const suite = c.n && f < 16 ? ` Le 1er janvier ${c.n + f + 1}, après ses ${f} ans, il passe tout seul à « moins de ${AGES[AGES.indexOf(f) + 1]} ans ».` : '';
        phrase.replaceChildren(el('strong', { textContent: c.p ? 'Tout-petits.' : `Aujourd’hui : ${nom(c)}.` }), ` ${VOIT[c.p ? 'petits' : f]}${suite}`);
      }
      choisis.replaceChildren(...[...titres].map(([k, t]) => ligne(k, t.nom, t.choix, true)));
      change?.();
    }

    function ligne(k, texte, choix, dansListe) {
      const bouton = (c, label) => {
        const b = el('button', { type: 'button', className: 'mini', textContent: label });
        b.dataset.choix = c;
        b.setAttribute('aria-pressed', String(choix === c));
        b.setAttribute('aria-label', `${label} : ${texte}`);
        b.addEventListener('click', () => {
          if (titres.get(k)?.choix === c) titres.delete(k);
          else if (!titres.has(k) && titres.size >= MAX) return void (info.textContent = `${MAX} titres au plus.`);
          else titres.set(k, { nom: texte, choix: c });
          if (!dansListe) { trouves.replaceChildren(); cherche.value = ''; info.textContent = titres.has(k) ? `« ${texte} » : ${c === 'b' ? 'jamais' : 'toujours'}.` : ''; }
          redessine();
        });
        return b;
      };
      return el('li', {}, el('span', { textContent: texte }), bouton('b', 'Jamais'), bouton('o', 'Toujours'),
        ...(dansListe ? [(() => {
          const b = el('button', { type: 'button', className: 'mini', textContent: 'Enlever' });
          b.setAttribute('aria-label', `Enlever ${texte} de la liste`);
          b.addEventListener('click', () => { titres.delete(k); redessine(); });
          return b;
        })()] : []));
    }

    const tmdb = async (chemin, q = {}) => {
      const r = await fetch(`https://api.themoviedb.org/3${chemin}?${new URLSearchParams({ language: 'fr-FR', ...q })}`, { headers: { Authorization: `Bearer ${jeton()}` } });
      if (!r.ok) throw new Error(r.status === 401 ? 'TMDB refuse ta clé : vérifie-la.' : 'TMDB ne répond pas, réessaie.');
      return r.json();
    };
    const etiquette = (x) => `${x.title || x.name} (${[x.title ? 'film' : 'série', (x.release_date || x.first_air_date || '').slice(0, 4)].filter(Boolean).join(', ')})`;
    async function chercher() {
      const q = cherche.value.trim();
      if (!q) return;
      if (!jeton()) return void (info.textContent = 'Il faut d’abord ta clé TMDB.');
      go.disabled = true;
      try {
        const l = (await tmdb('/search/multi', { query: q, include_adult: 'false' })).results.filter((x) => x.media_type !== 'person').slice(0, 6);
        info.textContent = l.length ? '' : 'Rien trouvé à ce nom.';
        trouves.replaceChildren(...l.map((x) => { const k = `${x.media_type === 'movie' ? 'm' : 's'}${x.id}`; return ligne(k, etiquette(x), titres.get(k)?.choix); }));
      } catch (err) { info.textContent = err.message; }
      go.disabled = false;
    }
    go.addEventListener('click', chercher);
    // Entrée = chercher, pas « étape suivante »
    cherche.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); chercher(); } });
    [ne, mode, prenom].forEach((x) => x.addEventListener('input', redessine));

    const api = {
      el: racine, conf, manque, titre: (t) => { tete.prepend(el('h2', { textContent: t })); },
      nom: () => prenom.value.trim() || nomDefaut,
      // Reprend le réglage d'un lien existant ; les noms des titres arrivent ensuite (le lien ne garde que les numéros)
      reprendre(c) {
        if (!c) return;
        if (c.n && ![...ne.options].some((o) => +o.value === c.n)) ne.append(new Option(c.n, c.n));
        mode.value = c.p ? 'p' : c.n ? 'auto' : AGES.includes(c.a) ? String(c.a) : 'auto';
        ne.value = c.n || '';
        titres.clear();
        for (const k of ['b', 'o']) for (const x of Array.isArray(c[k]) ? c[k] : []) if (/^[ms]\d{1,8}$/.test(x)) titres.set(x, { nom: `${x[0] === 'm' ? 'Film' : 'Série'} n° ${x.slice(1)}`, choix: k });
        if (titres.size) plus.open = true;
        redessine();
        for (const [k, t] of titres) if (jeton()) tmdb(`/${k[0] === 'm' ? 'movie' : 'tv'}/${k.slice(1)}`).then((x) => { t.nom = etiquette(x); redessine(); }).catch(() => {});
      },
    };
    redessine();
    return api;
  }

  return { fiche, base, confDe, nom };
})();
