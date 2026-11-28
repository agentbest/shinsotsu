# -*- coding: utf-8 -*-
"""就活ガイドのアイキャッチ画像を作る（2026-11-29〜）。
使い方: python tools/make-guide-images.py [--all] [--drafts] [slug ...]
  _guide/articles/*.md（--drafts なら _guide/drafts/ も）の title・hub から assets/guide/<slug>.jpg（1200×630。og:image に使うので LINE 等でも出る jpg にしている）を作る。
  既にあって中身（タイトル・ハブ・デザイン版）が同じなら作り直さない（assets/guide/_index.json に控え）。--all で全部作り直す。
  ⚠ 毎朝の Actions では作らない（日本語フォントが無いため）。記事を公開するときに手元で回して画像も commit する。
  guide.js は画像があれば記事の見出し下・一覧カード・og:image に使い、無ければ出さない。
  フォントは Windows の BIZ UDゴシック（無ければ游ゴシック → Noto Sans JP）。
"""
import hashlib, json, os, re, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
G = os.path.join(ROOT, '_guide')
OUT = os.path.join(ROOT, 'assets', 'guide')
VERSION = 'v5'
PHOTOS = os.path.join(G, 'photos')   # g{グループ番号}-{n}.jpg（Pexels。出どころは photos/CREDITS.md）。無ければ写真なしの型で作る
W, H = 1200, 630
ACCENT = (199, 51, 42)       # スカーレット（サイトの --accent と同じ）
INK = (38, 32, 30)
SUB = (110, 98, 94)
# グループごとの淡い背景（サイトの --soft-* に寄せた色）
GROUP_COL = [  # (淡い背景, 模様の色) … グループごとに色を変え、一覧で見分けやすくする
  ((255, 233, 222), (244, 140, 110)),  # 始め方・スケジュール：コーラル
  ((224, 238, 255), (94, 150, 230)),   # 自己分析・企業選び：空色
  ((224, 245, 233), (76, 178, 128)),   # インターン・説明会：ミント
  ((255, 244, 208), (240, 180, 40)),   # ES・書類：山吹
  ((238, 230, 252), (150, 112, 220)),  # Webテスト・面接：ラベンダー
  ((255, 230, 238), (230, 110, 150)),  # マナー：ピンク
  ((222, 244, 246), (40, 160, 170)),   # 内定・入社：ティール
  ((246, 238, 224), (196, 140, 80)),   # 業界別：キャメル
  ((232, 236, 252), (96, 110, 200)),   # 職種別：インディゴ
  ((240, 246, 222), (130, 170, 60)),   # 学部・状況別：オリーブ
]
FONT_CAND_B = [r'C:\Windows\Fonts\BIZ-UDGothicB.ttc', r'C:\Windows\Fonts\YuGothB.ttc', r'C:\Windows\Fonts\NotoSansJP-VF.ttf']
FONT_CAND_R = [r'C:\Windows\Fonts\BIZ-UDGothicR.ttc', r'C:\Windows\Fonts\YuGothM.ttc', r'C:\Windows\Fonts\NotoSansJP-VF.ttf']

def font(cands, size):
  for p in cands:
    if os.path.exists(p): return ImageFont.truetype(p, size)
  sys.exit('日本語フォントが見つかりません（BIZ UDゴシック／游ゴシック／Noto Sans JP）')

def front(path):
  raw = open(path, encoding='utf-8-sig').read().replace('\r\n', '\n')
  m = re.match(r'^---\n([\s\S]*?)\n---\n', raw)
  fm = {}
  for line in (m.group(1) if m else '').split('\n'):
    kv = re.match(r'^([A-Za-z_]+):\s*(.*)$', line)
    if kv: fm[kv.group(1)] = kv.group(2).strip().strip('"')
  return fm

