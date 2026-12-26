# shinsotsu — 新卒・インターン求人サイト shinsotsu.agent-best.net

Airtableの求人から**新卒・インターンだけ**を検索できる静的サイト「エージェントベストジョブ学生」（求職者向け・一般公開）。マイページ（会員機能）と申し込みフォーム付き。**中途は jobs.agent-best.net の担当**（→ `C:\Users\user\jobsite\`）。

⚠ **サービス名は「エージェントベストジョブ学生」**（2026-10-06に「新卒・インターン求人検索」から改名）。中途サイトは「エージェントベストジョブ転職」で、親ブランド「エージェントベストジョブ」＋対象（転職／学生）の対。未経験・第二新卒のサイト skill.agent-best.net は「エージェントベストジョブ未経験転職」（2026-12-20 改名・旧称「エージェントベストジョブ キャリアチェンジ」「エージェントベストジョブ手に職」）。フッターの skill への導線は「第二新卒・未経験の転職求人を探す（エージェントベストジョブ未経験転職）」（旧「中途（転職）・手に職をつける求人を探す」）。**「ジョブズ」「ジョブス」と濁点・半濁点を付けないこと。** ロゴ副題は両サイトとも `AGENT BEST JOB`。
⚠ 改名前は `新卒・インターン求人検索`／`新卒求人検索` に加え、**中途サイトの `ミドル・ハイクラス求人検索`・`MIDDLE & HIGH CLASS` が混入していた**（フッターと `apply-template.html` のロゴ・og:site_name）。中途から移植するときはブランド表記を必ず差し替えること。
一方で、説明句としての「求人検索」（`<title>` 前半の `新卒・インターンの求人検索` など）は**検索キーワードとして残してある**。サービス名と一般名詞を混同して一括置換しないこと。

- 公開URL: https://shinsotsu.agent-best.net/ （GitHub Pages・HTTPS強制）
- リポジトリ: **Public**（機密なし＝求人データ／テンプレ／rebuild.js のみ）
- 2026-08-28に、jobsite をベースに新設。DNS・`grad_year` 列とも同日に設定済み。

## ⚠ ビルドフロー（最重要）

**`index.html` と `apply.html` を直接編集しない。** 編集するのは `template.html` / `apply-template.html` / `data/jobs.json`。

```
template.html / apply-template.html / data/jobs.json を編集
  → node rebuild.js      （index.html・apply.html を再生成・件数を表示）
  → commit & push        （数十秒で反映）
```

| 生成物 | テンプレ | 差し込むもの |
|---|---|---|
| `index.html` | `template.html` | `__JOBS_DATA__` ＝ 新卒・インターン求人の全項目 |
| `apply.html` | `apply-template.html` | `__JOBS_MINI__` ＝ ID・企業名・職種名・年収**だけ** |
| `job/<求人ID>/index.html` | `job-template.html` | 求人1件のページ・JobPosting 構造化データ（`static-pages.js`。2026-10-29〜） |
| `sitemap.xml` / `robots.txt` / `assets/site.css` | — | `static-pages.js` が作る。`site.css` は `template.html` の `<style>` の写し |

### 求人ページ（検索エンジン向け・2026-10-29）
それまで求人は検索画面の中（`?job=`）でしか開けず、Google からはトップ1ページしか見えていなかった。jobsite の `static-pages.js` を新卒向けに絞って移植した。
- 掲載が終わった求人のページは `rebuild.js` のたびに消える（404）。sitemap の求人の lastmod は掲載開始日
- 検索画面で求人を開くと canonical が `/job/<求人ID>/` に切り替わり、シェア・LINE の求人URLも静的ページになる（`setCanonical()` / `jobUrl()`）
- `robots.txt` は `/apply.html` と `/?`（`?job=`・`?tag=` 付きトップ）を巡回させない（jobs・skill と同じ）
- 応募先・Calendly・LINE・CTAの注記・担当者紹介は `template.html` の定数と `<p class="pd-ctanote">` `<p class="bio">` を読む。書き方を変えるとビルドが止まる
- ⚠ ヘッダー・フッターは `template.html` と `job-template.html` の2か所。直すときは両方
- Search Console には `https://shinsotsu.agent-best.net/sitemap.xml` を送信済み（URLプレフィックスのプロパティ `https://shinsotsu.agent-best.net/`）

## データ元と「新卒だけにする仕組み」

