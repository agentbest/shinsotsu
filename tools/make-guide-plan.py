# -*- coding: utf-8 -*-
"""就活ガイドの企画表（_guide/plan.tsv）と taxonomy.json を作る。
使い方: python tools/make-guide-plan.py
  テーマ別ハブ  … _guide/plan-src/hubs.tsv（ハブの定義）＋ _guide/plan-src/<hub>.tsv（slug<TAB>仮題）
  業界・職種・学部・状況別 … このファイルの表（型 × 対象）
⚠ slug は URL。いったん公開したら変えない。既存の plan.tsv にある slug は番号ごと残し、新しいものを末尾に足す。
"""
import json, os, re, sys
ROOT = os.path.join(os.path.dirname(__file__), '..', '_guide')
SRC = os.path.join(ROOT, 'plan-src')

# ---------- 業界別（hub = ind-<slug>。m.i = 求人の業界） ----------
INDUSTRIES = [
  # slug, 表示名, 記事での呼び方, 求人の業界（m.i）
  ('it-web', 'IT・Web業界', 'IT・Web業界', ['インターネット・Webサービス']),
  ('sier', 'SIer・ITサービス業界', 'SIer・ITサービス業界', ['システム・ソリューション']),
  ('consulting', 'コンサル業界', 'コンサルティング業界', ['総合・ITコンサル', '戦略コンサル', 'その他コンサル', 'M&Aアドバイザリーファーム']),
  ('hr', '人材業界', '人材業界', ['人材（派遣・紹介）']),
  ('advertising', '広告業界', '広告業界', ['広告']),
  ('media', 'マスコミ・出版業界', 'マスコミ・出版業界', ['出版・印刷']),
  ('entertainment', 'エンタメ・ゲーム業界', 'エンタメ・ゲーム業界', ['芸能・エンタメ（映像・音楽他）']),
  ('trading', '商社業界', '商社業界', ['専門商社', '総合商社']),
  ('bank', '銀行業界', '銀行業界', None),
  ('securities', '証券業界', '証券業界', None),
  ('insurance', '保険業界', '保険業界', None),
  ('nonbank', 'カード・リース業界', 'カード・リース・信販業界', ['カード・リース・信販', 'その他金融']),
  ('realestate', '不動産業界', '不動産業界', ['総合不動産・デベロッパー']),
  ('construction', '建設業界', '建設業界（ゼネコン・設備）', ['建設']),
  ('housing', '住宅業界', '住宅・ハウスメーカー業界', None),
  ('auto', '自動車業界', '自動車・輸送機器業界', None),
  ('electronics', '電機・電子部品業界', '電機・電子部品業界', ['電機']),
  ('machinery', '機械業界', '機械業界', None),
  ('chemical', '化学・素材業界', '化学・素材業界', None),
  ('food', '食品・飲料業界', '食品・飲料メーカー', None),
  ('consumer', '日用品・化粧品業界', '日用品・化粧品メーカー', ['消費財']),
  ('pharma', '医薬品・医療機器業界', '医薬品・医療機器業界', ['医療機器・医薬品']),
  ('healthcare', '医療・福祉業界', '医療・福祉・介護業界', ['医療機関・調剤薬局', '福祉']),
  ('energy', 'エネルギー業界', '電力・ガス・エネルギー業界', ['電力・ガス・エネルギー']),
  ('transport', '運輸・物流業界', '鉄道・航空・物流業界', None),
  ('telecom', '通信業界', '通信業界', None),
  ('retail', '小売業界', '小売・百貨店業界', None),
  ('apparel', 'アパレル業界', 'アパレル・ファッション業界', ['衣料品']),
  ('food-service', '外食業界', '外食・フードサービス業界', None),
  ('hotel-travel', 'ホテル・旅行業界', 'ホテル・旅行・観光業界', ['ホテル', '旅行会社']),
  ('education', '教育業界', '教育業界', ['教育']),
]
IND_ANGLES = [
  ('basics', '{n}とは？新卒の就活で知っておきたい仕組みと主な企業のタイプ'),
  ('jobs', '{n}の新卒の仕事内容と配属｜入社後に担当する主な職種'),
  ('motive', '{n}の志望動機の書き方｜「なぜこの業界か」を伝える組み立て方'),
  ('pr', '{n}の選考で伝わる自己PR・ガクチカ｜経験の結びつけ方'),
  ('interview', '{n}の面接でよく聞かれる質問と準備のしかた'),
  ('intern', '{n}のインターンシップの探し方と参加前にしておくこと'),
  ('company-research', '{n}の企業研究のポイント｜会社を比べるときに見る項目'),
  ('fit', '{n}に向いている人は？自己分析で相性を確かめる方法'),
  ('schedule', '{n}の就活スケジュールと選考の特徴｜いつ何をするか'),
  ('offer', '{n}の新卒求人票の読み方｜初任給・勤務地・配属で確かめること'),
  ('research', '{n}の業界研究の進め方｜ニュース・決算・統計の読み方'),
  ('career', '{n}の働き方と入社後のキャリア｜最初の数年で身につくこと'),
]

