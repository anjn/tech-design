# Lucide

全媒体のアイコンは Lucide に統一する。用途に合う図柄がなければ文字ラベルを使う。アイコンを手描きしたり、絵文字、Unicode記号、別ライブラリで代用したりしない。図の接続線、ノード、軸、データマーカーなど情報を描く図形はこの制限の対象外。

## 単体HTML・SVG

[同梱SVG](../assets/lucide/) は lucide-static 0.468.0 の抜粋。テンプレートの要素内に次の形式で記述する。JS内の文字列には入れず、状態別のアイコンをあらかじめ置いて親要素の hidden やCSSで切り替える。

```html
<button type="button" aria-label="コードをコピー">{{lucide:copy}}</button>
```

[埋め込みスクリプト](../scripts/inline_lucide.py) を実行する。SKILL_DIR は SKILL.md のあるディレクトリ。出力に必要なSVGとライセンス全文が含まれる。外部通信は不要。

```sh
python3 "$SKILL_DIR/scripts/inline_lucide.py" report.template.html report.html
```

同梱外の図柄が必要なら同じ版の公式 lucide-static の icons/ を参照し、原形のまま埋め込む。手動埋め込み時も [LICENSE](../assets/lucide/LICENSE) を成果物のコメント等に保持する。ViteのVueアプリでは @lucide/vue の対応コンポーネントを名前付きで読み込み、依存を固定する。CDN、アイコンフォント、全アイコンの一括読み込みは使わない。

## 表示と操作

- 基本20px、本文中16px。viewBox 0 0 24 24、線幅2、currentColor、線端と角の丸みは配布元を維持する。アイコンのみのボタンは40px以上。装飾SVGは aria-hidden、操作名はボタンに付ける。
- テーマ切替は現在のLightに sun、Darkに moon。操作名は切替先を示す。目次は menu、開閉は chevron-down の向きを切り替える。コード折り返しは wrap-text。コピーは copy、成功時のみ check に一時変更する。
- 再生は play、停止中の再開も play、一時停止は pause、リセットは rotate-ccw。補足は info、ヒントは lightbulb、重要は circle-alert、注意は triangle-alert、警告は octagon-alert。不要な装飾は足さない。
- オフラインで表示し、未展開のプレースホルダーがなく、各状態で正しいアイコンだけが表示されることを確認する。