Airtable base「人材紹介事業」`appYkc36EvioYoL1A` / table「求人DB（求人票）」`tblyPZZasXTM2tcrV`。
**`data/jobs.json` は、毎朝 06:10 JST に GitHub Actions（`.github/workflows/update-jobs.yml`）が `node fetch-jobs.js` で取り直す（2026-10-15〜。それまでは手動で、9/11 から止まっていた）。** `fetch-jobs.js` は jobsite の写しで、Airtable 全件から**区分＝新卒・インターンだけ**を書き出す（全件56MBをPublicリポジトリに入れないため）。続けて fetch-tags → fetch-employees → rebuild → push。掲載件数が20%以上減ったら push しない。Secret は AIRTABLE_TOKEN。⚠ fetch-jobs.js の列を足すときは jobsite 側と両方直す。

`rebuild.js` の **`newGradOnly()`** が `kubun` が「新卒」「インターン」**以外**を落としてから埋め込む。
2026-08-28時点の内訳は **新卒29件・インターン5件（9社）**。

- ⚠ **`newGradOnly()` を外すと、中途422件が新卒サイトとして公開される。**
- jobsite 側には鏡写しの `midCareerOnly()` があり、そちらは新卒・インターンを落とす。
  **どちらか片方だけ直すと、同じ求人が両方に出る／どちらにも出ない状態になる。**
- 求人を増やしたら `data/jobs.json` を差し替えて `node rebuild.js` するだけでよい。件数は自動で追従する。

## 対象卒業年（このサイト固有）

**Airtable の「対象卒業年」フィールド（`fldPJIVJ0Tv4TQwaN` → `jobs.json` の `gradYear`）が最優先。**
2026-08-28に追加した。選択肢は `26卒 / 27卒 / 28卒 / 29卒 / 既卒・第二新卒 / 通年・年次不問`（複数選択可）。

フィールドが空の求人だけ、`template.html` が**求人名・見出し・応募資格から「27卒」「2027年卒」を
正規表現で拾って**補う。どちらでも決まらないものは **「記載なし」** に入る。

- ⚠ **「記載なし」を消さない。** 卒業年で絞った人の目から消えてしまう。データに無い年は当てはめない。
- ⚠ **サイトの絞り込みに出る「通年・年次不問」と「記載なし」は別物。**
  前者はAirtableで**確認したうえで年次を問わない**、後者は**まだ入力されていない**。混ぜない。
- ⚠ **`jobs.json` を作り直すときに `gradYear` を落とすと、静かに求人名からの推測に戻る**（精度が落ちる）。
  フィールド対応表は jobsite 側の `README.md` にある。

2026-08-28時点の内訳（掲載24件）: 27卒 8 ／ 28卒 5 ／ **記載なし 11**。
**記載なしの11件は Airtable で手入力が要る**（求人名に卒業年が書かれていないもの）。

### 募集が終わった卒業年は落とす（年に1回の作業）

`rebuild.js` の **`PAST_GRADS`** に載っている卒業年「だけ」が付いた求人は、ビルド時に落とす。

```javascript
const PAST_GRADS = ['26卒'];   // 27卒の募集が終わったら '27卒' を足す
```

- 2026-08-28に **26卒を掲載終了**（松岡さんの判断）。ブリッジワン5件・プレックス1件の計6件が落ちた。
- **年度が変わったらここに1行足すだけ。** Airtableのデータは消さないので、戻すのも1行消すだけ。
- ⚠ **`通年・年次不問` と未入力は落とさない。** 卒業年が決まっていないだけで、募集が終わったとは限らない。
- ⚠ **ヒーローの小見出し（`27卒・28卒 ｜ 新卒・インターン`）と `meta description`、`assets/ogp.jpg` は
  手で直す必要がある。** `PAST_GRADS` を更新したら一緒に見直すこと。

絞り込みは **対象卒業年／区分（新卒・インターン）／勤務地エリア／職種カテゴリ／業界／年収下限／リモート可**。
jobsite にあった「雇用形態」は、新卒だとほぼ正社員とインターンの2つで区分と重複するため外した。

## ⚠ 第二新卒は「中途」。このサイトには出さない

**2026-08-28に方針決定**（松岡さんの判断）。第二新卒は新卒ではなく中途なので、
**区分を「中途」にして jobs.agent-best.net に出す。**

- その日に4件（エル・ティー・エス／ヴァンテージ2件／VARIETAS）の区分を「新卒」→「中途」に直した。
  中途サイトが 422件 → 426件、このサイトが 28件 → 24件になったのはこのため。