# ---------- 職種別（hub = job-<slug>。m.c = 求人の職種の中分類） ----------
JOBTYPES = [
  ('sales', '営業職', ['法人営業', 'インサイドセールス・内勤営業', '営業企画']),
  ('engineer', 'ITエンジニア', ['バックエンドエンジニア', 'フロントエンドエンジニア', 'SE（Web・オープン系）', 'インフラエンジニア']),
  ('data', 'データサイエンティスト', ['データサイエンティスト']),
  ('marketing', 'マーケティング職', ['デジタルマーケティング', '商品企画']),
  ('planning', '企画職・事業開発', ['新規事業企画・事業開発', '事業企画・事業統括', '経営企画・経営戦略']),
  ('hr', '人事職', ['採用']),
  ('accounting', '経理・財務職', ['経理（財務会計）']),
  ('general', '総合職', ['総合職（新卒）']),
  ('consultant', 'コンサルタント職', ['マーケティングコンサルタント', '戦略コンサルタント', 'システムコンサルタント', '組織・人事コンサルタント']),
  ('cs', 'カスタマーサクセス', ['カスタマーサクセス']),
  ('career-advisor', 'キャリアアドバイザー', ['キャリアコンサルタント・キャリアカウンセラー']),
  ('designer', 'デザイナー職', None),
  ('editor', '編集・ライター職', ['Webコンテンツ企画・編集・ライティング']),
  ('rnd', '研究・開発職', ['研究開発/R&Dエンジニア']),
  ('mfg-engineer', '設計・生産技術職', None),
  ('sekou', '施工管理職', ['建築施工管理']),
  ('clerk', '一般職・事務職', ['営業事務・アシスタント']),
  ('pdm', 'プロダクトマネージャー', ['プロダクトマネージャー']),
  ('legal', '法務職', None),
  ('creator', '映像・クリエイター職', ['映像クリエイター']),
]
JOB_ANGLES = [
  ('work', '新卒の{n}の仕事内容｜1日の流れと最初に任される仕事'),
  ('fit', '{n}に向いている人は？自己分析で確かめたいポイント'),
  ('motive', '{n}の志望動機の書き方｜職種を選んだ理由の伝え方'),
  ('pr', '{n}を目指す人の自己PR｜伝わりやすい強みと経験の書き方'),
  ('interview', '{n}の面接でよく聞かれる質問と答え方の準備'),
  ('offer', '{n}の新卒求人票の読み方｜仕事の範囲・研修・評価で確かめること'),
  ('skill', '{n}に学生のうちから準備できること｜スキル・資格・経験'),
  ('intern', '{n}のインターンシップで体験できることと選び方'),
  ('career', '{n}のキャリアパス｜新卒入社後の数年間で広がる道'),
  ('myth', '{n}のよくある誤解と実際｜就活生が迷いやすいポイント'),
]

