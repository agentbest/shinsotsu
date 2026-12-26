// 使い方: このフォルダで  node fetch-jobs.js  を実行すると、
// Airtable「求人DB（求人票）」を取得して data/jobs.json を書き出します。
// そのあと  node rebuild.js  で index.html / apply.html に反映されます。
//
// ★ jobsite（中途）の fetch-jobs.js の写し。違いは「新卒・インターンだけを書き出す」ことだけ。
//    jobsite は全件（56MB）を .gitignore にしているが、こちらは data/jobs.json をコミットするので、
//    中途を混ぜると Public リポジトリが一気に膨らむ。中途を落とす最終的な担保は rebuild.js の newGradOnly()。
//    列を足すときは jobsite 側と両方直すこと。毎朝 .github/workflows/update-jobs.yml が回す（2026-10-15〜）。
//
// ★ このリポジトリは Public です。トークンをこのファイルに書かないでください。
//    トークンは次の順で探します:
//      1) 環境変数 AIRTABLE_TOKEN
//      2) このフォルダの airtable.local.json（{"token":"pat..."} ・.gitignore 済み）
//      3) ..\bes-crm\config.js（同じ端末に BES CRM がある場合）

const fs = require('fs'), path = require('path');

const BASE_ID   = 'appYkc36EvioYoL1A';   // base「人材紹介事業」
const TABLE_ID  = 'tblyPZZasXTM2tcrV';   // table「求人DB（求人票）」
const dir = __dirname;

/* ---------- トークンの取得 ---------- */
function findToken(){
  if(process.env.AIRTABLE_TOKEN) return process.env.AIRTABLE_TOKEN;
  const local = path.join(dir, 'airtable.local.json');
  if(fs.existsSync(local)){
    try{ const t = JSON.parse(fs.readFileSync(local, 'utf8')).token; if(t) return t.trim(); }catch(e){}
  }
  const crmConfig = path.join(dir, '..', 'bes-crm', 'config.js');
  if(fs.existsSync(crmConfig)){
    try{ const t = require(crmConfig).AIRTABLE_TOKEN; if(t) return t; }catch(e){}
  }
  return null;
}
const TOKEN = findToken();
if(!TOKEN){
  console.error('Airtableのトークンが見つかりません。airtable.local.json に {"token":"pat..."} を置いてください。');
  process.exit(1);
}