- ⚠ **区分を「新卒」のままにすると、どちらのサイトにも出ない。**
  中途サイトは `区分≠中途` で弾き、こちらは第二新卒を扱わないため。**いちばん気づきにくい事故。**
- 中途側の求人でも、第二新卒を歓迎するなら **`対象卒業年` に「既卒・第二新卒」を付ける**運用にした
  （Airtableのフィールド説明にも書いてある）。中途サイトは今のところこの値を使っていないが、
  「第二新卒歓迎」で絞りたくなったときに使える。

## Supabase は jobsite と共有している

**新しいプロジェクトは作っていない。** マイページ・申し込みとも `jobsite-tokyo`（`jvdnabtpxcyfnogdulea`）を使う。

| | 扱い |
|---|---|
| 会員（auth / profiles / favorites / documents） | **中途サイトと共通**。1つのアカウントで両方使える |
| 申し込み（applications） | **同じテーブル**。`source` が `"shinsotsu"` なら新卒サイト経由 |
| 担当者とのメッセージ（staff / messages） | **同じテーブル**。2026-09-05 に会員側UIを jobsite から移植。SQL・Apps Script・管理画面は jobsite 側のものを共用（`jobsite\MESSAGES_SETUP.md`） |

- ⚠ **集計するときは必ず `source` で分ける。** 混ぜると新卒と中途の応募が同じ数字になる。
- ⚠ **`experience_job` には「経験職種」ではなく「興味のある職種」が入る**（新卒には職歴が無いため）。
- `current_salary` は聞いていないので常に null。
- ⚠ **メッセージの通知メールと管理画面は中途サイト前提**。通知の「マイページを開く」リンクは `jobs.agent-best.net?mypage=1` に飛び、
  管理画面の求人プルダウンも jobsite の `jobs.json` を読む。`messages` にサイト区分の列は無い。新卒会員に送るときはここを直す（backlog に Issue あり）。
- メッセージ欄の文言は学生向けに変えてある（textarea の placeholder と空のときの案内）。それ以外のロジックは jobsite と同一。
- **プロフィール欄は学生向けに作り替えた（2026-09-05）**。お名前・年齢・大学・学部（系統）・出身地・現住所・希望職種・希望業界・希望勤務地・希望する働き方・希望する企業規模。すべて任意。
  中途の「現職の業種・経験職種・希望年収・転職時期」は画面に出さない（列は残る）。追加7列のSQLと未実行時の挙動は `PROFILE_STUDENT_SETUP.md`。
  希望業界の選択肢は求人データから自動生成（希望職種と同じ）。企業規模は「大企業／メガベンチャー・ミドルベンチャー／中小・老舗／ベンチャー・スタートアップ」の4分類で、検索に流すときだけ従業員数の段階へ近似変換する。「この希望条件で求人を探す」は職種・業界・企業規模・勤務地の絞り込みと、リモート（ハイブリッド／フルリモートを選んだとき）に流す。
- ★（favorites）は中途サイトと共有される。**このサイトは自分の求人しか描画しない**ので、
  中途の★は表示されないだけで消えはしない。

### `grad_year` 列（2026-08-28 追加済み）

申し込みフォームは卒業予定年を `grad_year` で送る。**2026-08-28に列を追加済み**（`text`）。

```sql
alter table public.applications add column if not exists grad_year text;
```

**列が無い環境でも申し込みは落ちない退避が残してある。** 400が返って本文に `grad_year` が
含まれていたら、卒業予定年を `message` の先頭に入れて送り直す（`apply-template.html` の `submit()`）。
退避が動いたときは GA4 に `apply_fallback` が飛ぶ。
⚠ **`apply_fallback` が発生していたら、列が消えたか別プロジェクトを向いているということ。**

⚠ **列を消さない。** 消すと退避に落ちて、卒業予定年が備考欄に紛れ込む（集計できなくなる）。

⚠ **`applications` に SELECT ポリシーを作らない。** 匿名キーは apply.html に書いてあるので、
1つでも足すと応募者の氏名・生年月日・電話番号が全世界から読める（jobsite と同じ注意）。

## 申し込みフォーム（jobsite との違い）

4ステップの建て付けは同じ。**設問だけ新卒向けに差し替えてある。**

| | jobsite（中途） | このサイト（新卒） |
|---|---|---|
| STEP2 の必須 | 直近の経験職種 | **卒業予定年** |
| STEP2 の任意 | 現在の年収 | **興味のある職種** |
| STEP4 | ご希望の転職時期 | **ご希望の面談時期** |
| 見出し | 転職支援サービスに申し込む | **就活サポートに申し込む** |

