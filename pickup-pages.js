/* おすすめ企業特集（/pickup/）— 2026-12-20
   ハチワレさん「おすすめ企業特集について各ドメイン各サイトで用意してほしい。各ドメインに合う求人が掲載されるように」
   「新卒はヤマシタとかLTSがある」「プレックスも」。jobs.agent-best.net のテーマ別特集（jobsite の pickup-pages.js の featurePage）と同じ形・同じ見た目。

   pickup-src/feature.json（載せる会社・選んだ理由・FAQ）＋ _style.html（jobsite の写し）＋ _why.html（相談する理由・学生向け）
        ↓ rebuild.js → static-pages.js の build() から build(root, 掲載中の求人, ヘルパー) を呼ぶ
   pickup/index.html → sitemap.xml に入る

   ⚠ 守ること（jobsite の pickup の決まりと同じ）
   - 載せるのは当社と直接取引している会社だけ（feature.json の companies）。ここに無い会社を足さない。
   - 求人は data/jobs.json のうち、このサイトに掲載中の新卒・インターン求人だけ（企業名の完全一致）。掲載が終わった求人は毎回の再生成で外れる。
   - 掲載中の求人が0件の会社はカードごと外す（「募集中」と書いているため）。載る会社が2社未満ならページを作らない（pickup/ ごと消す）。
   - 文章は公開情報だけ。エージェント向け情報・非公開求人・確かめられない数字（No.1・実績数）・企業の応募ページへのリンク・直接応募だけの特典・出典のATS名や媒体名は書かない。
     年齢・性別・学歴を理由に書かない。「直接取引」を打ち出しの言葉に使わない。中途の年収の話は書かない（求人の行にも年収は出さず、区分と卒業年だけ出す）。
   - 画像は jobsite と同じ特集用オリジナル（AI生成・assets/pickup-visuals/）。実際の企業施設・社員と書かない。人物写真は使わない。
   - 出典URLは手元のメモに置き、このリポジトリ（Public）には入れない。 */
const fs = require('fs'), path = require('path');

const GA = 'G-1XXMP8Y1B4';
const IMG = (key, w = 1200) => '/assets/pickup-visuals/' + key + '-' + (w <= 800 ? 640 : 1536) + '.webp';
const VIS = { hero: 'architecture', about: 'executive', closing: 'architecture' };
const VIS_ALT = { architecture: 'ガラス建築と朝の光', executive: '都市を見渡すワークスペース' };
const alt = k => VIS_ALT[k] + '（AI生成のイメージ・実際の企業施設ではありません）';

/* 求人の行に出すラベル（区分と卒業年）。卒業年は Airtable の「対象卒業年」が正、空なら求人名から拾う（template.html と同じ考え方） */
function gradLabel(j, name){
  const g = (j.gradYear || []).filter(Boolean);
  if(g.length) return g.join('・');
  const m = [...new Set((String(name) + ' ' + String(j.title || '')).match(/2[0-9]卒/g) || [])];
  return m.join('・');
}

/* 特集に載せる卒業年の判定（feature.json の onlyGrad）。Airtable の「対象卒業年」が正、空なら求人名の「28卒」「2028年卒」「2028年度」を拾う。どれも無い求人は載せない */
function gradsOf(j, name){
  const g = (j.gradYear || []).filter(Boolean);
  if(g.length) return g;
  const t = String(name) + ' ' + String(j.title || '');
  const m = (t.match(/(?:20)?2[0-9](?=卒|年卒|年度)/g) || []).map(y => y.slice(-2) + '卒');
  return [...new Set(m)];
}