def wrap(draw, text, fnt, maxw):
  """日本語を文字単位で折り返す。行頭に来てはいけない記号は前の行に寄せる"""
  lines, cur = [], ''
  NG_HEAD = '、。，．）」』】！？ー・：'
  for ch in text:
    if draw.textlength(cur + ch, font=fnt) <= maxw: cur += ch; continue
    if ch in NG_HEAD and cur: cur += ch; lines.append(cur); cur = ''; continue
    lines.append(cur); cur = ch
  if cur: lines.append(cur)
  return lines

def stairs(draw, x, y, s, col, flag):
  """トップのヒーローと同じ「階段と旗」の模様（簡略）"""
  for i in range(4):
    draw.rounded_rectangle([x + i * s, y - (i + 1) * s * 0.55, x + (i + 1) * s - 6, y], radius=10, fill=col)
  fx = x + 4 * s - 20; fy = y - 4 * s * 0.55
  draw.line([fx, fy, fx, fy - 90], fill=flag, width=6)
  draw.polygon([(fx + 3, fy - 90), (fx + 62, fy - 72), (fx + 3, fy - 54)], fill=flag)

def photo_for(gi, slug):
  import glob
  cands = sorted(glob.glob(os.path.join(PHOTOS, f'g{gi}-*.jpg')))
  if not cands: return None
  return cands[int(hashlib.md5(slug.encode()).hexdigest(), 16) % len(cands)]

def cover(img, w, h):
  r = max(w / img.width, h / img.height)
  img = img.resize((int(img.width * r + .5), int(img.height * r + .5)), Image.LANCZOS)
  x = (img.width - w) // 2; y = (img.height - h) // 2
  return img.crop((x, y, x + w, y + h))

def render_photo(title, label, gi, path, ph):
  bg, mid = GROUP_COL[gi % len(GROUP_COL)]
  im = Image.new('RGB', (W, H), bg)
  # 右側に写真（角丸）
  PX, PW = 560, W - 560 - 40
  photo = cover(Image.open(ph).convert('RGB'), PW, H - 80)
  mask = Image.new('L', photo.size, 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, photo.width, photo.height], radius=32, fill=255)
  im.paste(photo, (PX, 40), mask)
  d = ImageDraw.Draw(im)
  # 左に白いカード（写真に少し重ねる）
  CX1 = 640
  d.rounded_rectangle([40, 64, CX1, H - 64], radius=32, fill=(255, 255, 255))
  d.rounded_rectangle([40, 64, 56, H - 64], radius=8, fill=mid)
  fb = font(FONT_CAND_B, 26)
  tw = d.textlength(label, font=fb)
  d.rounded_rectangle([84, 100, 84 + tw + 40, 100 + 48], radius=24, fill=ACCENT)
  d.text((104, 107), label, font=fb, fill=(255, 255, 255))
  main, _, sub = title.partition('｜')
  if not sub and '？' in main[:-1]:
    i = main.index('？'); main, sub = main[:i + 1], main[i + 1:]
  maxw = CX1 - 84 - 36
  for size in (52, 48, 44, 40, 38):
    fm = font(FONT_CAND_B, size)
    lines = wrap(d, main, fm, maxw)
    if len(lines) <= 3: break
  y = 172
  for ln in lines[:3]:
    d.text((84, y), ln, font=fm, fill=INK); y += int(size * 1.36)
  if sub:
    fs = font(FONT_CAND_R, 26)
    for ln in wrap(d, sub, fs, maxw)[:3]:
      d.text((84, y + 8), ln, font=fs, fill=SUB); y += 38
  ff = font(FONT_CAND_B, 20)
  d.text((84, H - 108), '就活ガイド ｜ エージェントベストジョブ学生', font=ff, fill=ACCENT)
  im.save(path, 'JPEG', quality=80, optimize=True, progressive=True)