- 卒業予定年の選択肢は `GRAD_YEARS`。年度が変わったら足す。
  ⚠ **古い年を消さない**（既卒の方が選べなくなるため）。
- ⚠ **面談方法は「オンライン」「電話」の2つだけ。対面は載せない**（実際に受けていないため。jobsite と同じ方針）。

## 1day選考会 — 2026-10-16 に廃止（松岡さん指示）

`1day.html`・`1day-template.html`・`fetch-1day.js`・`data/1day.json`・検索結果1位のPR枠（`prSlotHtml()` / `__ONEDAY_MINI__`）を
jobs・skill・shinsotsu の3サイトから削除した。Airtable の「1day選考会」テーブル（tbl1J80CGqiOTvuf7）は 9/12 時点で既に無い。
戻すときは 2026-10-15 以前のコミットから復元する。求人本文に「1Day選考会」と書かれている求人は求人データなので対象外。

## デザイン

jobsite と同じ構成（左サイドバーの絞り込み＋1件1行の横長カード＋ページネーション＋別ページ相当の求人詳細）。
**違いはアクセント色とヒーローだけ。**

- アクセントを藍からスカーレット（`#C7332A` / ダークは `#F0897E`）に変えた。
  **学生向けLP [student.agent-best.net] が白×赤なので、学生向けの世界観を揃えるため。**
  CTAの山吹（`--cta`）はそのまま＝赤×金。
- ヒーローのスクリムも藍から深い赤茶へ。
- ヒーロー素材は **Pexels 8101928**（Pexels License＝商用可・クレジット不要・改変可）。
  2400×1600 の上から250pxを落として 2.46:1 に切り出し、1600×650 に縮小。
  ⚠ **ここは中途サイトと逆で、人物が写っている写真を選んでいる。** 読者が学生で、
  写っている人の年齢が読者と近いほうが自分ごとになるため。
- OGP画像 `assets/ogp.jpg` は HTML＋Chromeヘッドレスの `--screenshot`（1200×630）で生成。

## 左サイドバーの絞り込み（2026-09-06 に作り替え）

**中途サイト（jobsite）と同じ日に同じ作り替えをした。`facetDefs` / `scan()` / `buildFilters()` /
`paintCounts()` の4つはほぼ同じコードにしてある。片方だけ直さないこと。**
向こうの CLAUDE.md「左サイドバーの絞り込み」に設計の理由が書いてある。ここは差分だけ。

### 1. 件数は絞り込むたびに数え直す（jobsite と同じ）

`scan()` が1回のなめで「結果」と「左に出す件数」を同時に作る。件数は**その箱だけ条件を外した状態**で数える。
0件になった選択肢は薄くして押せなくする（`.is-zero` ＋ `disabled`）。

- 求人40件なので `apply()` は 10ms 未満。件数が増えても効くように、求人ごとの `j._fv` は起動時に1回だけ作る

### 2. ⚠ ツリー（大分類→中分類）は**いまのデータでは1段で出る**

`areas` / `jobCategory` / `industry` は `type:"tree"` だが、`FACET_FLAT` が効いて**親を出さず1段**で描画される。

| facet | 選択肢 | いまの描画 |
|---|---|---|
| 勤務地 | 都道府県10 | 1段（ブロックを作ると「子1つの親」だらけになる） |
| 職種 | 4（総合職（新卒）が36件） | 1段 |
| 業界 | 中分類10 | 1段 |

- 判定は `leaves>=20 && leaves>=親の数*2`（`TREE_MIN_LEAVES`）。**求人が増えれば自動で2段になる**
- 親（「関東」「エンジニア」「IT・通信」）は1段のときも**絞り込みの値としては生きている**
  （`j._fv` に入っている）。マイページの希望条件からブロック名で絞れるのはこのため
- ⚠ **「新卒サイトはツリーが出ないから壊れている」ではない。** データが少ないだけ

### 3. jobsite との違い

- **タグの絞り込みは 2026-09-22 に移植した**（backlog #21）。`node fetch-tags.js` → `data/tags.json` → `rebuild.js` の `attachTags()` が
  `__TAGS_DATA__` に差し込む。箱（`fgroup--fold`）・カードのタグ5つ・求人詳細の「この求人のタグ」・`?tag=<スラッグ>` の入口まで jobsite と同じ。
  **jobsite との違いは1つだけ**: 掲載中の求人に1件も付いていないタグは箱に出さない（`TAG_SHOWN`）。求人40件で280タグを出すと
  0件だらけになるため。カテゴリごと0件なら箱も出ない（19カテゴリ中17が出る）。`TAG_SKIP` には「新卒・インターン向け」（全件に付く）を足してある。
  ⚠ タグの箱を触るときは jobsite 側と見比べること（`TAGS` / `TAG_*` / `cardTags` / `tagSec` / `selectTags` は同じコード）。
  `fetch-tags.js` も毎朝 Actions で回る（2026-10-15〜）。急ぐときは手元で `node fetch-tags.js` → `node rebuild.js`。