/* ---------- fieldId → jobs.json のキー（README の対応表どおり） ---------- */
const F = {
  title:            'fldp0GXKIkufwPQFF', // 求人タイトル(表示)・数式
  company:          'fldoQsYnH5W90qiKW', // 会社名（リンク）→ 名前に解決する
  position:         'fldwyqGnE2veXVaJo',
  employment:       'fldKceIwtiUSMmZaH',
  kubun:            'fldZrrfEai4UaVtNV',
  salaryMin:        'fld8g1uhuhAhkVxjS',
  salaryMax:        'fldIaQVH5rsmzoo9Y',
  salaryRaw:        'fldeGeORYsBiYJNIF',
  location:         'fldsIgsArolZDt1I5',
  workHours:        'fldrDT2UQOqO0L06f',
  holidays:         'fldK16PPXO2RZO011',
  benefits:         'fldUNtnN6ueSqeWvU',
  jobContent:       'fldxZH1FmlN0WYMbK',
  must:             'fld3mrIQScRgqWHox',
  welcome:          'fldwxt81X7jzHvF5H',
  idealPerson:      'fldy4cP88TI3Ihht1',
  selectionProcess: 'fldEQcK7fBwNps0tC',
  jobCategory:      'flduLYPcGIpxSpFHg',
  industry:         'fldBZFa0Fa2iS072D', // 業界カテゴリ（リンク）→ 名前に解決する
  companyInfo:      'fld4cEbkkOP57tEqT',
  url:              'fldcZfB9BkIPXNi0Z',
  companyAddress:   'fldSfExGKjQUFanwx',
  listedStatus:     'fld4KFQmkPBfCiczK',
  gradYear:         'fldPJIVJ0Tv4TQwaN', // 新卒サイトが使う。落とさないこと
  tags:             'fldYNSqarLLDERI0a', // タグ（複数選択）。タグ検索の元。落とさないこと
  prefs:            'flddnoD5qZtuAISOO', // 勤務地（都道府県）。複数選択。エリア絞り込みの正データ（2026-09-22新設）
  addrZip:          'fld9kUdNiRQk8y9MP', // 勤務地_郵便番号（2026-11-24新設。主な勤務地の住所を4列に分けたもの＝構造化データの住所の正）
  addrPref:         'fldXJHqmxCSu7EKBL', // 勤務地_都道府県（単一選択）
  addrCity:         'fld9UJZuRs9AMFL5c', // 勤務地_市区町村
  addrStreet:       'fldfXqgtB0KhDgGx4', // 勤務地_番地・建物
  status:           'fldLFxYGKjXQPoZsd', // 募集状況（空／募集中／募集停止）。募集停止はサイトに載せない（2026-10-11新設）
};
/* 求人票の細かい項目（2026-12-26新設の22列）。値があるものだけ job.detail に入れる。画面は template.html の detailParts() */
const DF = {
  probation:        'fld007YMxPGJmotRJ', // 試用期間
  probationMonths:  'fldjoz4eIVWtaqgwC', // 試用期間（月数）
  probationTerms:   'fldZKJmZ9ySxZuqfm', // 試用期間中の条件（単一選択）
  insurance:        'fldOxgvrfY3U5OdKh', // 加入保険
  smoking:          'fld9mGnHHC3nGLjA7', // 受動喫煙対策
  allowances:       'fldNVvbEO7wbYHUhJ', // 諸手当
  pension:          'fldszLTFjO6eoWCFi', // 退職金・企業年金（単一選択）
  workSystem:       'fld6TOOBBAAX6gn1K', // 勤務制度（単一選択）
  coreTime:         'fldepvOSREMJRhqLx', // コアタイム
  breakMin:         'fldJq1zKjWtv4xP6d', // 休憩（分）
  holidaysYear:     'fld1E3u5rgBpAEUO1', // 年間休日数
  holidayType:      'fldW3PFzLqYeVHskz', // 休日制度（単一選択）
  fixedOvertime:    'fld3cEMiZ8WuD8fsR', // 固定残業（時間）
  bonus:            'fld7CeSbiozZlQGPN', // 賞与（年回数）
  raise:            'fldmJKW6ZwLv8N1tJ', // 昇給（年回数）
  access:           'fld4n8WSF6M4yvo7w', // アクセス
  transfer:         'fld0bUS9OxxheNLUY', // 転勤（単一選択）
  changeScope:      'fldykUITioIPcWKBO', // 変更の範囲（就業場所）
  background:       'fldRhPxReUn4wU7TF', // 募集背景
  dept:             'fldDVp4Ywz6EkB86n', // 配属部署
  devEnv:           'fldwh201uktnVIvAZ', // 開発環境
  career:           'fldHpuDTwoWAJsyWW', // キャリアパス
};
const CO_TABLE = 'tblBNNH9sJjldPmZZ', CO_NAME = 'fld03vEbeabi8IQDN';
const IND_TABLE = 'tblfn5HIG6pPiQ2LE', IND_NAME = 'fldXKyZtMheTlkX1r';

