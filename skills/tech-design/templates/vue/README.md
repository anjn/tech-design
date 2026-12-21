# 技術画面のスターター

Node.js 22.12 以上。npm ci、npm run dev で開発。npm run build で厳格な型検査、デザイン検査、単一HTML出力を実行。dist/index.html を直接開く。配布時は dist/NOTICE.txt も同梱する。src/App.vue は部品の動作例。新規画面では置き換える。

- src/styles/theme.css はスキル assets/theme.css の配布用コピー。正本を更新したら再コピーする。
- src/styles/tailwind.css にテーマ、src/components に共通部品、src/theme.ts にテーマ制御と系列色がある。
- scripts/check-design.mjs は典型的な逸脱を探す簡易検査。レイアウトと表示状態はブラウザで確認する。
