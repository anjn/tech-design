# Vueの技術デモとWebアプリ

新規作成では [スターター](../templates/vue/) を丸ごとコピーする。レポートには適用しない。Node 22.12以上。既存環境がある場合はその規約を優先する。

1. 空の成果物ディレクトリで `cp -R "$SKILL_DIR/templates/vue/." .`、`npm ci --prefer-offline`。ネットワークを使えずキャッシュがあれば npm ci --offline --ignore-scripts。ロックファイルを保持する。
2. src/App.vue の部品例を依頼内容で置換し、index.html の title を変更する。スキル内の原本を変更しない。計算は独立したTSモジュールに分ける。アイコンは @lucide/vue の名前付きimport。
3. npm run build で型検査・デザイン検査後、dist/index.html と dist/NOTICE.txt を納品する。単独デモは外部URL、public参照、ローカルfetchを避け、画像等もimportで内包する。ファイルを直接開き、[デモ](demo.md)の撮影・操作検査を行う。開発サーバー終了後も動くこと。サーバー連携アプリでは必要に応じて単一HTML化を外す。

## 部品の選択
実装前に画面の各要素を下表に対応付ける。例えば集計値が複数あれば MetricStrip、単独なら UiMetric。画面固有のCSSはSVG座標、グリッドの列幅などに限定し、余白・フォント・色の独自スケールを作らない。処理時間など繰り返す入力は列見出しか行ラベルを常に表示する。

src/components から名前付きで取得。既存の部品を同等の独自実装に置換しない。まず画面固有の配置と状態を親で組み合わせ、汎用的な差異はpropsとslotで持たせる。

|部品|使い方|
|---|---|
|DemoHeader|title、右側の既定slotに全体操作。OS初期テーマと切替を内蔵|
|UiButton|variant は primary、quiet、danger、省略で枠線。アイコンだけなら icon-only と aria-label|
|UiTooltip|label と :rows="[['項目','短い説明']]"。各組は2要素のタプル。定義一覧をホバー・フォーカスで表示|
|UiDialog|v-model の真偽値と title。内容は既定slot。起点は別の UiButton。右上、背景、Escで閉じる|
|UiSegmented|v-model は選択文字列。label と options（文字列配列）。少数の方式や設定を選択|
|UiSlider|数値v-model、label、unit、min、max、step。inline は表の行用。連動は即時、ログは @commit で確定時のみ|
|MetricStrip / UiMetric|title、items は label/value/unit の配列。節単位のヘルプをslotへ。単独なら UiMetric|
|UiTabs|label、tabs は文字列配列。#panel0、#panel1 等のslot。v-model は0始まり。ログの内側は h-full overflow-y-auto|
|TimeSeriesChart|label、names は系列名配列、rows は古い順の [論理時刻ms, 系列1値, 系列2値, ...][]。親で期間分だけ保持。window-seconds 既定30、unit 既定「件」。親で高さを確保。凡例切替・再描画・色同期を内蔵|

## テーマと検査

- src/styles/theme.css は assets/theme.css のコピー。src/styles/tailwind.css がTailwind v4への橋渡し。text-ink、text-muted、bg-paper、bg-wash、border-rule、bg-accent、text-accent-text、bg-accent-soft 等の意味別トークンを使う。明暗は変数で切替。系列は src/theme.ts の seriesColors を順に使用する。
- text-sm/base/lg/xl/2xl は14/16/20/24/32px、font-normal/semibold は400/600。角丸 rounded-md、間隔は4px刻みの gap-2/4/6/8 等。完全なクラス名を静的に列挙する。色や文字サイズ、余白、角丸の任意値を避ける。任意寸法は固有のグリッド、図の座標などに限定する。
- scripts/check-design.mjs は頻出する違反を検出する簡易検査。無効化せず原因を直す。生成CSS、SVGとCanvas、動的なスタイルは実画面と撮影記録も確認する。

テンプレート自体を変更したときは、未改変の部品プレビューをビルドして次の回帰テストを実行する。個別の成果物では画面の内容に合わせて検証スクリプトを別途作成する。

```sh
node "$SKILL_DIR/scripts/capture.mjs" dist/index.html --profile 1920x1080-light --setup "$SKILL_DIR/scripts/check-vue-preview.js" --out preview
```

### 共通部品を再利用するときの境界

- 親から変えてよいのは外側の位置・幅・高さ・並び。内部の strong や small、子divなどへの子孫セレクターで配置・フォント・余白を上書きしない。単位は数値の隣、指標が複数なら MetricStrip。違う配置が必要なら共通部品に意味のあるvariantを追加し既定の例も検査する。
- カスタムCSSの中で spacing を使ってフォントサイズを計算しない。文字は text-* クラスを使用する。図の動点・識別ラベルには seriesColors を使用し、SVGの縦横比が変わっても円を扁平にしない。経路ごとに実際の path から getPointAtLength で位置を求め、最後の枝まで到達できるかを確認する。
