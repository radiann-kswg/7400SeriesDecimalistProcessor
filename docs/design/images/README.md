# 閲覧用の図面

CPU の構造や流れを人が読み取るための図。Claude Design のキャンバス「X5Y2DP 設計図」の頁「X5Y2DP」で作図し、PNG に書き出したもの。

- 正本ではない。内容の正本は下の表の「対応する箇所」。食い違ったら正本を正とし、図を直す。
- 図を直すときは、上流 `structure/docs/design/images/README.md`「作り方」の順で元（キャンバスの `project/work/style/src/Datapath.src.html`。`OutDisplay` と `X5Features` は白地の元が無く、`project/work/style/outdisplay.mjs`・`x5features.mjs` が直接描く）を直してから書き出し直す。この PNG を画像編集で直さない。
- 回路図（`hw/cards/<card>/svg/`）は `scripts/gen_card.py` の生成物で、ここには置かない。
- 2×5 符号・演算・桁スライスの図（符号の表、五行の巡り、繰り上がり、桁スライスなど）は上流 BiQuinaryDecimalistStructure の `docs/design/images/` に集めてあり、ここには写しを置かない。`structure/` の参照先がその図を含む版へ進んだら、`structure/docs/design/images/<ファイル>` を直接使う。

| ファイル | アートボード | 内容 | 対応する箇所 |
|---|---|---|---|
| `x5y2dp_features.png` | X5Features | README 冒頭の早見図。X5Y2DP でできること 6 項目と、まず試すコマンド | `README.md` 冒頭、`docs/ARCHITECTURE.md`、`sim/` |
| `x5y2dp_datapath.png` | Datapath | X5Y2DP v0.1 の最小データパス | `docs/ARCHITECTURE.md`「最小データパス」 |
| `x5y2dp_out_display.png` | OutDisplay | OUT の表示。出力ラッチから灯までの流れ、空・有効・表示の異常の 3 状態、代表例 | `docs/ARCHITECTURE.md`「OUT の表示（月令配当）」 |

書き出し: 2026-12-12（README 冒頭の `x5y2dp_features.png` を追加。`x5y2dp_out_display.png` を追加し、`x5y2dp_datapath.png` の出力ラッチと表示の箱を `OUT_VALID` と表示段に合わせた。Issue #2）。`docs/ARCHITECTURE.md` v0.1 に対応。図の中の点灯位置は、上流の月令の表 `f[X] = [2,4,1,0,3]` から作っている。 同日、`x5y2dp_out_display.png` の流れの箱を出力ラッチ `out` と表示段 `show` ×2 の構成に合わせ、空の説明に「リセットは値を残す」を足した。

## 図の約束

上流の図と同じ約束を使う。色・書体・枠・印の決まりと書体のライセンスは、上流 BiQuinaryDecimalistStructure の `docs/design/images/README.md`「図の約束」が正本（`structure/` の参照先がその版へ進むまでは、上流のリポジトリを直接見る）。

- 地は漆黒、線と枠は真鍮、文字は生成り。五行の色は上流の LED の案（`structure/docs/ELECTRICAL.md` 4 章）と同じ色相を、暗い地で見分けやすい明るさで使う。
- 陰陽は色でなく形で分ける。月（Y = 0）は輪、日（Y = 1）は塗り。
- 箱の種類: 暗い面に真鍮の実線の箱は 2×5 符号のデータ、一段明るい面の箱は二進（番地と命令）、破線の箱は将来の接続、角の丸い箱は入出力。
- 文字は図の幅 1128 px に対して 13 px 以上（A4 の本文幅に置いて約 6 pt 以上）。
- 書体は、題が Zen Antique、本文が Zen Old Mincho、符号・信号名が IBM Plex Mono（すべて SIL Open Font License 1.1）。設計資料 PDF（`scripts/build_handout.py`）は同じ書体を生成りの紙に組む。
