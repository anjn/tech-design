# tech-design

コーディングエージェントで技術資料や操作画面を作るためのデザインスキルです。プロジェクトが変わっても配色、文字の階層、操作方法、実装技術をそろえられるよう、設計規則と実行可能なテンプレートをまとめています。

| 作りたいもの | 含まれるもの |
|---|---|
| [単体HTMLレポート](skills/tech-design/references/report.md) | Pythonの生成補助、目次、テーマ切替、コード操作、脚注、Callout |
| [技術図・グラフ](skills/tech-design/references/figure.md) | SVGの描画順、矢印、座標計算、系列と凡例の規則 |
| [1画面の技術デモ](skills/tech-design/references/demo.md)・[Webアプリ](skills/tech-design/references/vue.md) | Vue 3、TypeScript、Tailwind CSS 4、Vite、ECharts、Lucideと[共通部品](skills/tech-design/templates/vue/src/components/) |
| [スライド](skills/tech-design/references/slides.md)・[動画](skills/tech-design/references/video.md) | レイアウトと制作手順のガイド |

## Light / Dark カラーパレット

左右の見本全体に、実際の背景色（`paper`）を使っています。Light は `#F2F2F2`、Dark は `#1C212F` です。右上の白と黒は、背景の明るさを比較するための色見本です。

![共通カラーパレット。左はLight、右はDark。各テーマの背景、補助背景、罫線、文字色、5種類のアクセント色を比較](docs/palette.svg)

上段は補助背景（`wash`）、罫線（`rule`）、補助文字（`muted`）、本文（`ink`）です。下段は各アクセントの暗色・基本色・明色を並べ、基本色のカラーコードと淡い背景上の文字色を示しています。

[配色の使い方](skills/tech-design/references/colors.md) · [色の定義](skills/tech-design/assets/theme.css)

## 別のプロジェクトで使う

このリポジトリを取得し、[skills/tech-design](skills/tech-design/) をディレクトリごとコピーします。スキル本体は [SKILL.md](skills/tech-design/SKILL.md) です。サンプルや評価資料は実行時に不要です。

Codexで特定のプロジェクトに導入する場合は、このリポジトリのルートから次を実行します。コピー先のパスを実際のプロジェクトに変更してください。既存の同名スキルは上書きしません。

```sh
project=/path/to/project
mkdir -p "$project/.agents/skills"
test ! -e "$project/.agents/skills/tech-design" &&
  cp -R skills/tech-design "$project/.agents/skills/"
```

導入先で新しい会話を開き、作りたいものと入力資料を指定します。

> $tech-design を使い、docs/report.md と data/benchmark.csv から日本語の技術レポートを作成してください。report.html を直接開いて読めるようにし、明暗両テーマで図表を確認してください。

> $tech-design を使い、仕様書に沿って技術デモを作成してください。1920×1080以上でページをスクロールせず操作できるようにし、ビルド済みのHTMLとソースを提出してください。

## 必要な環境

- レポート生成補助には Python 3 を使用します。Pygments は任意です。
- [ブラウザでの撮影](skills/tech-design/references/capture.md)には Node.js 20以上と Chrome または Chromium を使用します。撮影対象と操作用スクリプトには信頼できるファイルを指定してください。
- Vueテンプレートには Node.js 22.12以上と npm を使用します。依存パッケージの初回取得にはネットワーク接続が必要です。単独デモのビルド後は `dist/index.html` を直接開けます。配布時は `dist/NOTICE.txt` も含めてください。

## 共通部品を試す

リポジトリのルートで次を実行します。型検査とデザイン検査を通過すると、部品プレビューが生成されます。

```sh
cd skills/tech-design/templates/vue
npm ci
npm run build
```

ブラウザ操作の回帰テストを行う場合は、同じディレクトリで次を実行します。

```sh
node ../../scripts/capture.mjs dist/index.html --profile 1920x1080-light \
  --setup ../../scripts/check-vue-preview.js --out ../../../../results/vue-preview
```

[共通テーマ](skills/tech-design/assets/theme.css) を変更したときは、テンプレート内の [theme.css](skills/tech-design/templates/vue/src/styles/theme.css) にも同じ内容をコピーします。リポジトリのルートで `python3 docs/palette.py` を実行すると、READMEの色見本を再生成できます。

## サンプルで比較する

各入力ディレクトリを作業用にコピーし、エージェントに `prompt.md` を渡します。評価資料は生成後の確認に使います。比較条件は[共通の評価手順](evaluation/common.md)にまとめています。

| 題材 | 入力 | 確認項目 |
|---|---|---|
| 商品APIのキャッシュ導入 | [原稿・計測値・コード](samples/html-report/api-cache/) | [レポートの評価](evaluation/html-report.md) |
| ロードバランサーの振り分け | [要件・計算モデル・操作例](samples/tech-demo/load-balancer/) | [デモの評価](evaluation/tech-demo.md) |

## 配布用ZIP

コミットしたスキルだけを取り出すには、リポジトリのルートで次を実行します。生成結果や依存ディレクトリは含まれません。

```sh
git archive --format=zip -o tech-design.zip --prefix=tech-design/ --add-file=LICENSE HEAD:skills/tech-design
```

## ライセンス

このリポジトリの独自のコードと資料は [MITライセンス](LICENSE) で公開しています。第三者の素材と依存パッケージには、それぞれのライセンスが適用されます。

同梱のSVGアイコンは Lucide の抜粋です。[Lucideのライセンス](skills/tech-design/assets/lucide/LICENSE) を参照してください。Vueテンプレートの依存関係は [package-lock.json](skills/tech-design/templates/vue/package-lock.json) で固定しています。
