/* Blocks currency: balance, transactions, daily reward, achievements. */
(function () {
  'use strict';
  const S = () => BV.Storage.state;
  const today = () => new Date().toISOString().slice(0, 10);
  const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);

  function log(amount, reason) {
    const s = S(); s.transactions.unshift({ t: Date.now(), amount, reason });
    if (s.transactions.length > 200) s.transactions.length = 200;
  }
  const Currency = {
    get balance() { return S().blocks; },
    earn(amount, reason) {
      amount = Math.floor(amount);
      if (!(amount > 0)) return false;
      S().blocks += amount; log(amount, reason || 'Reward'); BV.Storage.save();
      BV.UI && BV.UI.rewardPop(amount); return true;
    },
    spend(amount, reason) {
      amount = Math.floor(amount);
      if (!(amount > 0) || S().blocks < amount) return false;
      S().blocks -= amount; log(-amount, reason || 'Purchase'); BV.Storage.save(); return true;
    },
    dailyInfo() {
      const d = S().daily, claimed = d.last === today();
      const next = (claimed || d.last === yesterday() ? d.streak : 0) + (claimed ? 0 : 1);
      return { claimed, streak: d.streak, reward: 50 + 10 * Math.min(Math.max(next, 1) - 1, 6) };
    },
    claimDaily() {
      const d = S().daily;
      if (d.last === today()) return { ok: false, error: 'Already claimed today. Come back tomorrow.' };
      d.streak = d.last === yesterday() ? d.streak + 1 : 1;
      d.last = today();
      const reward = 50 + 10 * Math.min(d.streak - 1, 6);
      this.earn(reward, 'Daily reward (day ' + d.streak + ')');
      if (d.streak >= 7) BV.Ach && BV.Ach.unlock('streak7');
      BV.Ach && BV.Ach.unlock('firstDaily');
      return { ok: true, reward, streak: d.streak };
    }
  };

  let defs = [];
  const Ach = {
    async init() {
      try { const r = await fetch('data/achievements.json'); defs = await r.json(); } catch (e) { console.error('Achievements failed to load', e); }
    },
    get list() { return defs; },
    unlock(id) {
      const s = S(); if (s.achievements[id]) return false;
      const a = defs.find(x => x.id === id); if (!a) return false;
      s.achievements[id] = Date.now();
      BV.Notify.push('Achievement unlocked: ' + a.name + ' (+' + a.reward + ' Blocks)');
      Currency.earn(a.reward, 'Achievement: ' + a.name);
      return true;
    }
  };
  BV.Currency = Currency; BV.Ach = Ach;
})();
