# 回路設計前の確認順

CPU 仕様（命令・データパス）の拡張より先に、上流 `structure/`（BiQuinaryDecimalistStructure）の論理ブロックを固める。段 0 が済むまで `docs/ARCHITECTURE.md` の命令セットは v0.1 のまま据え置く。

0. 上流の土壌固め。`structure/docs/ELECTRICAL.md` の十進桁スライス・表示・2+5線検査について、採用型番の一次資料・pinspec・しきい値・負荷・タイミングを照合する。式の変更は上流で行い、`node structure/model/verify.mjs` を通してからサブモジュールの参照先を進める。済んだもの（上流の電気設計 v0.3、2026-12-10）: 一桁ユニットの 4 種類のカード（`digit`・`cell`・`common`・`check`）、リセット回路と SPICE、二桁ユニットの静的タイミングと波形の検証。残り: 74HC173 の実型番（CD74HC173E）の資料照合、負荷の補正とクロックの配布の差の上限、電源電流の合計、トランジスタ級のシミュレーション（上流の `docs/ELECTRICAL.md` 冒頭と 10 章）。
1. 独立・低圧の一桁表示と共通クロックで4→5・9→0を確認。
2. 二桁加算、無効符号、RUN/STEPを低圧で確認。段 0 の照合が済んだブロックから KiCad/ERC へ。
3. IN-12は既存74141系を残す案を先に比較。別ドライバ・ソケット換装・高圧配線は未承認で未検証。

## カードと回路図

`hw/cards/<card>/card.json` がピン単位の結線の正本。`python scripts/gen_card.py <card> --svg --erc` で配線表（`WIRING.md`）と KiCad 回路図（`<card>.kicad_sch`、`svg/`）を生成し、`kicad-cli` の ERC を通す。生成物は手で編集しない。`card.json` の書式は `cards/digit/card.json` を見本にする（`components` に IC と受動部品、`pins` にピン番号 → ネット、`nc` に未接続の理由、`nets` にネットの用途）。生成時に、pinspec の全ピンに接続先があるか、電源ピンの接続、入力の未接続、駆動元の無いネット、出力同士の衝突を検査する。`scripts/gen_card.py` は 7400SeriesProcessor の同名スクリプトを写して独立させたもので（IC が 9 個以上のカードは用紙を A2 にする変更を足した）、以後は相手側の変更に追従しない。

`node sim/verify.mjs` は、`card.json` の結線どおりに IC の動作モデルをつないで評価し（`sim/card.mjs`）、上流のゲート単位モデルと全入力で照合する。カードを足すときは、使う型番の動作モデルを `sim/card.mjs` に足して照合を書く。

| カード | 内容 | 状態 |
|---|---|---|
| [`digit`](cards/digit/WIRING.md) | 十進桁スライス一桁ぶん（74HC283 ×2、74HC86 ×2、74HC08 ×2、74HC32 ×2、74HC02 ×1）。桁の数だけ並べる | draft。ERC 違反 0 件、モデルと 8192 通りで一致。コネクタは暫定 |

基底のカードの正本は上流の `structure/hw/cards/` に移った（`digit`・`cell`・`common`・`check`）。上の `digit` はここに残っている移す前の写しで、ここには CPU 固有のカードだけを置く形に整理する。CPU 固有のカードは未作成。

## ピン情報（pinspec）

一次資料を目視で照合したピン情報。書式は Collection の pinspec と同じ。探す順は `hw/pinspec/` → `collection/pcb-demo/_carrier/pinspec/`。

| 置き場所 | 型番 |
|---|---|
| `hw/pinspec/`（Collection に無い型番） | 74x02・74x32・74x86・74x148・74x173・74x283・74x688 |
| `collection/pcb-demo/_carrier/pinspec/` | 74x08・74x138・74x139 ほか |

74x173 は東芝 TC74HC173AP/AF の資料で照合した。購入候補の TI CD74HC173E の資料は未収集で、採用前に照合し直す。
