/* Settings page: preferences, backup/restore, delete local data. */
(function () {
  'use strict';
  const S = () => BV.Storage.state;
  function render() {
    const root = document.getElementById('settingsRoot'); if (!root) return;
    const s = S().settings;
    const slider = (k, label) => `<label class="set">${label}<span><input type="range" min="0" max="100" value="${s[k]}" data-k="${k}"><output>${s[k]}</output></span></label>`;
    root.innerHTML = `
      <section class="panel"><h2>Graphics and performance</h2>
        <label class="set">Graphics quality<select data-k="quality">${['low', 'medium', 'high'].map(q => `<option ${s.quality === q ? 'selected' : ''}>${q}</option>`).join('')}</select></label>
        <label class="set">Performance mode<input type="checkbox" data-k="perf" ${s.perf ? 'checked' : ''}></label>
        <label class="set">Dark theme<input type="checkbox" data-k="dark" ${s.dark ? 'checked' : ''}></label></section>
      <section class="panel"><h2>Audio and controls</h2>
        ${slider('sound', 'Sound volume')}${slider('music', 'Music volume')}${slider('camSens', 'Camera sensitivity')}${slider('touchSens', 'Mobile control sensitivity')}</section>
      <section class="panel"><h2>Your data</h2><p class="hint">Everything is stored in this browser. Export a backup before clearing browser data or switching devices.</p>
        <div class="row wrap"><button class="btn primary" id="exp">Export account data</button><button class="btn ghost" id="imp">Import account data</button><input type="file" id="impFile" accept="application/json" hidden></div></section>
      <section class="panel"><h2>Reset</h2><div class="row wrap"><button class="btn ghost" id="reset">Reset settings</button><button class="btn danger" id="wipe">Delete local data</button></div></section>`;
    root.querySelectorAll('[data-k]').forEach(el => el.addEventListener('input', () => {
      const k = el.dataset.k; s[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
      if (el.type === 'range') el.nextElementSibling.textContent = el.value;
      BV.Storage.save(); BV.applyTheme();
    }));
    root.querySelector('#reset').onclick = () => { Object.assign(S().settings, BV.Storage.defaults().settings); BV.Storage.save(); BV.applyTheme(); render(); BV.UI.toast('Settings reset.'); };
    root.querySelector('#exp').onclick = async () => {
      try { BV.Storage.download('blockverse-backup-' + new Date().toISOString().slice(0, 10) + '.json', await BV.Storage.exportAll()); BV.Ach.unlock('backup'); BV.UI.toast('Backup downloaded.'); }
      catch (e) { console.error(e); BV.UI.toast('Export failed: ' + e.message, 'err'); }
    };
    root.querySelector('#imp').onclick = () => root.querySelector('#impFile').click();
    root.querySelector('#impFile').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      if (!await BV.UI.confirm('Replace your data?', 'Importing replaces your current Blocks, items, settings and projects with the backup.', 'Import')) { e.target.value = ''; return; }
      try { await BV.Storage.importAll(JSON.parse(await f.text())); BV.applyTheme(); BV.UI.toast('Backup restored.'); render(); }
      catch (err) { console.error(err); BV.UI.toast('Import failed: ' + err.message, 'err'); }
      e.target.value = '';
    };
    root.querySelector('#wipe').onclick = async () => {
      if (!await BV.UI.confirm('Delete all local data?', 'This permanently removes your profile, Blocks, items, projects and settings from this browser. Export a backup first if you want to keep them.', 'Delete everything')) return;
      await BV.Storage.wipe(); BV.applyTheme(); BV.UI.toast('Local data deleted.'); render();
    };
  }
  document.addEventListener('bv-ready', render);
})();
