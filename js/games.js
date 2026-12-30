/* Game catalog: loading, cards, info modal, ratings and favorites. */
(function () {
  'use strict';
  window.BV = window.BV || {};
  const S = () => BV.Storage.state, UI = () => BV.UI, esc = s => BV.UI.esc(s);
  let all = [];

  async function load() {
    let base = [];
    try {
      const r = await fetch('data/games.json'); if (!r.ok) throw new Error(r.status);
      base = await r.json();
    } catch (e) { console.error(e); UI().toast('Could not load games. Open the site through GitHub Pages or a local web server.', 'err'); }
    base.forEach(g => g.local = false);
    let pub = [];
    try { pub = (await BV.Storage.idb.all('published')).map(g => Object.assign({ color: '#8b5cf6', accent: '#facc15', category: 'Community' }, g, { local: true })); } catch (e) { console.error(e); }
    all = base.concat(pub);
    return all;
  }
  const stats = g => ({
    plays: (S().plays[g.id] || 0),
    liked: S().reactions[g.id] === 1, disliked: S().reactions[g.id] === -1,
    fav: S().favorites.includes(g.id)
  });
  function card(g) {
    const st = stats(g);
    return `<article class="card" data-id="${esc(g.id)}" tabindex="0" role="button" aria-label="${esc(g.name)}">
      <div class="thumb">${g.thumbnail ? `<img src="${esc(g.thumbnail)}" alt="">` : UI().thumb(g)}${st.fav ? '<span class="fav-flag" title="Favorite"></span>' : ''}</div>
      <h4>${esc(g.name)}</h4><p class="by">${esc(g.creator)}</p>
      <p class="meta"><span>${esc(g.category)}</span><span>${st.plays} ${st.plays === 1 ? 'play' : 'plays'}</span></p></article>`;
  }
  function row(title, list, empty) {
    return `<section class="row-sec"><h2>${esc(title)}</h2>${list.length ? `<div class="cards">${list.map(card).join('')}</div>` : `<div class="empty">${esc(empty || 'Nothing here yet.')}</div>`}</section>`;
  }
  function bind(root) {
    root.querySelectorAll('.card').forEach(c => {
      const open = () => info(c.dataset.id);
      c.onclick = open; c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
    });
  }
  function info(id) {
    const g = all.find(x => x.id === id); if (!g) return;
    const st = stats(g);
    const m = UI().modal(`<div class="info-thumb">${g.thumbnail ? `<img src="${esc(g.thumbnail)}" alt="">` : UI().thumb(g)}</div>
      <h3>${esc(g.name)}</h3><p class="by">by ${esc(g.creator)} &middot; ${esc(g.category)}</p><p>${esc(g.description || 'No description.')}</p>
      <p class="meta"><span>${st.plays} plays on this device</span>${g.local ? '<span>Published locally</span>' : ''}</p>
      <div class="row wrap">
        <button class="btn primary" id="playBtn" disabled title="The 3D engine ships in Stage 5">Play (engine in Stage 5)</button>
        <button class="btn ghost" id="likeBtn" aria-pressed="${st.liked}">${st.liked ? 'Liked' : 'Like'}</button>
        <button class="btn ghost" id="disBtn" aria-pressed="${st.disliked}">${st.disliked ? 'Disliked' : 'Dislike'}</button>
        <button class="btn ghost" id="favBtn" aria-pressed="${st.fav}">${st.fav ? 'Remove favorite' : 'Add favorite'}</button>
        <button class="btn ghost" data-close>Close</button></div>`);
    const rate = v => { const r = S().reactions; r[id] === v ? delete r[id] : r[id] = v; BV.Storage.save(); BV.Ach.unlock('firstLike'); m.remove(); info(id); document.dispatchEvent(new Event('bv-games-changed')); };
    m.querySelector('#likeBtn').onclick = () => rate(1);
    m.querySelector('#disBtn').onclick = () => rate(-1);
    m.querySelector('#favBtn').onclick = () => {
      const f = S().favorites, i = f.indexOf(id); i >= 0 ? f.splice(i, 1) : f.push(id);
      BV.Storage.save(); if (i < 0) BV.Ach.unlock('firstFav'); m.remove(); info(id); document.dispatchEvent(new Event('bv-games-changed'));
    };
  }
  BV.Games = { load, get all() { return all; }, card, row, bind, info };

  /* ---------- Home page ---------- */
  function renderHome() {
    const root = document.getElementById('homeRows'); if (!root) return;
    let q = '', cat = 'All';
    const cats = ['All'].concat([...new Set(all.map(g => g.category))]);
    document.getElementById('chips').innerHTML = cats.map(c => `<button class="chip${c === cat ? ' active' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
    const draw = () => {
      const f = all.filter(g => (cat === 'All' || g.category === cat) && (!q || (g.name + g.creator + g.description).toLowerCase().includes(q.toLowerCase())));
      const byPlays = [...f].sort((a, b) => (S().plays[b.id] || 0) - (S().plays[a.id] || 0));
      const recent = S().recent.map(id => f.find(g => g.id === id)).filter(Boolean);
      const favs = f.filter(g => S().favorites.includes(g.id));
      const liked = f.filter(g => S().reactions[g.id] !== -1);
      root.innerHTML = row('Featured', f.filter(g => g.featured), 'No featured games match.') +
        row('Recommended for you', liked.slice(0, 6), 'No games match.') +
        row('Popular', byPlays, 'No games match.') +
        row('Recently played', recent, 'Games you play will show up here.') +
        row('New', [...f].reverse().slice(0, 6), 'No games match.') +
        row('Your favorites', favs, 'Open a game and choose Add favorite.');
      bind(root);
    };
    document.getElementById('chips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.c; document.querySelectorAll('#chips .chip').forEach(x => x.classList.toggle('active', x === b)); draw(); };
    document.addEventListener('bv-search', e => { q = e.detail; draw(); });
    document.addEventListener('bv-games-changed', draw);
    draw();
  }

  /* ---------- Discover page ---------- */
  function renderDiscover() {
    const root = document.getElementById('discoverGrid'); if (!root) return;
    const params = new URLSearchParams(location.search);
    let q = params.get('q') || '', cat = 'All', sort = 'name';
    const catSel = document.getElementById('catSel'), sortSel = document.getElementById('sortSel');
    catSel.innerHTML = ['All'].concat([...new Set(all.map(g => g.category))]).map(c => `<option>${esc(c)}</option>`).join('');
    const si = document.getElementById('searchInput'); if (si) si.value = q;
    const draw = () => {
      let f = all.filter(g => (cat === 'All' || g.category === cat) && (!q || (g.name + g.creator + g.description + g.category).toLowerCase().includes(q.toLowerCase())));
      f.sort((a, b) => sort === 'plays' ? (S().plays[b.id] || 0) - (S().plays[a.id] || 0) : sort === 'newest' ? all.indexOf(b) - all.indexOf(a) : a.name.localeCompare(b.name));
      document.getElementById('count').textContent = f.length + (f.length === 1 ? ' game' : ' games');
      root.innerHTML = f.length ? f.map(card).join('') : '<div class="empty">No games match your search. Try a different word or category.</div>';
      bind(root);
    };
    catSel.onchange = () => { cat = catSel.value; draw(); };
    sortSel.onchange = () => { sort = sortSel.value; draw(); };
    document.addEventListener('bv-search', e => { q = e.detail; draw(); });
    document.addEventListener('bv-games-changed', draw);
    document.getElementById('importBtn').onclick = () => document.getElementById('importFile').click();
    document.getElementById('importFile').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      try {
        const g = JSON.parse(await file.text());
        if (!g || !g.name || !g.id) throw new Error('Missing game name or id.');
        g.creator = g.creator || 'Unknown'; await BV.Storage.idb.put('published', g);
        UI().toast('Imported "' + g.name + '".'); await load(); draw();
      } catch (err) { UI().toast('Import failed: ' + err.message, 'err'); }
      e.target.value = '';
    };
    draw();
  }
  document.addEventListener('bv-ready', async () => { await load(); renderHome(); renderDiscover(); document.dispatchEvent(new Event('bv-games-loaded')); });
})();