- `対象卒業年`（`gradYears`）と `区分`（`kubun`）のチップがこのサイト固有。並びは `order` で
  26卒→27卒→28卒…の順（件数順にすると年がばらばらに並ぶ）
- **上場区分を追加した**（`listedStatus`。上場10 / 非上場30）。jobsite と同じ
- （2026-09-22〜）求人詳細のタグリンク（`?tag=…`）と `tagFacetOf()` も入った

### 4. 勤務地が書かれていない求人を減らした（`areasOf()`）

都道府県名が1つも見つからないときだけ、市区町村名・略称から推測する。**8件 → 2件**。

- ⚠ **jobsite の `areasOf()` と同じ関数。片方だけ直さないこと**
  （向こうは `rebuild.js` にも同じものがあるが、こちらは求人40件で本文ごと index.html に入るため
  `template.html` の1か所だけ）

### 5. リモート可は facet になった

`state.remote` は廃止して `state.sel.remote`（値は `"リモート可"`）。判定は
**本文の正規表現 OR Airtableのタグ**（jobsite と同じ）。

## 企業ロゴ（求人カード・求人詳細）— 2026-08-31 追加

流れは **Airtable「求人DB（企業）」のロゴ列 → `node fetch-logos.js` → `assets/logos/` ＋ `data/logos.json`
→ `node rebuild.js` の `attachLogos()` が求人1件ずつに `logo` を差し込む → `logoHtml(j)`**。
画像が無い企業は社名の頭文字タイル（`coInitial`）。2026-08-31時点で**掲載24件すべてにロゴが出る**。

- ⚠ **jobsite（中途）と完全に鏡写し。** `attachLogos()`・`logoHtml()`・`assets/logos/`・`data/logos.json` が
  両方にある。**片方だけ直すと、同じ企業のロゴが片方のサイトにだけ出る。**
- ⚠ **ロゴを `data/jobs.json` に書かない。** jobs.json は取り直すたび丸ごと入れ替わるので毎回消える。
  対応表は `data/logos.json`（企業名 → パス）に分けてある。**企業名の完全一致で引いている。**
- ⚠ **Airtable の添付URLは数時間で失効する。** 直接参照せず、必ず画像をリポジトリに取り込む。
- ⚠ **外部の favicon サービスは使わない**（訪問者がどの求人を見たかが第三者に渡る）。
- `assets/logos/` には中途サイトと同じ24社分を置いてある（新卒で使っていない社の分も含む）。
  新卒求人が増えたときにそのまま出るようにするため。
- ⚠ **`lts.png` と `bridgeone.png` は手でトリミングした版**（Airtableの原本は余白の多いOGPバナー等）。
  `node fetch-logos.js` を回すと原本で上書きされるので、回したあとはこの2社の見え方を確認する。

## 従業員数・企業規模の絞り込み（2026-09-05）

流れは **Airtable「求人DB（企業）」の 従業員数 ＋ 従業員数（数値） → `node fetch-employees.js` → `data/employees.json`
→ `node rebuild.js` の `attachEmployees()` が求人1件ずつに `employees`（原文）と `employeeCount`（人数）を差し込む
→ `template.html` の `EMP_BANDS` が人数を段に振り分ける**。ロゴと同じ建て付け。

Airtable 側に列が2つある。

| 列 | 型 | 役割 |
|---|---|---|
| `従業員数`（`flda7sYQBsb05X781`） | テキスト | **原文**。「連結3,039名、単体835名（2026年4月1日現在）」など自由記述 |
| `従業員数（数値）`（`fldTazycQVisRgCpR`） | 数値 | **人数。絞り込みはこれが正**（2026-09-05に491社ぶん整備） |
| `企業規模`（`fldPd6KbT9SAlC40V`） | 単一選択 | Airtable上で規模別に見るための段。サイトは使わず、人数から同じ境界で計算する |

