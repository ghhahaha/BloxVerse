/* App shell: sidebar, top bar, notifications, toasts, loading screen. Shared by every page. */
(function () {
  'use strict';
  window.BV = window.BV || {};
  const S = () => BV.Storage.state;
  const NAV = [
    ['index.html', 'Home', 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z', true],
    ['discover.html', 'Discover', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4 6l-2 6-6 2 2-6z', true],
    ['avatar.html', 'Avatar', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0z', false],
    ['marketplace.html', 'Marketplace', 'M4 7h16l-1 12H5zM8 7a4 4 0 0 1 8 0', false],
    ['inventory.html', 'Inventory', 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', false],
    ['studio.html', 'Studio', 'M14 3l7 7-4 1-9 9H4v-4l9-9z', false],
    ['profile.html', 'Profile', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2', true],
    ['settings.html', 'Settings', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8-3l2-1-2-4-2 1-2-1-1-2h-4l-1 2-2 1-2-1-2 4 2 1v2l-2 1 2 4 2-1 2 1 1 2h4l1-2 2-1 2 1 2-4-2-1z', true]
  ];
  const icon = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const page = () => (location.pathname.split('/').pop() || 'index.html');

  const UI = {
    esc, icon,
    toast(msg, kind) {
      let w = document.getElementById('toasts');
      if (!w) { w = document.createElement('div'); w.id = 'toasts'; document.body.appendChild(w); }
      const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg;
      w.appendChild(t); setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
    },
    rewardPop(n) {
      const el = document.createElement('div'); el.className = 'reward-pop'; el.textContent = '+' + n + ' Blocks';
      document.body.appendChild(el); setTimeout(() => el.remove(), 1600);
      const b = document.getElementById('balance'); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
    },
    confirm(title, text, okLabel) {
      return new Promise(res => {
        const m = document.createElement('div'); m.className = 'modal-back';
        m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row"><button class="btn ghost" data-v="0">Cancel</button><button class="btn danger" data-v="1">${esc(okLabel || 'Confirm')}</button></div></div>`;
        m.addEventListener('click', e => { const v = e.target.dataset && e.target.dataset.v; if (v !== undefined || e.target === m) { m.remove(); res(v === '1'); } });
        document.body.appendChild(m); m.querySelector('[data-v="0"]').focus();
      });
    },
    modal(html) {
      const m = document.createElement('div'); m.className = 'modal-back';
      m.innerHTML = `<div class="modal wide" role="dialog" aria-modal="true">${html}</div>`;
      m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
      document.body.appendChild(m); return m;
    },
    avatarLetter() { return esc((S().user.username || '?').charAt(0).toUpperCase()); },
    thumb(g) {
      const id = 'g' + g.id.replace(/\W/g, '');
      return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g.color}"/><stop offset="1" stop-color="#14121c"/></linearGradient></defs><rect width="320" height="180" fill="url(#${id})"/><g fill="${g.accent}" opacity=".9"><rect x="40" y="110" width="70" height="14" rx="3"/><rect x="130" y="85" width="60" height="14" rx="3"/><rect x="215" y="60" width="60" height="14" rx="3"/></g><g fill="#fff" opacity=".18"><rect x="50" y="124" width="50" height="40"/><rect x="140" y="99" width="40" height="65"/><rect x="225" y="74" width="40" height="90"/></g><rect x="150" y="58" width="22" height="26" rx="3" fill="#fff"/><rect x="154" y="64" width="4" height="4" fill="#14121c"/><rect x="164" y="64" width="4" height="4" fill="#14121c"/></svg>`;
    }
  };
  BV.UI = UI;

  BV.Notify = {
    push(text) { const s = S(); s.notifications.unshift({ t: Date.now(), text, read: false }); if (s.notifications.length > 50) s.notifications.length = 50; BV.Storage.save(); UI.toast(text); },
    unread() { return S().notifications.filter(n => !n.read).length; }
  };

  function build() {
    const cur = page(), s = S();
    const side = NAV.map(([href, label, d, live]) => live
      ? `<a class="nav-item${cur === href ? ' active' : ''}" href="${href}">${icon(d)}<span>${label}</span></a>`
      : `<span class="nav-item soon" title="Coming in a later build stage" aria-disabled="true">${icon(d)}<span>${label}</span><em>Soon</em></span>`).join('');
    const bottom = NAV.filter(n => n[3]).slice(0, 4).map(([href, label, d]) => `<a class="${cur === href ? 'active' : ''}" href="${href}">${icon(d)}<span>${label}</span></a>`).join('') + `<a class="${cur === 'settings.html' ? 'active' : ''}" href="settings.html">${icon(NAV[7][2])}<span>Settings</span></a>`;
    const shell = document.createElement('div'); shell.className = 'shell';
    shell.innerHTML = `
      <aside class="sidebar" id="sidebar"><a class="brand" href="index.html"><span class="logo"></span>BlockVerse</a><nav>${side}</nav><p class="side-note">Local mode: your data lives on this device.</p></aside>
      <div class="main-col">
        <header class="topbar">
          <button class="icon-btn menu-btn" id="menuBtn" aria-label="Open menu">${icon('M4 6h16M4 12h16M4 18h16')}</button>
          <form class="search" id="searchForm" role="search"><input id="searchInput" type="search" placeholder="Search games" aria-label="Search games" autocomplete="off"></form>
          <div class="top-right">
            <button class="pill" id="balanceBtn" title="Your Blocks balance and history"><span class="coin"></span><b id="balance">${s.blocks.toLocaleString()}</b></button>
            <div class="notif-wrap"><button class="icon-btn" id="notifBtn" aria-label="Notifications">${icon('M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 0 0 4 0')}<i class="dot" id="notifDot"></i></button><div class="notif-panel" id="notifPanel" hidden></div></div>
            <a class="avatar-chip" href="profile.html" aria-label="Your profile" id="avatarChip">${UI.avatarLetter()}</a>
          </div>
        </header>
        <main id="content"></main>
      </div>
      <nav class="bottom-nav" aria-label="Primary">${bottom}</nav>`;
    const content = document.getElementById('page');
    document.body.prepend(shell);
    shell.querySelector('#content').appendChild(content);
    content.hidden = false;

    shell.querySelector('#menuBtn').onclick = () => shell.querySelector('#sidebar').classList.toggle('open');
    shell.querySelector('#content').onclick = () => shell.querySelector('#sidebar').classList.remove('open');
    shell.querySelector('#searchForm').onsubmit = e => {
      e.preventDefault(); const q = shell.querySelector('#searchInput').value.trim();
      if (page() === 'discover.html' || page() === 'index.html') { document.dispatchEvent(new CustomEvent('bv-search', { detail: q })); }
      else location.href = 'discover.html?q=' + encodeURIComponent(q);
    };
    shell.querySelector('#searchInput').addEventListener('input', e => document.dispatchEvent(new CustomEvent('bv-search', { detail: e.target.value.trim() })));
    shell.querySelector('#balanceBtn').onclick = showWallet;
    const np = shell.querySelector('#notifPanel');
    shell.querySelector('#notifBtn').onclick = e => {
      e.stopPropagation(); np.hidden = !np.hidden;
      if (!np.hidden) { renderNotifs(np); S().notifications.forEach(n => n.read = true); BV.Storage.save(); }
    };
    document.addEventListener('click', e => { if (!np.contains(e.target)) np.hidden = true; });
    BV.Storage.onChange(refreshChrome);
    refreshChrome();
  }
  function renderNotifs(p) {
    const n = S().notifications;
    p.innerHTML = n.length ? n.slice(0, 15).map(x => `<div class="notif${x.read ? '' : ' new'}">${esc(x.text)}<small>${new Date(x.t).toLocaleString()}</small></div>`).join('') : '<div class="empty small">No notifications yet.</div>';
  }
  function refreshChrome() {
    const b = document.getElementById('balance'); if (b) b.textContent = S().blocks.toLocaleString();
    const d = document.getElementById('notifDot'); if (d) d.style.display = BV.Notify.unread() ? 'block' : 'none';
    const a = document.getElementById('avatarChip'); if (a) a.textContent = S().user.username.charAt(0).toUpperCase();
  }
  function showWallet() {
    const d = BV.Currency.dailyInfo();
    const rows = S().transactions.slice(0, 20).map(t => `<li><span>${esc(t.reason)}<small>${new Date(t.t).toLocaleString()}</small></span><b class="${t.amount < 0 ? 'neg' : 'pos'}">${t.amount > 0 ? '+' : ''}${t.amount}</b></li>`).join('');
    const m = UI.modal(`<h3>Wallet</h3><p class="big-bal"><span class="coin"></span>${S().blocks.toLocaleString()} Blocks</p>
      <button class="btn primary" id="claimBtn" ${d.claimed ? 'disabled' : ''}>${d.claimed ? 'Daily reward claimed' : 'Claim daily reward (+' + d.reward + ')'}</button>
      <h4>Recent transactions</h4><ul class="tx">${rows}</ul><div class="row"><button class="btn ghost" data-close>Close</button></div>`);
    m.querySelector('#claimBtn').onclick = e => {
      const r = BV.Currency.claimDaily();
      if (!r.ok) return UI.toast(r.error, 'err');
      e.target.disabled = true; e.target.textContent = 'Daily reward claimed'; m.remove(); showWallet();
    };
  }

  async function boot() {
    const ls = document.createElement('div'); ls.id = 'loading'; ls.innerHTML = '<div class="spinner"></div><p>Loading BlockVerse</p>';
    document.body.appendChild(ls);
    applyTheme();
    try { await BV.Ach.init(); } catch (e) { console.error(e); }
    build();
    if (!BV.Storage.healthy) UI.toast('Your browser is blocking storage. Progress will not be saved.', 'err');
    BV.Ach.unlock('welcome');
    document.dispatchEvent(new Event('bv-ready'));
    setTimeout(() => { ls.classList.add('done'); setTimeout(() => ls.remove(), 400); }, 250);
  }
  function applyTheme() {
    const s = S().settings;
    document.documentElement.dataset.theme = s.dark ? 'dark' : 'light';
    document.documentElement.dataset.perf = s.perf ? '1' : '0';
  }
  BV.applyTheme = applyTheme;
  document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('error', e => console.error('BlockVerse error:', e.message));
})();