def render(title, label, gi, path, slug=''):
  ph = photo_for(gi, slug)
  if ph: return render_photo(title, label, gi, path, ph)
  bg, mid = GROUP_COL[gi % len(GROUP_COL)]
  im = Image.new('RGB', (W, H), bg)
  d = ImageDraw.Draw(im)
  soft = tuple(int(c * 0.55 + m * 0.45) for c, m in zip(bg, mid))
  d.ellipse([W - 280, -150, W + 140, 270], fill=soft)
  d.ellipse([-130, H - 160, 170, H + 140], fill=soft)
  d.rounded_rectangle([56, 48, W - 56, H - 48], radius=36, fill=(255, 255, 255))
  d.rounded_rectangle([56, 48, 72, H - 48], radius=8, fill=mid)
  stairs(d, W - 360, H - 92, 62, soft, ACCENT)
  # ハブのバッジ
  fb = font(FONT_CAND_B, 30)
  tw = d.textlength(label, font=fb)
  d.rounded_rectangle([104, 96, 104 + tw + 44, 96 + 54], radius=27, fill=ACCENT)
  d.text((126, 104), label, font=fb, fill=(255, 255, 255))
  # タイトル：「｜」の前を大きく、後ろを小さく
  main, _, sub = title.partition('｜')
  if not sub and '？' in main[:-1]:  # 「｜」が無ければ「？」までを問いとして大きく出す
    i = main.index('？'); main, sub = main[:i + 1], main[i + 1:]
  maxw = 880   # 右下の旗に重ならない幅
  for size in (64, 60, 56, 52, 48):
    fm = font(FONT_CAND_B, size)
    lines = wrap(d, main, fm, maxw)
    if len(lines) <= 3: break
  y = 182
  for ln in lines[:3]:
    d.text((104, y), ln, font=fm, fill=INK); y += int(size * 1.38)
  if sub:
    fs = font(FONT_CAND_R, 32)
    sl = wrap(d, sub, fs, maxw)
    for ln in sl[:2]:
      d.text((104, y + 8), ln, font=fs, fill=SUB); y += 46
  # フッター
  ff = font(FONT_CAND_B, 24)
  d.text((104, H - 112), '就活ガイド ｜ エージェントベストジョブ学生', font=ff, fill=ACCENT)
  im.save(path, 'JPEG', quality=80, optimize=True, progressive=True)

def main():
  args = sys.argv[1:]
  allf = '--all' in args; drafts = '--drafts' in args
  only = {a for a in args if not a.startswith('--')}
  tax = json.load(open(os.path.join(G, 'taxonomy.json'), encoding='utf-8'))
  hub = {}
  for gi, g in enumerate(tax['groups']):
    for h in g['hubs']: hub[h[0]] = (h[1], gi)
  os.makedirs(OUT, exist_ok=True)
  idxp = os.path.join(OUT, '_index.json')
  idx = json.load(open(idxp, encoding='utf-8')) if os.path.exists(idxp) else {}
  dirs = ['articles'] + (['drafts'] if drafts else [])
  made = skip = 0
  for dn in dirs:
    dp = os.path.join(G, dn)
    if not os.path.isdir(dp): continue
    for f in sorted(os.listdir(dp)):
      if not f.endswith('.md'): continue
      slug = f[:-3]
      if only and slug not in only: continue
      fm = front(os.path.join(dp, f))
      if fm.get('hub') not in hub: print(f'ハブ不明: {slug}'); continue
      label, gi = hub[fm['hub']]
      ph = photo_for(gi, slug)
      key = hashlib.sha1(f"{VERSION}|{fm.get('title','')}|{label}|{gi}|{os.path.basename(ph) if ph else ''}|{os.path.getsize(ph) if ph else 0}".encode()).hexdigest()[:12]
      out = os.path.join(OUT, slug + '.jpg')
      if not allf and idx.get(slug) == key and os.path.exists(out): skip += 1; continue
      render(fm.get('title', slug), label, gi, out, slug)
      idx[slug] = key; made += 1
  json.dump(idx, open(idxp, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
  print(f'アイキャッチ: 作成 {made}枚・変更なし {skip}枚 → assets/guide/')

main()