| 出す場所 | 出すもの |
|---|---|
| 左サイドバーの絞り込み「企業規模（従業員数）」 | `EMP_BANDS` の段（〜50名 / 51〜100名 / 101〜300名 / 301〜1,000名 / 1,001名以上） |
| 求人カードの `jrow__meta` | **段**（例「101〜300名」） |
| 求人詳細の「企業情報」 | **Airtableの原文そのまま**（例「約290名（2025年9月）」） |

- ⚠ **求人詳細には原文を出す。** 「連結3,039名、単体835名」「約37名（グループ含むと約180名）」のように
  但し書き付きで書かれているので、1つの数字に丸めると**当社が勝手に丸めた人数を企業の公表値のように見せる**ことになる。
  数値列は絞り込みとカードの段にだけ使う
- ⚠ **サイト側で原文から人数を推測しない**（2026-09-05に推測パースをやめて Airtable の数値列に一本化した）。
  人数が空の企業は段に入らず、企業規模で絞ると出ない。それが正しい状態で、**直すのは Airtable の「従業員数（数値）」列**。
  推測で段に入れると、絞り込みの結果が事実と食い違う
- ⚠ **`data/jobs.json` に書かない。** ロゴと同じ理由で、jobs.json は取り直すたび丸ごと入れ替わる
- ⚠ **段の境界は `template.html` の `EMP_BANDS` と Airtable の「企業規模」列の2か所にある。変えるなら両方合わせる。**
  サイトが Airtable の段の列を読まないのは、切り方を変えるたびに491社を付け直さずに済ませるため
- ⚠ **連結・グループの人数が書いてあればそちらを採る**（2026-09-05に22社を統一）。
  「先に書いてあるほう」で決まっていた状態をやめた。**単体を採るのは連結の記載が無いときだけ。**
  判定は自動ではなく `従業員数_書き直し
enketsu.js` の表に企業ごとに書いてある
  （近接判定のスクリプトは「連結466名（単体217名）」を217と読むなど取り違えたので使わない）
- `fetch-employees.js` は**数値列の人数が原文のどこにも出てこない企業を名指しで警告する**。
  原文だけ直して数値列を直し忘れる事故を拾うため。**原文の何番目を採るかは判定しない**
  （連結か単体かは方針の問題で、書き順では決まらないため）。
  原文に人数が1つも無い会社（estie「非公開」など）も警告しない
- 絞り込みの並びは件数順ではなく**人数の小さい順**。`facetDefs` に `order` を持たせた facet だけこの並びになる
- Airtable の一括投入スクリプトは `端末0\【求人DB】AirTable｜DB加工用\従業員数_書き直し\`（`fill.js`・元の値のバックアップ付き）
- ⚠ **中途サイト（jobsite） に同じ仕組みが入っている。** `fetch-employees.js`・`attachEmployees()`・`EMP_BANDS`・
  `data/employees.json` が鏡写し。片方だけ直すと、同じ企業が片方のサイトでだけ段に入る
- 2026-09-05時点で**掲載24件すべてが段に入る**（51〜100名 1 / 101〜300名 10 / 301〜1,000名 9 / 1,001名以上 4。〜50名は該当なしなので段そのものが出ない）。**増やすには Airtable の「従業員数（数値）」列を埋める**（原文だけ埋めても段には入らない）

## 相互リンク

- フッターの「専門ページ」から [学生向けキャリア支援](https://student.agent-best.net/) と
  [中途（転職）の求人を探す](https://jobs.agent-best.net/) へ。
- ⚠ **学生向けLP（`agentbest/student-career`）の「求人を探す」は、2026-08-28まで jobs.agent-best.net を指していた。**
  jobs から新卒を外した時点でその案内は実態と合わなくなったので、このサイトへ向け直してある。
  **jobs 側の掲載範囲を変えるときは、学生LPの導線も必ず一緒に見直す。**

## GA4

jobsite と同じ測定ID `G-1XXMP8Y1B4`（ストリームが agent-best.net 全サブドメイン）。
**同じプロパティなので、サブドメイン間の回遊がつながる。** イベント名も jobsite と共通。
新卒サイトだけを見たいときは、レポートで**ホスト名 `shinsotsu.agent-best.net` で絞る**。

## push のルール（jobsite と同じ）

- ローカルで **`node rebuild.js` を通してブラウザ確認してから** commit & push。コミットメッセージは日本語。
- ローカル確認は `python -m http.server` などHTTPで開く（`file://` だと `history.pushState` が効かない）。
- **以下に触れるときは必ず止まって事前確認する**:
  1. ドメイン・DNS・CNAME
  2. **個人情報・フォーム・認証**（マイページ、RLS、申し込みフォーム）
  3. 費用が発生する変更
  4. 既存ページ・データの削除、求人データの一括置換
  5. 複数リポジトリへの一括変更