function build(root, jobs, h){
  const src = path.join(root, 'pickup-src'), out = path.join(root, 'pickup');
  const cfgPath = path.join(src, 'feature.json');
  if(!fs.existsSync(cfgPath)) return { urls: [] };
  const f = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const { esc, jobName, jobPath, C, SITE } = h;
  const e = s => esc(s).replace(/&lt;br&gt;/g, '<br>');   /* 本文中の <br> だけ通す */
  const style = fs.readFileSync(path.join(src, '_style.html'), 'utf8');
  const why = fs.readFileSync(path.join(src, '_why.html'), 'utf8').split('-->').slice(1).join('-->').trim();
  const gex = f.exclude ? new RegExp(f.exclude) : null;

  const items = f.companies.map(c => {
    const ex = c.exclude ? new RegExp(c.exclude) : null;
    const list = jobs.filter(j => c.names.includes(j.company)).filter(j => {
      const t = jobName(j) + ' ' + (j.title || '');
      if(f.onlyGrad && !gradsOf(j, jobName(j)).includes(f.onlyGrad)) return false;
      return !(gex && gex.test(t)) && !(ex && ex.test(t));
    }).sort((a, b) => (a.kubun === 'インターン') - (b.kubun === 'インターン') || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return { ...c, jobs: list };
  }).filter(x => x.jobs.length);
  const skipped = f.companies.filter(c => !items.some(x => x.slug === c.slug)).map(c => c.names[0]);

  if(items.length < 2){
    fs.rmSync(out, { recursive: true, force: true });
    console.log('おすすめ企業特集（pickup/）: 載せる会社が2社未満なので作りません');
    return { urls: [] };
  }

  const canonical = SITE + '/pickup/';
  const consult = C.CONSULT_URL + (C.CONSULT_URL.includes('?') ? '&' : '?') + 'utm_source=shinsotsu-pickup&utm_campaign=feature';
  const cta = (label, cls = 'btn') => '<a class="' + cls + '" href="' + esc(consult) + '" target="_blank" rel="noopener" data-consult="shinsotsu-pickup">' + e(label) + '</a>';
  const nJobs = items.reduce((n, x) => n + x.jobs.length, 0);
  const hh = f.hero, ab = f.about;
  const q = '?utm_source=pickup&utm_medium=feature&utm_campaign=shinsotsu';
  const cards = items.map((x, i) => '<article class="fco" id="co-' + esc(x.slug) + '">'
    + '<div class="fco__head"><span class="fco__n">' + String(i + 1).padStart(2, '0') + '</span><div><small>' + e(x.label) + '</small><h3>' + e(x.display || x.names[0]) + '</h3></div></div>'
    + '<p class="fco__reason">' + e(x.reason) + '</p>'
    + '<ul class="joblist">' + x.jobs.map(j => {
        const name = jobName(j), gl = gradLabel(j, name);
        const meta = [j.kubun, gl, x.names.length > 1 ? j.company : ''].filter(Boolean).join('｜');
        return '<li><a href="' + esc(jobPath(j)) + q + '"><b>' + esc(name) + '</b><span class="sal">' + esc(meta) + '</span></a></li>';
      }).join('') + '</ul>'
    + '</article>').join('\n');

  const html = '<!doctype html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n'
    + '<title>' + esc(f.title) + '</title>\n<meta name="description" content="' + esc(f.description) + '">\n<link rel="canonical" href="' + canonical + '">\n'
    + '<meta property="og:type" content="website"><meta property="og:site_name" content="エージェントベストジョブ学生"><meta property="og:title" content="' + esc(f.title) + '"><meta property="og:description" content="' + esc(f.description) + '"><meta property="og:url" content="' + canonical + '">\n'
    + '<meta property="og:image" content="' + SITE + '/assets/pickup-visuals/' + VIS.hero + '-1200.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="preload" as="image" href="' + IMG(VIS.hero, 2000) + '" fetchpriority="high">\n'
    + '<link rel="icon" href="/favicon.ico">\n'
    + '<script async src="https://www.googletagmanager.com/gtag/js?id=' + GA + '"></script>\n'
    + "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','" + GA + "');</script>\n"
    + style + '\n</head>\n<body>\n'
    + '<header class="top"><div class="wrap">\n  <a class="brand" href="/">エージェントベストジョブ学生<small>おすすめ企業特集</small></a>\n  <nav class="pknav"><a href="/">求人を探す</a><a href="/guide/">就活ガイド</a></nav>\n  ' + cta('無料で相談する') + '\n</div></header>\n'
    + '<section class="hero hero--feature" style="background-image:url(\'' + IMG(VIS.hero, 2000) + '\')"><div class="wrap">\n'
    + '  <p class="label">' + e(hh.label) + '</p>\n  <h1>' + e(hh.h1) + '</h1>\n  <p>' + e(hh.lead) + '</p>\n'
    + '  <div class="ctas">' + cta(hh.cta) + '<a class="btn btn--line" href="#companies">掲載企業を見る</a></div>\n'
    + '  <div class="strip strip--3"><div><b>' + items.length + '<small>社</small></b><span>掲載している企業</span></div><div><b>' + nJobs + '<small>件</small></b><span>新卒・インターンの募集</span></div><div><b>無料</b><span>就活のご相談</span></div></div>\n'
    + '  <p class="cap">画像はAI生成のイメージです</p>\n</div></section>\n'
    + '<section class="sec"><div class="wrap split">\n  <div class="ph"><img src="' + IMG(VIS.about, 1000) + '" alt="' + esc(alt(VIS.about)) + '" loading="lazy"></div>\n'
    + '  <div><div class="chapter"><i>01</i><span>ABOUT</span></div><h2>' + e(ab.h2) + '</h2>\n  <p class="lead" style="margin-bottom:24px">' + e(ab.lead) + '</p><ul class="points">' + ab.points.map(p => '<li><b>' + e(p.b) + '</b><p>' + e(p.p) + '</p></li>').join('') + '</ul></div>\n</div></section>\n'
    + '<section class="sec sec--alt" id="companies"><div class="wrap">\n  <div class="chapter"><i>02</i><span>COMPANIES</span></div><h2>掲載している企業</h2>\n'
    + '  <p class="lead">気になる会社があれば、どの募集が合うか、選考に向けて何を準備するかから一緒に考えます。</p>\n  <div class="fcos">' + cards + '</div>\n</div></section>\n'
    + '<section class="sec"><div class="wrap">\n  <div class="chapter"><i>03</i><span>WHY AGENT BEST</span></div><h2>エージェントベストに相談する理由</h2>\n  ' + why + '\n</div></section>\n'
    + '<section class="sec sec--alt"><div class="wrap" style="max-width:860px">\n  <div class="chapter"><i>04</i><span>FAQ</span></div><h2>よくある質問</h2>\n'
    + (f.faq || []).map(x => '  <details><summary>' + e(x.q) + '</summary><p>' + e(x.a) + '</p></details>').join('\n') + '\n'
    + '  <details><summary>ここに載っていない会社も相談できますか？</summary><p>はい。この特集に載せているのは、おすすめの会社の一部です。ほかの会社の新卒・インターンの求人も含めて、合うものを一緒に探します。</p></details>\n'
    + '  <details><summary>相談したら必ずエントリーしないといけませんか？</summary><p>いいえ。話を聞いてから決めていただいて大丈夫です。相談は無料です。</p></details>\n</div></section>\n'
    + '<section class="closing" style="background-image:url(\'' + IMG(VIS.closing, 2000) + '\')"><div class="wrap">\n  <h2>まずは、話を聞いてみませんか。</h2><p>どの会社・どの募集が合うか、いまの準備で何から始めるかからお話しします。相談は無料です。</p>\n  ' + cta('無料で相談する（オンライン30分）') + '\n</div></section>\n'
    + '<footer><div class="wrap">\n  <dl><dt>運営</dt><dd>株式会社エージェントベスト</dd><dt>許可番号</dt><dd>有料職業紹介事業 13-ユ-316964</dd><dt>所在地</dt><dd>東京都港区六本木4-8-7 嶋田ビル5階</dd></dl>\n'
    + '  <p>掲載している内容は、各社の公開求人票・公式サイト（2026年12月時点）にもとづきます。求人は定期的に更新し、掲載が終わったものは外しています。最新の条件はご相談時にご確認ください。画像はAI生成のイメージで、実際の企業・施設とは関係ありません。</p>\n'
    + '  <p>ビジュアル：エージェントベスト特集用オリジナル（AI生成）</p>\n'
    + '  <p><a href="/">新卒・インターンの求人を探す</a>｜<a href="/guide/">就活ガイド</a>｜<a href="/apply.html">就活サポートに申し込む</a>｜<a href="https://jobs.agent-best.net/pickup/">中途向けのおすすめ企業特集</a></p>\n</div></footer>\n'
    + cta('無料で相談する', 'btn float') + '\n'
    + '<style>\n.fcos{display:grid;gap:24px}\n.fco{background:var(--paper);border:1px solid var(--line);border-radius:4px;padding:32px 32px 28px}\n.fco__head{display:flex;gap:20px;align-items:flex-start;margin-bottom:14px}\n.fco__n{font-family:var(--serif);font-size:44px;line-height:1;color:var(--gold)}\n.fco__head small{display:block;font-family:var(--mono);font-size:11px;letter-spacing:.16em;color:var(--ink-faint)}\n.fco h3{font-family:var(--serif);font-size:clamp(20px,2.4vw,26px);line-height:1.4;margin:4px 0 0}\n.fco__reason{color:var(--ink-soft);margin:0 0 20px;max-width:820px}\n.top .pknav{display:flex;gap:18px;margin-left:24px;font-size:13.5px}.top .pknav a{text-decoration:none;opacity:.85}.top .pknav a:hover{opacity:1;text-decoration:underline}\n@media (max-width:640px){.top .pknav{display:none}}\n@media (max-width:560px){.fco{padding:24px 18px 22px}.fco__n{font-size:34px}.fco__head{gap:14px}.joblist a,.joblist div.j{grid-template-columns:1fr}}\n</style>\n'
    + "<script>document.addEventListener('click',ev=>{const a=ev.target.closest('a[data-consult]');if(a&&window.gtag)gtag('event','consult_click',{placement:a.dataset.consult});},true);</script>\n"
    + '</body>\n</html>\n';

  fs.mkdirSync(out, { recursive: true });
  /* pickup/ の下は index.html だけ（ほかに作ったものが残らないように） */
  for(const s of fs.readdirSync(out)) if(s !== 'index.html') fs.rmSync(path.join(out, s), { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'index.html'), html, 'utf8');
  console.log('おすすめ企業特集（pickup/）を書き出しました: ' + items.length + '社・' + nJobs + '件（' + items.map(x => (x.display || x.names[0]) + ' ' + x.jobs.length).join('／') + '）' + (skipped.length ? '　掲載中の求人が無く外した会社: ' + skipped.join('・') : ''));
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  return { urls: [{ loc: canonical, lastmod: today, pri: '0.8' }] };
}

module.exports = { build };
