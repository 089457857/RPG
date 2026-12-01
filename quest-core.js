// 任務核心模組（屁眼王國、修仙共用）
// 只管「任務定義 → 追蹤進度 → 完成 → 領獎」，遊戲本身的東西（怪物、地圖、獎勵怎麼發）由遊戲端提供。
//
// 任務定義（defs 陣列的每一筆）：
//   { id, type: 'main'|'side'|'job'|'daily'|'ach', name, desc,
//     npc: 接任務的 NPC 名稱, to: 回報的 NPC（預設同 npc）,
//     req: { lv, prev: [任務 id], check: 'key' },   // 可以接的條件
//     done: 'key',                                  // 遊戲判斷「其實已經完成」（例如老玩家早就轉職過）
//     goals: [ { t: 'kill'|'item'|'map'|'lv'|'check'|..., n, mon, lv: [a,b], near, boss, map, id, src, rate, k, label } ],
//     cnt: '計數器名稱', n: 次數,                    // 成就用：累積計數到 n
//     reward: { ... 遊戲自己解讀 } }
//
// 角色身上的存檔：c.q = { a: 進行中 {id:[進度]}, d: 完成 {id:1}, n: 累積計數 {key:數字}, dy: 每日 {day, p, c}, ac: 已領取成就 {id:1} }
(function (root) {
  function make(cfg) {
    const defs = cfg.defs, Q = {};
    for (const d of defs) Q[d.id] = d;
    const lvOf = cfg.lvOf || (c => c.lv || 1), check = cfg.check || (() => false), dayOf = cfg.day || (() => new Date().toISOString().slice(0, 10));
    const ar = v => v == null ? null : [].concat(v);

    function st(c) {
      const q = c.q || (c.q = {});
      q.a = q.a || {}; q.d = q.d || {}; q.n = q.n || {}; q.ac = q.ac || {};
      q.dy = q.dy || { day: '', p: {}, c: {} };
      return q;
    }
    function roll(c) {   // 每日任務換日重置
      const q = st(c), day = dayOf();
      if (q.dy.day !== day) { q.dy = { day, p: {}, c: {} }; for (const d of defs) if (d.type === 'daily') q.dy.p[d.id] = d.goals.map(() => 0); return true; }
      for (const d of defs) if (d.type === 'daily' && !q.dy.p[d.id]) q.dy.p[d.id] = d.goals.map(() => 0);
      return false;
    }
    function goalVal(c, g, p, i) {   // 某個目標目前的進度（等級、條件類即時計算）
      if (g.t === 'lv') return Math.min(g.n, lvOf(c));
      if (g.t === 'check') return check(c, g.k) ? g.n : 0;
      return Math.min(g.n, (p && p[i]) || 0);
    }
    const goalsDone = (c, d, p) => d.goals.every((g, i) => goalVal(c, g, p, i) >= g.n);
    function reqOk(c, d) {
      const r = d.req || {}, q = st(c);
      if (r.lv && lvOf(c) < r.lv) return false;
      if (r.maxLv && lvOf(c) > r.maxLv) return false;
      if (r.prev && !ar(r.prev).every(p => q.d[p])) return false;
      if (r.check && !ar(r.check).every(k => check(c, k))) return false;
      return true;
    }
    // 狀態：locked 還不能接｜avail 可以接｜active 進行中｜ready 可以回報／領取｜done 完成
    function status(c, id) {
      const d = Q[id]; if (!d) return 'locked'; const q = st(c);
      if (d.type === 'daily') { roll(c); if (!reqOk(c, d)) return 'locked'; if (q.dy.c[id]) return 'done'; return goalsDone(c, d, q.dy.p[id]) ? 'ready' : 'active'; }
      if (d.type === 'ach') { if (q.ac[id]) return 'done'; if (d.goals) return goalsDone(c, d, null) ? 'ready' : 'active'; return (q.n[d.cnt] || 0) >= d.n ? 'ready' : 'active'; }
      if (q.d[id]) return 'done';
      if (d.done && check(c, d.done) && !q.a[id]) return 'done';
      if (q.a[id]) return goalsDone(c, d, q.a[id]) ? 'ready' : 'active';
      return reqOk(c, d) ? 'avail' : 'locked';
    }
    function prog(c, id) {   // [{label, cur, n}]
      const d = Q[id], q = st(c);
      if (d.type === 'ach' && !d.goals) return [{ label: d.label || d.desc, cur: Math.min(d.n, q.n[d.cnt] || 0), n: d.n }];
      const p = d.type === 'daily' ? (roll(c), q.dy.p[id]) : q.a[id];
      return d.goals.map((g, i) => ({ label: g.label || '', cur: goalVal(c, g, p, i), n: g.n }));
    }
    function match(c, g, ev) {
      if (g.t !== ev.t) return false;
      if (g.mon && !ar(g.mon).includes(ev.mon)) return false;
      if (g.map != null && !ar(g.map).includes(ev.map)) return false;
      if (g.lv && !(ev.lv >= g.lv[0] && ev.lv <= g.lv[1])) return false;
      if (g.near != null && !(ev.lv >= lvOf(c) - g.near)) return false;
      if (g.boss != null && !!ev.boss !== !!g.boss) return false;
      if (g.dark && !ev.dark) return false;
      if (g.id && g.id !== ev.id) return false;
      if (g.npc && g.npc !== ev.npc) return false;
      return true;
    }
    // 遊戲事件：{ t:'kill', mon, lv, boss, dark, map } { t:'item', id, n } { t:'map', map } { t:'death' } …
    // cnt: 這個事件要累加的成就計數器（陣列），預設是事件本身的 t
    function event(c, ev) {
      const q = st(c), n = ev.n || 1, changed = [];
      for (const k of ev.cnt || [ev.t]) q.n[k] = (q.n[k] || 0) + n;
      const bump = (d, p) => { let hit = false; d.goals.forEach((g, i) => { if (p[i] < g.n && match(c, g, ev)) { p[i] = Math.min(g.n, p[i] + n); hit = true; } }); if (hit) changed.push(d.id); };
      for (const id in q.a) if (Q[id]) bump(Q[id], q.a[id]);
      roll(c);
      for (const d of defs) if (d.type === 'daily' && !q.dy.c[d.id] && reqOk(c, d)) bump(d, q.dy.p[d.id]);
      for (const d of defs) if (d.type === 'ach' && !q.ac[d.id] && (ev.cnt || [ev.t]).includes(d.cnt) && (q.n[d.cnt] || 0) >= d.n && (q.n[d.cnt] || 0) - n < d.n) changed.push(d.id);
      return changed;
    }
    function accept(c, id) {
      const d = Q[id]; if (!d || d.type === 'daily' || d.type === 'ach') return { ok: false, msg: '這個任務不用接' };
      if (status(c, id) !== 'avail') return { ok: false, msg: '現在不能接這個任務' };
      st(c).a[id] = d.goals.map(() => 0); return { ok: true };
    }
    function abandon(c, id) { const q = st(c); if (!q.a[id]) return { ok: false }; delete q.a[id]; return { ok: true }; }
    function turnIn(c, id) {   // 主線／支線／轉職：回報給 NPC
      const d = Q[id]; if (!d || d.type === 'daily' || d.type === 'ach') return { ok: false, msg: '不能這樣回報' };
      if (status(c, id) !== 'ready') return { ok: false, msg: '任務還沒完成' };
      const q = st(c); delete q.a[id]; q.d[id] = 1; return { ok: true, reward: d.reward || {} };
    }
    function claim(c, id) {   // 每日／成就：在選單領獎
      const d = Q[id]; if (!d || (d.type !== 'daily' && d.type !== 'ach')) return { ok: false, msg: '這個任務要回去找 NPC 回報' };
      if (status(c, id) !== 'ready') return { ok: false, msg: '還沒達成' };
      const q = st(c); if (d.type === 'daily') q.dy.c[id] = 1; else q.ac[id] = 1; return { ok: true, reward: d.reward || {} };
    }
    function needDrops(c) {   // 身上任務還需要的掉落物
      const q = st(c), out = [];
      for (const id in q.a) { const d = Q[id]; if (!d) continue; d.goals.forEach((g, i) => { if (g.t === 'item' && q.a[id][i] < g.n) out.push({ q: id, g }); }); }
      return out;
    }
    const npcOf = d => d.to || d.npc;
    function forNpc(c, npc) {   // 這位 NPC 身上跟你有關的任務
      const out = [];
      for (const d of defs) { if (d.type === 'daily' || d.type === 'ach') continue; const s = status(c, d.id);
        if (s === 'avail' && d.npc === npc) out.push({ id: d.id, s });
        else if ((s === 'ready' || s === 'active') && npcOf(d) === npc) out.push({ id: d.id, s }); }
      return out;
    }
    function mark(c, npc) {   // NPC 頭上要不要顯示：'ready' 可回報 ＞ 'avail' 可接
      let m = null; for (const { s } of forNpc(c, npc)) { if (s === 'ready') return 'ready'; if (s === 'avail') m = 'avail'; } return m;
    }
    function list(c) {   // 任務選單用：{ type: [{id, s}] }
      const out = { main: [], side: [], job: [], daily: [], ach: [] };
      for (const d of defs) { const s = status(c, d.id); if (s === 'locked' && d.type !== 'ach') continue; (out[d.type] || (out[d.type] = [])).push({ id: d.id, s }); }
      return out;
    }
    function tracked(c) {   // 追蹤欄：進行中的主線／支線／轉職，加上未完成的每日
      const q = st(c), out = [];
      for (const id in q.a) if (Q[id]) out.push({ id, s: status(c, id) });
      for (const d of defs) if (d.type === 'daily') { const s = status(c, d.id); if (s === 'active' || s === 'ready') out.push({ id: d.id, s }); }
      return out;
    }
    return { Q, defs, st, roll, status, prog, event, accept, abandon, turnIn, claim, needDrops, forNpc, mark, list, tracked, goalsDone };
  }
  const QC = { make };
  if (typeof module !== 'undefined' && module.exports) module.exports = QC; else root.QuestCore = QC;
})(typeof window !== 'undefined' ? window : this);