- Publicリポジトリ。push前にトークン・APIキーの混入をgrepで確認する
  （**Supabase の Secret key が入っていないこと**を特に確認。publishable key は公開前提なので可）。

## やさしい見た目への改修（2026-10-17・松岡さん「未経験向けに図とか少し優しさが多いサイトの見栄えに。学生向けもそう」）
- ヒーローは写真＋藍のスクリムをやめ、**淡いグラデーション＋階段と旗のインラインSVG図**（`.hero__art`・900px以下は非表示）。文字はトークン色なのでライト・ダーク両対応。`assets/hero.jpg/webp` は未使用だが残置（OGP は `assets/ogp.jpg` のまま）。
- 淡い面色トークン `--soft-sky/peach/mint/lemon`（＋`*-ink`）を4つの配色ブロックのあとに追加。角丸 `--r-card:20px`／`--r-input:14px`。
- ヒーロー直下に「就活の流れ」4ステップ図（登録・相談→求人の紹介→ES・面接対策→内定）＋「ご利用は無料」と、**職種タイル**（`#catTiles`・押すと `#q` にキーワードを流す。0件の職種は出さない＝`initCatTiles()`。件数は本文も含むキーワード一致）。
- 一覧のうしろ（`#listView` 内）に「新卒とインターンのちがい」比較図とFAQ（`<details>`）。数字は書いていない。
- ⚠ 既存のID（`#heroSearch` `#heroQuick` `#totalCount` 等）は変えていない。

## 就活ガイド（/guide/・記事）— 2026-11-29〜
ハチワレさん「新卒らしく悩むポイントを基礎的な就活系で2,000記事」。計画・担当表は agentbest/content-expansion（PROGRESS.md・BRIEF-shinsotsu.md）。jobs の転職ガイド（jobsite/guide.js）を移植。
```
_guide/articles/<slug>.md（公開）・_guide/drafts/（書きかけ・.gitignore）・_guide/plan.tsv（企画2,229本・83ハブ）・_guide/taxonomy.json・_guide/RULES.md（書き方・必読）
_guide/plan-src/<hub>.tsv（テーマ別ハブの企画）＋ tools/make-guide-plan.py（業界・職種・学部・状況別の型 → plan.tsv と taxonomy.json を作り直す。slug は URL なので変えない）
  → rebuild.js → static-pages.js → guide.js の build() → guide/index.html・guide/hub/<hub>/・guide/<slug>/・guide/search/ → sitemap.xml
```
- 外枠は job-template.html から作る（`shell()`）。ヘッダー・フッターは job-template.html を直せばガイドにも効く。記事が0本なら guide/ を作らない。
- 記事・ハブの下に新卒・インターン求人4件（ハブに業界 `i`／職種 `c`／区分 `k` の対応があればその求人、3件未満なら全体）を毎朝のビルドで差し込む。
- **アイキャッチ**（11/29 v5：右に写真・左に白いカード。写真は `_guide/photos/g{グループ}-{1..3}.jpg`＝Pexels 30枚、出どころは `_guide/photos/CREDITS.md`。写っている人物を当社のアドバイザー・利用者として書かない。写真が無いグループは写真なしの型）：`python tools/make-guide-images.py`（`--drafts` で下書きも・`--all` で全部作り直し）→ `assets/guide/<slug>.jpg`（1200×630・約50KB）。タイトル・ハブが変わった記事だけ作り直す（`assets/guide/_index.json`）。guide.js は画像があれば記事の見出し下・一覧カード・og:image・構造化データに使う。⚠ 毎朝の Actions には日本語フォントが無いので作らない＝**記事を公開するときに手元で回して画像も commit する**。色はグループ（taxonomy の順）ごと。
- 公開の手順：`node tools/check-guide.js --drafts` で警告0 → drafts を articles へ移す → `python tools/make-guide-images.py` → `node rebuild.js` → 数本を目で見る → commit & push（公開はハチワレさんの合図で一括）。
- 次に書く記事は `node tools/next-batch.js`。`robots.txt` は `/_guide/` を拒否。

