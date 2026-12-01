// 屁眼王國的任務資料：任務定義、任務掉落物表、獎勵說明
// 任務核心在 quest-core.js（修仙也會共用）
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./rpg-data') : root.RPGDATA;

  // ===== 怪物掉落物表 =====
  // 每種怪「會掉什麼」寫在這裡。現在只有任務需要時才掉（quest: true），
  // 之後要做成材料系統，把 quest 關掉、加上 sell（賣價）和用途就好。
  const NAMED = {
    slime: ['果凍史萊姆的黏液', '🟢'], shroom: ['發霉的蘑菇蓋', '🍄'], stump: ['樹墩的年輪', '🪵'], king: ['巨菇王的假髮', '👑'],
    snowslime: ['雪球史萊姆的雪球', '⚪'], frosthare: ['雪原跳兔的毛', '🐇'], crystalbug: ['冰晶蟲的殼', '💎'], snowfox: ['雪狐王的尾巴', '🦊'],
    icewolf: ['冰原狼的牙', '🐺'], fireslime: ['熔岩史萊姆的岩漿', '🔥'], emberbat: ['餘燼蝙蝠的翅膀', '🦇'],
    puffer: ['河豚兵的刺', '🐡'], seahorse: ['海馬騎士的馬鞍', '🐴'], coralguard: ['珊瑚守衛的珊瑚', '🪸'], crab: ['鐵甲巨蟹的鉗子', '🦀'], siren: ['深海人魚的鱗片', '🧜'],
  };
  const SUF = [[/史萊姆/, '黏液', '🟢'], [/蘑菇|菇/, '蘑菇蓋', '🍄'], [/樹|木|藤/, '樹皮', '🪵'], [/狐/, '尾巴', '🦊'], [/狼|犬|獸/, '牙', '🦷'], [/蟲|蠍|蟻|甲/, '殼', '🐚'],
    [/兔/, '毛', '🐇'], [/蝙蝠|鷹|鳥|鷲|翼/, '羽毛', '🪶'], [/蟹|蝦/, '鉗子', '🦀'], [/魚|鯊|鰻|人魚|海/, '鱗片', '🐟'], [/精靈|靈|魂|幽/, '碎片', '✨'], [/骨|骸|屍/, '骨頭', '🦴'], [/龍|蛇|蜥/, '鱗片', '🐉'], [/石|岩|像/, '碎石', '🪨']];
  const DROP = {};
  for (const [k, m] of Object.entries(D.MON)) {
    if (m.trial || m.rival || m.tpl) continue;
    let nm = NAMED[k];
    if (!nm) { const s = SUF.find(([re]) => re.test(m.name)); nm = [m.name + '的' + (s ? s[1] : '碎片'), s ? s[2] : '📦']; }
    DROP[k] = { id: 'qd:' + k, n: nm[0], icon: nm[1], quest: true, rate: m.boss ? 1 : .45 };
  }
  // 不屬於特定怪物的任務道具
  const QITEM = { proof: { n: '試煉之證', icon: '📜' }, bottle: { n: '漂流瓶', icon: '🍾' } };
  for (const k in DROP) QITEM[DROP[k].id] = { n: DROP[k].n, icon: DROP[k].icon };
  const itemName = id => (QITEM[id] || {}).n || '任務道具';
  const dropOf = mon => DROP[mon];

  const mn = k => D.MON[k].name;
  const kill = (mon, n, extra) => ({ t: 'kill', mon, n, label: `打倒「${[].concat(mon).map(mn).join('／')}」`, ...extra });
  const item = (id, n, src, rate) => ({ t: 'item', id, n, src, rate, label: `收集「${itemName(id)}」` });
  const qd = (mon, n) => item('qd:' + mon, n, { mon: [mon] });

  const defs = [];
  // ===== 主線 =====
  defs.push(
    { id: 'm1', type: 'main', name: '歡迎來到屁眼王國', npc: '商人 老陳', req: { lv: 1 },
      desc: '老陳：「新來的？先去村子右邊的蘑菇森林，把那些黏答答的史萊姆清一清，牠們一直跑來偷吃我的貨。」',
      goals: [kill('slime', 10)], reward: { lvx: .8, gold: 200, pot: 10 } },
    { id: 'm2', type: 'main', name: '發霉的午餐', npc: '商人 老陳', req: { lv: 3, prev: ['m1'] },
      desc: '老陳：「我的午餐被紅帽蘑菇搶走了，牠們把它頂在頭上當帽子。去把蘑菇蓋拿回來……對，發霉了我也要。」',
      goals: [qd('shroom', 8)], reward: { lvx: .6, gold: 400, eth: 10 } },
    { id: 'm3', type: 'main', name: '樹墩的怨念', npc: '商人 老陳', req: { lv: 6, prev: ['m2'] },
      desc: '老陳：「樹墩森林的樹墩很生氣，聽說是被砍了之後一直沒人道歉。你去……物理上跟牠們道歉。」',
      goals: [kill('stump', 15)], reward: { lvx: .6, gold: 800, home: 2 } },
    { id: 'm4', type: 'main', name: '巨菇王的假髮', npc: '商人 老陳', req: { lv: 10, prev: ['m3'] },
      desc: '老陳：「森林最深處的巨菇王一直頂著一頂很假的假髮，全村都在笑。去打倒牠，把假髮帶回來給大家看。」\n（打 Boss 要先靠近 Boss 按 ↑ 對話開戰。對了，10 等也可以去村裡找師傅拜師了。）',
      goals: [kill('king', 1, { boss: true }), qd('king', 1)], reward: { lvx: .5, gold: 2000, pot: 20 } },
    { id: 'm5', type: 'main', name: '去風語驛站', npc: '商人 老陳', to: '冰原嚮導 阿努克', req: { lv: 12, prev: ['m4'] },
      desc: '老陳：「村子已經教不了你了。往外走到風語驛站，找冰原嚮導阿努克，他會帶你去更遠的地方。」',
      goals: [{ t: 'map', map: 18, n: 1, label: '到達風語驛站' }], reward: { lvx: .3, gold: 1500 } },
    { id: 'm6', type: 'main', name: '雪原的見面禮', npc: '冰原嚮導 阿努克', req: { lv: 12, prev: ['m5'] },
      desc: '阿努克：「想去冰原？先證明你不會一出門就凍死。雪原入口的小傢伙們，去打倒 40 隻。」',
      goals: [kill(['snowslime', 'frosthare', 'crystalbug'], 40)], reward: { lvx: .6, gold: 3000, eth: 20 } },
    { id: 'm7', type: 'main', name: '雪狐王', npc: '冰原嚮導 阿努克', req: { lv: 15, prev: ['m6'] },
      desc: '阿努克：「雪狐丘的雪狐王最近很囂張，尾巴翹得比我的鼻子還高。去打倒牠，尾巴帶回來給我當圍巾。」',
      goals: [kill('snowfox', 1, { boss: true }), qd('snowfox', 1)], reward: { lvx: .6, gold: 6000, pot: 30 } },
  );
  // ===== 支線 =====
  defs.push(
    { id: 's1', type: 'side', name: '老錘的新鐵鎚', npc: '鐵匠 老錘', req: { lv: 8 },
      desc: '老錘：「我的鐵鎚柄斷了，聽說樹墩的年輪最耐敲。幫我收集 10 個，我請你喝……喝水。」',
      goals: [qd('stump', 10)], reward: { gold: 1500, home: 3 } },
    { id: 's2', type: 'side', name: '阿福想吃冰', npc: '雜貨商 阿福', req: { lv: 13 },
      desc: '阿福：「驛站好熱喔（其實不熱）。冰晶蟲的殼聽說可以拿來做剉冰，幫我弄 12 個！」',
      goals: [qd('crystalbug', 12)], reward: { lvx: .4, gold: 3000, pot: 20 } },
    { id: 's3', type: 'side', name: '老海的漂流瓶', npc: '船長 老海', req: { lv: 46 },
      desc: '老海：「年輕時我丟了 5 個漂流瓶，每個裡面都是我寫給初戀的信。聽說被珊瑚入口的海怪撿走了……拜託別打開來看。」',
      goals: [item('bottle', 5, { mon: ['puffer', 'seahorse', 'coralguard'] }, .3)], reward: { lvx: .5, gold: 30000, mat: { s1: 5 } } },
  );
  // ===== 轉職任務：每個職業的師傅出題，完成後才能接受轉職試煉 =====
  const JT = [null,
    { kl: 20, kn: 50, pn: 8, gold: 5000, say: '想轉職？先證明你不是只會原地揮武器。' },
    { kl: 35, kn: 70, pn: 12, gold: 20000, say: '二轉可不是鬧著玩的，讓我看看你的耐力。' },
    { kl: 50, kn: 90, bl: 45, gold: 60000, say: '三轉之前，你得先單挑一隻像樣的 Boss。' },
    { kl: 65, kn: 110, bl: 65, pn: 15, gold: 150000, say: '最後一轉了。讓我看看，你配不配得上這個名號。' }];
  for (const cls of Object.keys(D.CL)) {
    if (cls === 'novice' || !D.MASTERS[cls]) continue;
    const M = D.MASTERS[cls];
    for (let t = 1; t <= 4; t++) {
      const J = JT[t], goals = [{ t: 'kill', lv: [J.kl, 999], n: J.kn, label: `打倒 Lv ${J.kl} 以上的怪物` }];
      if (J.pn) goals.push(item('proof', J.pn, { lv: [J.kl, 999] }, .22));
      if (J.bl) goals.push({ t: 'kill', boss: true, lv: [J.bl, 999], n: 1, label: `打倒 Lv ${J.bl} 以上的 Boss` });
      defs.push({ id: `j${t}_${cls}`, type: 'job', tier: t, cls, name: `${['', '一', '二', '三', '四'][t]}轉的考驗`, npc: M.name,
        req: { lv: D.JOBLV[t], check: ['cls:' + cls, 'job:' + (t - 1)] }, done: 'jobAtLeast:' + t,
        desc: `${M.name}：「${J.say}」\n完成考驗後回來找我，就能接受轉職試煉，成為「${D.CL[cls].jobs[t]}」。`,
        goals, reward: { lvx: .3, gold: J.gold } });
    }
  }
  // ===== 每日任務（在任務選單領獎，每天 00:00 重置）=====
  defs.push(
    { id: 'd1', type: 'daily', name: '今日 KPI', req: { lv: 10 }, desc: '老闆說今天要清 100 隻怪，不然扣薪水。（怪物等級不能比你低超過 8 等）',
      goals: [{ t: 'kill', near: 8, n: 100, label: '打倒等級相近的怪物' }], reward: { lvx: .25, goldLv: 120, dia: 5 } },
    { id: 'd2', type: 'daily', name: 'Boss 打卡', req: { lv: 10 }, desc: '每天打一隻 Boss，Boss 遠離我。（Boss 等級不能比你低超過 15 等）',
      goals: [{ t: 'kill', boss: true, near: 15, n: 1, label: '打倒等級相近的 Boss' }], reward: { goldLv: 300, dia: 10 } },
    { id: 'd3', type: 'daily', name: '撿錢的快樂', req: { lv: 5 }, desc: '地上的錢不撿白不撿。',
      goals: [{ t: 'pick', id: 'gold', n: 40, label: '撿起金幣' }], reward: { pot: 20, eth: 20, dia: 3 } },
  );
  // ===== 成就（稱號之後再一起討論，先放暫定名稱）=====
  defs.push(
    { id: 'a_death1', type: 'ach', name: '人生第一坨', cnt: 'death', n: 1, desc: '第一次死掉，變成大便墳墓。', reward: { dia: 5, title: '新鮮的大便' } },
    { id: 'a_death100', type: 'ach', name: '大便之王', cnt: 'death', n: 100, desc: '死掉 100 次。地圖上到處都是你的墳墓。', reward: { dia: 30, title: '大便之王' } },
    { id: 'a_kill1k', type: 'ach', name: '除草機', cnt: 'kill', n: 1000, desc: '打倒 1,000 隻怪物。', reward: { dia: 10, title: '除草機' } },
    { id: 'a_kill10k', type: 'ach', name: '屠夫', cnt: 'kill', n: 10000, desc: '打倒 10,000 隻怪物。', reward: { dia: 30, title: '屠夫' } },
    { id: 'a_boss10', type: 'ach', name: 'Boss 打卡王', cnt: 'boss', n: 10, desc: '打倒 10 隻 Boss。', reward: { dia: 10, title: 'Boss 打卡王' } },
    { id: 'a_boss100', type: 'ach', name: 'Boss 剋星', cnt: 'boss', n: 100, desc: '打倒 100 隻 Boss。', reward: { dia: 30, title: 'Boss 剋星' } },
    { id: 'a_dark1', type: 'ach', name: '黑暗中的光', cnt: 'dark', n: 1, desc: '打倒一隻暗黑版 Boss。', reward: { dia: 20, title: '暗黑獵人' } },
    { id: 'a_lv100', type: 'ach', name: '百等大佬', goals: [{ t: 'lv', n: 100, label: '達到 Lv 100' }], desc: '達到 Lv 100。', reward: { dia: 30, title: '百等大佬' } },
    { id: 'a_job4', type: 'ach', name: '畢業了', goals: [{ t: 'check', k: 'jobAtLeast:4', n: 1, label: '完成四轉' }], desc: '完成四轉。', reward: { dia: 20, title: '四轉畢業生' } },
  );

  // 經驗獎勵以「任務等級」計算（接任務的等級＋3），高等玩家回頭解低等任務不會拿到一大堆經驗
  for (const d of defs) if (d.reward && d.reward.lvx && (d.type === 'main' || d.type === 'side' || d.type === 'job')) d.reward.qlv = ((d.req && d.req.lv) || 1) + 3;
  const expOf = (r, c) => r.lvx ? Math.max(1, Math.round(D.needExp(Math.min(c.lv, r.qlv || c.lv)) * r.lvx)) : 0;
  const check = (c, k) => {
    const [a, b] = String(k).split(':');
    if (a === 'cls') return c.cls === b;
    if (a === 'job') return (c.job || 0) === +b;
    if (a === 'jobAtLeast') return c.cls !== 'novice' && (c.job || 0) >= +b;
    return false;
  };
  // 台灣時間的日期（每日任務 00:00 重置）
  const day = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  // 獎勵說明文字
  const rewardText = (r, c) => {
    const out = [];
    if (r.lvx) out.push(`經驗 ${c ? expOf(r, c).toLocaleString() : ''}`);
    const g = (r.gold || 0) + (r.goldLv && c ? r.goldLv * c.lv : 0); if (g) out.push(`金幣 ${g.toLocaleString()}`); else if (r.goldLv) out.push('金幣（依等級）');
    if (r.dia) out.push(`💎 ${r.dia}`);
    if (r.pot) out.push(`紅藥 ×${r.pot}`); if (r.eth) out.push(`藍藥 ×${r.eth}`); if (r.home) out.push(`回城卷軸 ×${r.home}`);
    if (r.mat) for (const [k, v] of Object.entries(r.mat)) out.push(`${(D.MATN && D.MATN[k]) || k} ×${v}`);
    if (r.title) out.push(`稱號「${r.title}」`);
    return out.join('、');
  };
  const TYPEN = { main: '主線', side: '支線', job: '轉職', daily: '每日', ach: '成就' };
  const RQ = { expOf, defs, DROP, QITEM, itemName, dropOf, check, day, rewardText, TYPEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = RQ; else root.RPGQUEST = RQ;
})(typeof window !== 'undefined' ? window : this);