# ---------- 学部・専攻別（hub = faculty） ----------
FACULTIES = [
  ('law', '法学部'), ('econ', '経済・経営・商学部'), ('lit', '文学部'), ('foreign', '外国語学部'),
  ('social', '社会学部'), ('edu', '教育学部'), ('psych', '心理学専攻'), ('intl', '国際系学部'),
  ('science', '理学部'), ('engineering', '工学部'), ('info', '情報系学部'), ('agri', '農学部'),
  ('pharm', '薬学部'), ('arch', '建築学科'), ('bio', '生物・化学系'), ('art', '芸術・美術系'),
  ('sports', 'スポーツ・体育系'), ('home', '家政・生活科学系'),
]
FAC_ANGLES = [
  ('howto', '{n}の就活の進め方｜専攻を活かす道と広げる道'),
  ('motive', '{n}の学びを志望動機にどうつなげる？書き方の組み立て'),
  ('gakuchika', '{n}のゼミ・授業・研究をガクチカで伝える方法'),
  ('choice', '{n}の学生が検討できる業界・職種の広げ方'),
  ('interview', '面接で{n}の専攻について聞かれたときの答え方'),
]

# ---------- 大学院生・状況別（手で企画） ----------
GRAD = [
  ('grad-schedule', '大学院生（修士）の就活スケジュール｜研究と両立する進め方'),
  ('grad-research-pr', '修士の研究内容を面接で分かりやすく説明するコツ'),
  ('grad-research-es', 'ESの「研究内容」欄の書き方｜専門外の人に伝わる構成'),
  ('grad-vs-bachelor', '修士で就活するときに学部生と違うところ｜選考と見られ方'),
  ('grad-professor', '就活と研究室の両立｜指導教員への相談の仕方'),
  ('grad-suisen', '学校推薦・教授推薦とは？自由応募との違いと注意点'),
  ('grad-suisen-decline', '学校推薦で内定したら辞退できる？推薦の重みと考え方'),
  ('grad-doctor', '博士課程の学生の就活｜民間企業への応募の進め方'),
  ('grad-doctor-or-job', '博士進学か就職か迷ったときに考えること'),
  ('grad-poster', '研究のポスター発表・学会経験を選考で活かす方法'),
  ('grad-non-related', '研究と関係ない業界を受けるときの志望動機の作り方'),
  ('grad-tech-interview', '技術面接とは？理系院生が準備しておくこと'),
  ('grad-jobmatch', 'ジョブ型・職種別採用で修士が見られるポイント'),
  ('grad-intern-timing', '修士1年のインターンはいつから？研究との兼ね合い'),
  ('grad-busy', '研究が忙しくて就活の時間がないときの進め方'),
  ('grad-thesis', '修士論文と内定後の過ごし方｜入社までのスケジュール'),
  ('grad-bunkei', '文系大学院生の就活｜専門性の伝え方と企業選び'),
  ('grad-mba-like', '社会人経験のない院生が「なぜ院へ」と聞かれたときの答え方'),
  ('grad-patent', '研究成果・論文・特許の扱い｜選考で話してよい範囲'),
  ('grad-starting-salary', '修士卒の初任給と待遇の見方｜求人票で確かめること'),
  ('grad-shuushoku-katsudou-gap', '学部で就活せず院に進んだことを面接でどう話す？'),
  ('grad-lab-intern', '研究インターン・共同研究の経験をガクチカにする方法'),
  ('grad-overseas', '大学院の留学・国際学会の経験の伝え方'),
  ('grad-early', '理系院生の早期選考｜時期と情報の集め方'),
  ('grad-recommend-letter', '推薦書・推薦状を頼むときのお願いの仕方'),
]
SITUATION = [
  ('situ-local', '地方の大学生の就活｜都市部の企業を受けるときの進め方'),
  ('situ-local-cost', '地方学生の就活の交通費・宿泊費を抑えるには'),
  ('situ-u-turn', 'Uターン・Iターン就職の進め方｜地元企業の探し方'),
  ('situ-taiikukai', '体育会の部活と就活の両立｜時期と準備の進め方'),
  ('situ-taiikukai-pr', '体育会の経験を自己PR・ガクチカで伝えるときのコツ'),
  ('situ-study-abroad', '留学から帰ってからの就活｜時期のずれの取り戻し方'),
  ('situ-abroad-now', '留学中にできる就活の準備｜オンライン選考の受け方'),
  ('situ-overseas-univ', '海外の大学に通う学生の日本での就活｜通年採用と選考の受け方'),
  ('situ-intl-student', '留学生が日本で就職するとき｜在留資格の手続きの基本'),
  ('situ-intl-student-es', '留学生のESと面接｜日本語で伝えるときの準備'),
  ('situ-kyugaku', '休学したことを面接でどう説明する？伝え方の組み立て'),
  ('situ-ryunen', '留年を面接で聞かれたときの答え方'),
  ('situ-late-start', '4年生から就活を始める｜今からできる進め方'),
  ('situ-after-summer', '夏以降に就活を再開するとき｜秋冬採用の探し方'),
  ('situ-koumuin', '公務員試験と民間就活の併願｜スケジュールの組み方'),
  ('situ-koumuin-switch', '公務員志望から民間就活に切り替えるときの進め方'),
  ('situ-kyoushoku', '教職課程・教育実習と就活の両立'),
  ('situ-teacher-or-company', '教員採用試験と企業就活で迷ったときに考えること'),
  ('situ-shikaku', '資格試験の勉強と就活の両立｜優先順位の決め方'),
  ('situ-kigyou', '学生起業の経験を就活でどう伝える？'),
  ('situ-freelance', '学生のうちにフリーランスで働いた経験の伝え方'),
  ('situ-hitorigurashi', '一人暮らしの学生の就活｜生活と費用のやりくり'),
  ('situ-shougakukin', '奨学金を借りている学生の企業選び｜返還支援制度の確かめ方'),
  ('situ-shoukai', '新卒で人材紹介（就活エージェント）を使うときの流れ'),
  ('situ-gyakukyujin', '逆求人型（スカウト型）の就活サービスの使い方'),
  ('situ-hakase-switch', '大学院進学をやめて就職すると決めたときの進め方'),
  ('situ-sotsugyou-enki', '卒業を延期して就活を続ける選択の考え方'),
  ('situ-shinsotsu-waku', '卒業後も「新卒」で応募できる？新卒枠の考え方'),
  ('situ-health', '持病や体調に不安がある学生の就活｜相談先と伝え方'),
  ('situ-disability', '障害のある学生の就活｜障害者雇用と一般枠、相談先'),
  ('situ-family-care', '家族の介護・家庭の事情がある学生の就活の進め方'),
  ('situ-parent', '親が就活に反対しているときの話し合い方'),
  ('situ-tenkin-ng', '地元を離れたくない学生の企業選び｜勤務地限定採用'),
  ('situ-tokyo-osaka', '東京と地元のどちらで就職するか迷ったときの考え方'),
  ('situ-no-club', 'サークル・部活に入っていなかった学生のガクチカの探し方'),
  ('situ-online-only', 'オンライン中心の大学生活だった学生の経験の伝え方'),
  ('situ-transfer', '編入学した学生の就活｜経歴の説明の仕方'),
  ('situ-tsushin', '通信制・夜間の大学で学ぶ学生の就活の進め方'),
  ('situ-gaishi', '外資系企業の新卒採用｜日系企業との時期と選考の違い'),
]