## おすすめ企業特集（/pickup/）— 2026-12-20
ハチワレさん「おすすめ企業特集を各サイトで用意・各ドメインに合う求人を」「新卒はヤマシタとかLTS」「プレックスも」。jobs.agent-best.net のテーマ別特集（jobsite の `pickup-pages.js` の featurePage）と同じ形・同じ見た目（`pickup-src/_style.html` は jobsite の写し）。
```
pickup-src/feature.json（載せる会社・names＝jobs.json の企業名・理由・FAQ）＋ _style.html ＋ _why.html（学生向けの「相談する理由」）
  → rebuild.js → static-pages.js → pickup-pages.js の build() → pickup/index.html ＋ sitemap.xml
```
- 載せるのは**当社と直接取引している会社だけ**（feature.json の companies）。ここに無い会社を足さない。
- 求人はこのサイトに掲載中の新卒・インターンだけ。毎朝の自動更新で作り直し、掲載が終わった求人は外れる。**掲載中の求人が0件の会社はカードごと外れる**（2026-12-20時点で野原グループ・LTSが該当。求人が入れば自動で載る）。**2社未満なら pickup/ ごと消える**（ヘッダーの「おすすめ企業特集」リンクは残るので、そのときは404になる）。
- **28卒向けだけ載せる**（2026-12-20 ハチワレさん「27卒は不要。28卒向けの求人のみ」）：feature.json の `onlyGrad: "28卒"`。対象卒業年（空なら求人名の「28卒」「2028年卒」「2028年度」）に28卒が無い求人は載せない＝年の書かれていない求人・長期インターンも外れる。卒業年が変わったらここを書き換える。プラスパシステムズは同日外した。DYM（DYM・DYMキャリア）は27卒の求人しか無く自動で外れている。
- feature.json の `exclude`（26卒|サマー）で、募集が終わった卒業年と時期を過ぎた夏インターンを特集から外す。会社ごとの `exclude` もある（野原の採用担当リーダー候補＝経験者向けを外している）。
- 求人の行には年収を出さず、区分と卒業年だけ出す（学生向けのため）。文章は公開情報だけ・数字やNo.1・応募ページへのリンク・媒体名は書かない（jobsite の pickup と同じ決まり）。出典URLは手元の `C:\Users\user\focus-lp\shinsotsu-pickup-sources.md`（Publicリポジトリに入れない）。
- 画像は jobsite と同じAI生成の特集用ビジュアル（`assets/pickup-visuals/` に architecture・executive だけ写した）。
- ヘッダーの「おすすめ企業特集」は template.html・job-template.html（ガイドにも効く）・apply-template.html の3か所。

## 勤務地の「本社所在地：」の行（2026-12-26）

Airtable「勤務地」には、実際の勤務地の下に「本社所在地：〒…」を書き添える（勤務地が分からない求人はこの行だけ）。
本社は働く場所とは限らないので、`work-location.js` の `workLoc()` で除いてから都道府県・市区町村・JobPosting の jobLocation を判定する。
残りの文に「本社」「最寄」があるときは、これまでどおり原文を使う。求人ページの「勤務地」欄は原文のまま。
⚠ jobsite・skill・shinsotsu・zaiseika-tenshoku に同じ `work-location.js` があり、各 `template.html` にも写しがある。片方だけ直さないこと。

## 求人票の細かい項目（22列・2026-12-26）

ハチワレさん「福利厚生と試用期間は分けよう」「項目を細かく分ける方向に」。Airtable 求人DB（求人票）の22列（試用期間・加入保険・年間休日数・固定残業・アクセス・募集背景・開発環境など）を `fetch-jobs.js` の `DF` が取り、値があるものだけ `job.detail` に入れる。
- 画面の組み立ては **`template.html` の `DETAIL_ROWS:start`〜`DETAIL_ROWS:end`（`detailParts()`）だけ**。`static-pages.js` はこの範囲を読み取って使う（`readDetailParts()`）。jobsite・skill・shinsotsu で同じもの（鏡写し）＋求人票システムの `detail-rows.js` に写し。片方だけ直さない。
- 募集要項の先頭に早見（`.pd-quick`・2項目以上あるときだけ）。福利厚生・勤務地・仕事内容の中の「見出し＋同じ文」は、次が見出しか末尾のときだけ取り除いて別の行・節に出す。それ以外は元の欄に残す（文を途中で切らないため）。
- Airtable の元の欄は変えていない。JobPosting（構造化データ）は元の値を使う。
- ⚠ `listAll()` に渡す列は `F` と `DF` の両方。`DF` を渡し忘れると、エラーにならず細かい項目が全部消える（取得ログの「細かい項目…あり: N件」で分かる）。
- 値を抜き出す規則の正は `C:\Users\user\jobdb-import\lib\detail_fields.js`。サイト側で値を推測しない。
