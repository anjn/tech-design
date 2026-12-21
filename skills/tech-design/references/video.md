# 技術動画

標準は1920×1080、30fps、無音の字幕付きMP4。外周96px、間隔48px、見出し66px、説明42px、図中最小32px。字幕は下部に専用領域を確保し2行以内。工程の変化に合わせて該当箇所を強調し、同じ対象を同位置に保つ。導入と結論に静止時間を確保する。

1. 秒数と各場面の開始・終了フレーム、表示文、変化する対象を決める。HTML内のSVGを renderFrame(i) で絶対フレーム番号から描画する。実時間タイマーや乱数に依存しない。
2. PlaywrightのChromiumを等倍で開き、document.fonts.ready と日本語表示を確認。i=0から総フレーム数−1まで描画完了後にPNGを新規ディレクトリ frames へ6桁連番で保存。
3. 次のコマンドで動画化し、総フレーム数、時間、解像度を照合する。冒頭、各切替の前後、末尾を再生して字幕と図の同期を確認。動画と再生成用ソースを渡す。

```sh
ffmpeg -framerate 30 -start_number 0 -i frames/%06d.png -c:v libx264 -pix_fmt yuv420p -movflags +faststart video.mp4
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,duration video.mp4
```