/* 本文の「募集終了日時 2026-09-30 …」「募集終了日：2026年9月30日」を YYYY-MM-DD で返す。無ければ null */
function endDateOf(text){
  const m = String(text).match(/募集終了日時?\s*[:：]?\s*(\d{4})[-\/年](\d{1,2})[-\/月](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function listAll(table, fields){
  const out = [];
  let offset;
  do{
    const u = new URL(`https://api.airtable.com/v0/${BASE_ID}/${table}`);
    u.searchParams.set('pageSize', '100');
    u.searchParams.set('returnFieldsByFieldId', 'true');
    fields.forEach(f => u.searchParams.append('fields[]', f));
    if(offset) u.searchParams.set('offset', offset);
    const res = await fetch(u, { headers: { Authorization: `Bearer ${TOKEN}` } });
    const j = await res.json();
    if(!res.ok) throw new Error(`${res.status} ${JSON.stringify(j).slice(0, 300)}`);
    out.push(...j.records);
    offset = j.offset;
    process.stdout.write(`\r  取得中... ${out.length}件`);
    await sleep(210);
  }while(offset);
  process.stdout.write('\n');
  return out;
}

// ルックアップ列は配列で返る。中身をひとつの文字列にする
function flat(v){
  if(v === undefined || v === null) return null;
  const a = (Array.isArray(v) ? v : [v]).filter(x => x !== null && x !== undefined && x !== '');
  if(!a.length) return null;
  return a.map(x => (typeof x === 'object' ? (x.name || '') : x)).join(' / ') || null;
}

(async () => {
  console.log('求人DB（企業）を取得しています');
  const cos = await listAll(CO_TABLE, [CO_NAME]);
  const coName = new Map(cos.map(r => [r.id, r.fields[CO_NAME] || '']));

  console.log('業界マスタを取得しています');
  const inds = await listAll(IND_TABLE, [IND_NAME]);
  const indName = new Map(inds.map(r => [r.id, r.fields[IND_NAME] || '']));

  console.log('求人DB（求人票）を取得しています');
  const recs = await listAll(TABLE_ID, Object.values(F).concat(Object.values(DF)));

  const jobs = [];
  let skipped = 0;
  /* 募集停止の扱い（2026-10-11）。行は消さずに「募集状況」を募集停止にする運用。
     本文に「募集終了日時 YYYY-MM-DD」があって過ぎている求人も載せない（キャリアバンク由来の書式）。 */
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // JST
  const closed = [], expired = [];
  for(const r of recs){
    const f = r.fields;
    const title = (f[F.title] || '').trim();
    // CSVのヘッダー行が混入したレコードなどは載せない
    if(!title || title === '求人タイトル' || title.replace(/^﻿/, '') === '求人タイトル'){ skipped++; continue; }
    if(flat(f[F.status]) === '募集停止'){ closed.push(r.id); continue; }
    const end = endDateOf([f[F.jobContent], f[F.title], f[F.selectionProcess]].filter(Boolean).join('\n'));
    if(end && end < today){ expired.push(`${r.id} ${end} ${title.slice(0, 40)}`); continue; }
    const job = {
      id: r.id,
      title,
      company: (f[F.company] || []).map(id => coName.get(id)).filter(Boolean).join(' / ') || null,
      companyId: (f[F.company] || [])[0] || null,   // 企業ページ（company/<企業ID>/）へのリンク。data/companies.json の id / aliases と突き合わせる
      position: f[F.position] ?? null,
      employment: flat(f[F.employment]),
      kubun: flat(f[F.kubun]),
      salaryMin: f[F.salaryMin] ?? null,
      salaryMax: f[F.salaryMax] ?? null,
      salaryRaw: f[F.salaryRaw] ?? null,
      location: f[F.location] ?? null,
      workHours: f[F.workHours] ?? null,
      holidays: f[F.holidays] ?? null,
      benefits: f[F.benefits] ?? null,
      jobContent: f[F.jobContent] ?? null,
      must: f[F.must] ?? null,
      welcome: f[F.welcome] ?? null,
      idealPerson: f[F.idealPerson] ?? null,
      selectionProcess: f[F.selectionProcess] ?? null,
      jobCategory: flat(f[F.jobCategory]),
      industry: (f[F.industry] || []).map(id => indName.get(id)).filter(Boolean),
      companyInfo: flat(f[F.companyInfo]),
      url: flat(f[F.url]),
      companyAddress: flat(f[F.companyAddress]),
      listedStatus: flat(f[F.listedStatus]),
      createdAt: r.createdTime,
    };
    /* 細かい項目。空の求人は detail を持たない */
    const detail = {};
    for(const k of Object.keys(DF)){
      const v = f[DF[k]];
      if(v === undefined || v === null || v === '') continue;
      const x = typeof v === 'string' ? v : (typeof v === 'object' && v.name ? v.name : v);
      if(x !== null && x !== undefined && x !== '') detail[k] = x;
    }
    if(Object.keys(detail).length) job.detail = detail;
    const gy = (f[F.gradYear] || []).map(x => (typeof x === 'object' ? x.name : x)).filter(Boolean);
    if(gy.length) job.gradYear = gy;
    /* タグ。Airtableの複数選択なので配列で返る。data/tags.json（node fetch-tags.js）と組で使う */
    const tg = (f[F.tags] || []).map(x => (typeof x === 'object' ? x.name : x)).filter(Boolean);
    if(tg.length) job.tags = tg;
    /* 勤務地（都道府県）。⚠ サイトはこの列が入っている求人では本文からの推測をしない */
    const pf = (f[F.prefs] || []).map(x => (typeof x === 'object' ? x.name : x)).filter(Boolean);
    if(pf.length) job.prefs = pf;
    /* 勤務地_郵便番号／都道府県／市区町村／番地・建物（2026-11-24〜）。都道府県が入っているときだけ addr にする */
    const av = k => { const v = f[F[k]]; return String(v && typeof v === 'object' ? (v.name || '') : (v || '')).trim(); };
    if(av('addrPref')) job.addr = { zip: av('addrZip').replace(/^〒\s*/, ''), pref: av('addrPref'), city: av('addrCity'), street: av('addrStreet') };
    jobs.push(job);
  }

  if(closed.length) console.log(`  募集停止の求人を ${closed.length}件 除外しました（Airtable の「募集状況」）`);
  if(expired.length){
    console.log(`  ⚠ 本文の募集終了日時を過ぎた求人を ${expired.length}件 除外しました。Airtable で「募集状況」を募集停止にしてください:`);
    expired.forEach(x => console.log('    ' + x));
  }

  /* 新卒・インターンだけ残す（rebuild.js の KEEP と同じ）。区分が空の求人は中途サイトに出るので数だけ出す */
  const all = jobs.length, noKubun = jobs.filter(j => !j.kubun).length;
  jobs.splice(0, jobs.length, ...jobs.filter(j => ['新卒', 'インターン'].includes(j.kubun)));
  console.log(`  全${all}件のうち 新卒・インターン ${jobs.length}件を残しました` + (noKubun ? `（区分が空の ${noKubun}件は中途サイトに出ます）` : ''));

  const out = path.join(dir, 'data', 'jobs.json');
  fs.writeFileSync(out, JSON.stringify(jobs), 'utf8');
  const by = {};
  jobs.forEach(j => { by[j.kubun || '(区分なし)'] = (by[j.kubun || '(区分なし)'] || 0) + 1; });
  console.log(`\ndata/jobs.json を書き出しました: ${jobs.length}件（${(fs.statSync(out).size/1024/1024).toFixed(1)}MB）`);
  console.log('  区分:', Object.entries(by).map(([k,v]) => `${k} ${v}件`).join(' / '));
  if(skipped) console.log(`  ⚠ 求人タイトルが空／ヘッダー行のレコードを ${skipped}件 除外しました（Airtableで削除してください）`);
  console.log('  会社名リンクなし:', jobs.filter(j => !j.company).length, '件');
  const noPref = jobs.filter(j => !(j.prefs || []).length).length;
  console.log(`  勤務地（都道府県）あり: ${jobs.length - noPref}件 / 空 ${noPref}件`
    + (noPref ? '（空の求人はサイトが勤務地の原文から推測します。エリアで正しく出したい求人はこの列を埋めてください）' : ''));
  const tagged = jobs.filter(j => j.tags && j.tags.length);
  const nDetail = jobs.filter(j => j.detail).length;
  console.log('  細かい項目（試用期間・年間休日など）あり:', nDetail, '件');
  if(!nDetail) console.log('  ⚠ 細かい項目が1件も入っていません（DF の列IDか、取得する列の指定を確認してください）');
  console.log('  タグあり:', tagged.length, '件（1件あたり平均',
    tagged.length ? (tagged.reduce((a, j) => a + j.tags.length, 0) / tagged.length).toFixed(1) : 0, 'タグ）');
  if(jobs.length - tagged.length){
    console.log(`  ⚠ タグが空の求人が ${jobs.length - tagged.length}件あります。` +
      '端末0\\【求人DB】AirTable｜DB加工用\\05_タグ自動付与_20260906\\ の 03_apply-tags.js を回してください。');
  }
  console.log('\n次は  node fetch-tags.js  →  node rebuild.js  を実行してください。');
})().catch(e => { console.error('\nERROR', e.message); process.exit(1); });
