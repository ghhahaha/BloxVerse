/* Profile page. */
(function () {
  'use strict';
  const S = () => BV.Storage.state, esc = s => BV.UI.esc(s);
  const fmtTime = s => { const m = Math.floor(s / 60); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'; };
  async function render() {
    const root = document.getElementById('profileRoot'); if (!root) return;
    const s = S(); let made = 0;
    try { made = (await BV.Storage.idb.all('published')).length; } catch (e) { console.error(e); }
    const played = Object.keys(s.plays).length;
    const ach = BV.Ach.list.map(a => `<li class="${s.achievements[a.id] ? 'got' : ''}"><b>${esc(a.name)}</b><span>${esc(a.desc)}</span><em>${s.achievements[a.id] ? 'Unlocked' : '+' + a.reward + ' Blocks'}</em></li>`).join('');
    const favs = BV.Games.all.filter(g => s.favorites.includes(g.id));
    root.innerHTML = `
      <section class="profile-head"><div class="big-avatar">${BV.UI.avatarLetter()}</div>
        <div><h1>${esc(s.user.username)}</h1><p>${esc(s.user.bio)}</p><small>Joined ${new Date(s.user.created).toLocaleDateString()}</small></div></section>
      <section class="stats">
        <div><b>${s.blocks.toLocaleString()}</b><span>Blocks</span></div><div><b>${s.inventory.length}</b><span>Owned items</span></div>
        <div><b>${made}</b><span>Games created</span></div><div><b>${played}</b><span>Games played</span></div>
        <div><b>${s.favorites.length}</b><span>Favorites</span></div><div><b>${fmtTime(s.playtime)}</b><span>Playtime</span></div></section>
      <section class="panel"><h2>Edit profile</h2>
        <label>Username<input id="uName" maxlength="20" value="${esc(s.user.username)}"></label>
        <label>Bio<textarea id="uBio" maxlength="160" rows="3">${esc(s.user.bio)}</textarea></label>
        <button class="btn primary" id="saveProfile">Save profile</button></section>
      <section class="panel"><h2>Favorite games</h2>${favs.length ? `<div class="cards">${favs.map(BV.Games.card).join('')}</div>` : '<div class="empty">No favorites yet. Open a game and choose Add favorite.</div>'}</section>
      <section class="panel"><h2>Achievements</h2><ul class="ach">${ach}</ul></section>`;
    BV.Games.bind(root);
    root.querySelector('#saveProfile').onclick = () => {
      const n = root.querySelector('#uName').value.trim(), b = root.querySelector('#uBio').value.trim();
      if (!/^[A-Za-z0-9_ ]{3,20}$/.test(n)) return BV.UI.toast('Username must be 3 to 20 letters, numbers, spaces or underscores.', 'err');
      const changed = n !== s.user.username || b !== s.user.bio;
      s.user.username = n; s.user.bio = b || 'No bio yet.'; BV.Storage.save();
      if (changed) BV.Ach.unlock('profile');
      BV.UI.toast('Profile saved.'); render();
    };
  }
  document.addEventListener('bv-games-loaded', render);
  document.addEventListener('bv-games-changed', render);
})();