def load_tsv(p):
  rows = []
  for line in open(p, encoding='utf-8-sig').read().replace('\r', '').split('\n'):
    if not line.strip(): continue
    parts = line.split('\t')
    if len(parts) < 2: sys.exit(f'形式エラー {p}: {line}')
    rows.append((parts[0].strip(), parts[1].strip()))
  return rows

def main():
  hubs = [l.split('\t') for l in open(os.path.join(SRC, 'hubs.tsv'), encoding='utf-8').read().replace('\r', '').strip().split('\n')[1:]]
  groups, plan = [], []
  def group(name, desc=''):
    for g in groups:
      if g['name'] == name: return g
    g = {'name': name, 'desc': desc, 'hubs': []}; groups.append(g); return g
  for grp, hub, label, n, scope in hubs:
    group(grp)['hubs'].append([hub, label, {'k': ['インターン']} if hub == 'intern' else None])
    p = os.path.join(SRC, hub + '.tsv')
    if not os.path.exists(p): print(f'（未作成）{hub}.tsv'); continue
    for slug, title in load_tsv(p): plan.append((hub, slug, title))
  g = group('業界別の就活', '業界ごとの仕組み・志望動機・面接・企業研究')
  for slug, label, n, m in INDUSTRIES:
    hub = 'ind-' + slug
    g['hubs'].append([hub, label, {'i': m} if m else None])
    for a, t in IND_ANGLES: plan.append((hub, f'{hub}-{a}', t.format(n=n)))
  g = group('職種別の就活', '職種ごとの仕事内容・志望動機・面接・キャリア')
  for slug, label, m in JOBTYPES:
    hub = 'job-' + slug
    g['hubs'].append([hub, label, {'c': m} if m else None])
    for a, t in JOB_ANGLES: plan.append((hub, f'{hub}-{a}', t.format(n=label)))
  g = group('学部・状況別の就活', '学部・専攻、大学院生、地方・留学・体育会など状況ごとの進め方')
  g['hubs'].append(['faculty', '学部・専攻別', None])
  for slug, n in FACULTIES:
    for a, t in FAC_ANGLES: plan.append(('faculty', f'faculty-{slug}-{a}', t.format(n=n)))
  g['hubs'].append(['grad-school', '大学院生の就活', None])
  for s, t in GRAD: plan.append(('grad-school', s, t))
  g['hubs'].append(['situation', '状況別の就活', None])
  for s, t in SITUATION: plan.append(('situation', s, t))

  # 検査：slug の形・重複
  seen, bad = {}, []
  for hub, slug, title in plan:
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', slug): bad.append(f'slug の形: {slug}')
    if slug in seen: bad.append(f'slug の重複: {slug}（{seen[slug]} と {hub}）')
    seen[slug] = hub
  titles = {}
  for hub, slug, title in plan:
    k = re.sub(r'[｜|？?！!、。・「」\s]', '', title)
    if k in titles: bad.append(f'タイトルの重複: {title}（{titles[k]} / {slug}）')
    titles[k] = slug
  if bad: print('\n'.join(bad)); sys.exit(1)

  # 既存の plan.tsv の番号を保つ
  pp = os.path.join(ROOT, 'plan.tsv')
  old = {}
  if os.path.exists(pp):
    for l in open(pp, encoding='utf-8').read().replace('\r', '').strip().split('\n')[1:]:
      no, hub, slug, title = l.split('\t'); old[slug] = int(no)
  nxt = max(old.values(), default=0) + 1
  rows = []
  for hub, slug, title in plan:
    if slug in old: no = old[slug]
    else: no = nxt; nxt += 1
    rows.append((no, hub, slug, title))
  missing = set(old) - {r[2] for r in rows}
  if missing: print('注意: 以前の plan.tsv にあって今回無い slug（公開済みなら戻すこと）:', ', '.join(sorted(missing)))
  rows.sort()
  with open(pp, 'w', encoding='utf-8', newline='\n') as f:
    f.write('no\thub\tslug\ttitle\n')
    for r in rows: f.write('\t'.join(map(str, r)) + '\n')
  json.dump({'groups': groups}, open(os.path.join(ROOT, 'taxonomy.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
  from collections import Counter
  c = Counter(r[1] for r in rows)
  print(f'plan.tsv: {len(rows)}本・ハブ {len(c)}件')
  for g in groups: print(f"  {g['name']}: {sum(c[h[0]] for h in g['hubs'])}本")

main()
