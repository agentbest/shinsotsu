// 使い方: node tools/next-batch.js [本数=36] [--json]
// 就活ガイドの次に書く記事を plan.tsv から選ぶ（articles/ と drafts/ にあるものは除く）。
// 並び：テーマ別ハブ（検索の多い順に PRIORITY）をラウンドロビンで回し、1弾あたり約1/3を業界・職種・学部・状況別から混ぜる。
// 出力：6本ずつの組（同じハブの記事がなるべく同じ組に入る）。
const fs = require('fs'), path = require('path');
const G = path.join(__dirname, '..', '_guide');
const N = parseInt(process.argv[2], 10) || 36;
const PRIORITY = ['gakuchika', 'pr', 'motive', 'es', 'iq', 'interview', 'self', 'schedule', 'start', 'intern', 'test', 'axis', 'worry',
  'gd', 'company', 'naitei', 'mail', 'offerdoc', 'obog', 'online', 'dress', 'industry-basics', 'jobtype-basics', 'resume', 'event',
  'manner', 'phone', 'nyusha', 'balance'];
const tax = JSON.parse(fs.readFileSync(path.join(G, 'taxonomy.json'), 'utf8'));
const groupOf = {}; tax.groups.forEach((g, i) => g.hubs.forEach(([h]) => { groupOf[h] = i; }));
const plan = fs.readFileSync(path.join(G, 'plan.tsv'), 'utf8').replace(/\r/g, '').trim().split('\n').slice(1).map(l => { const [no, hub, slug, title] = l.split('\t'); return { no: +no, hub, slug, title }; });
const done = new Set(['articles', 'drafts'].flatMap(d => fs.existsSync(path.join(G, d)) ? fs.readdirSync(path.join(G, d)).filter(f => f.endsWith('.md')).map(f => f.replace(/\.md$/, '')) : []));
const todo = plan.filter(p => !done.has(p.slug));
const rr = hubs => { const q = Object.fromEntries(hubs.map(h => [h, todo.filter(p => p.hub === h)])); const out = []; while(hubs.some(h => q[h].length)) hubs.forEach(h => { if(q[h].length) out.push(q[h].shift()); }); return out; };
const topicHubs = PRIORITY.concat([...new Set(plan.map(p => p.hub))].filter(h => !PRIORITY.includes(h) && !/^(ind|job)-|^(faculty|grad-school|situation)$/.test(h)));
const otherHubs = [...new Set(plan.map(p => p.hub))].filter(h => !topicHubs.includes(h));
const topic = rr(topicHubs), other = rr(otherHubs);
let nOther = Math.min(Math.round(N / 3), other.length), nTopic = Math.min(N - nOther, topic.length);
if(nOther + nTopic < N) nOther = Math.min(N - nTopic, other.length);
const pick = [...topic.slice(0, nTopic), ...other.slice(0, nOther)];
pick.sort((a, b) => (groupOf[a.hub] - groupOf[b.hub]) || a.hub.localeCompare(b.hub) || a.no - b.no);
const chunks = [];
for(let i = 0; i < pick.length; i += 6) chunks.push(pick.slice(i, i + 6));
if(process.argv.includes('--json')) console.log(JSON.stringify(chunks.map(c => c.map(p => ({ slug: p.slug, hub: p.hub, title: p.title })))));
else {
  console.log(`未着手 ${todo.length}本（公開・下書き ${done.size}本）。次の ${pick.length}本：`);
  chunks.forEach((c, i) => console.log(`組${i + 1}: ` + c.map(p => p.slug).join(' ')));
}
