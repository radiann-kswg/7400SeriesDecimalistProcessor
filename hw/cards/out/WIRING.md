# out 配線表

> `scripts/gen_card.py` による生成物。手で編集せず `card.json` を直して再生成する。

- 名称: 出力ラッチ（OUT で確定した二桁・carry・OUT_VALID の保持と、carry・進数の札 DEC の灯）
- 実装する役割: OUT
- 状態: draft
- 回路図: [`out.kicad_sch`](out.kicad_sch) / [`svg/out.svg`](svg/out.svg)

- 補足: X5Y2DP 固有のカード。OUT 命令で A の二桁と C を取り込み、上流の表示段カード show（structure/hw/cards/show）二枚へ渡す。構成の説明は hw/README.md「OUT 専用表示段」。
- 補足: 74HC173 を 4 個使う。U1 が一の位、U2 が十の位、U3 が carry、U5 が OUT_VALID。4 個とも G1_n に OUTLD_n、G2_n に OUT_INH を入れるので、取り込むのは OUTLD_n が L かつ WINH と CLR がともに L の立ち上がりだけ。
- 補足: U6 の 1 番目の OR で OUT_INH = WINH or CLR を作る。CLR を立ち上がりの 50 ns 以上前から安定させれば、リセットと OUT が競合しても桁と carry は保持し、WINH は 1 入力ぶんだけを追加する。CLK は共通のまま。
- 補足: 74HC173 の CLR 端子のうち共通部の CLR をつなぐのは U5（OUT_VALID）だけ。U1〜U3 の CLR は GND に固定し、リセットでは桁と carry を消さない（Issue #1。電源投入直後の中身は不定でよく、OUT_VALID が L のあいだは表示しない）。
- 補足: OUT_VALID は U5 の 1D を VCC に固定して作る。最初の OUT で H になり、リセット（CLR が H）でだけ L に戻る。CLR は非同期で、クロックより優先する。
- 補足: O0_*・O1_* は show の S_*、VALID は両方の show の VALID へ渡す。show は check なし（AOK を LOK へ）で使い、互いの SH_n を相手の SHX_n へ入れる。
- 補足: SHOW = nor(SH0_n, SH1_n) は、両桁の show が点灯してよいとき（OUT_VALID が H で、二桁とも符号が有効）だけ H。carry の灯と進数の札の灯は、どちらも SHOW が H のときだけ点く。
- 補足: carry の灯は CARRY_ON = nor(nor(O_C, O_C), nor(SHOW, SHOW))。74HC02 の出力から抵抗と LED を GND 側へ流す（吐き出しで駆動する）。
- 補足: 進数の札 DEC の灯は SHOW を U6 の 2 番目の OR（B は GND）で受けて DEC_ON から抵抗と LED で点ける。五行と日月の灯は十進の読みだけを表すので、このカードの札は DEC だけにする。HEX の札は、A〜F を表示できる表示器（7 セグメントなど）かソフトウェアの側に置く（Issue #1。sim/display.mjs の radix）。SHOW は U4 の入力 2 本と U6 の 1 入力を駆動する。
- 補足: SH0_n・SH1_n は show カードの側で 10 kΩ で VCC へ引いてある。show を付けないで動かすときは、この 2 本を VCC へつなぐ（74HC の入力は開放にしない）。
- 補足: 74HC173 の出力制御 M_n・N_n は GND に固定する（出力は常に有効）。U3・U5 の使わない D は GND、使わない Q は開放。
- 補足: LED の抵抗値は VF の低い色（赤・黄・緑）を想定した 1 kΩ。色を決めたら structure/docs/ELECTRICAL.md 5 章の 2 通りに合わせて置き換える。
- 補足: 数値の表示器（IN-12、7 セグメント）と高圧はこのカードに含めない。
- 補足: カードコネクタは暫定（2.54 mm ピッチの 2 × 15 ピンヘッダを想定）。基板の形を決めるときに確定する。
- 補足: node sim/verify.mjs が、この card.json の結線を IC の動作モデルでつないで評価し、命令単位モデルの出力ラッチと照合する。

## U1 — 74x173（TC74HC173AP（東芝の資料で照合。実型番は未決で、上流の cell と同じ扱い））

- 役割: 一の位の保持（1Q〜4Q = X0・X1・X2・Y）
- pinspec: `hw/pinspec/74x173.json`（TC74HC173AP/AF / 照合日 2026-12-06 / 読み取り信頼度 95%）

| ピン | 名称 | 方向 | 接続ネット |
|---:|---|---|---|
| 1 | ~{M}（L アクティブ） | input | `GND` |
| 2 | ~{N}（L アクティブ） | input | `GND` |
| 3 | 1Q | tri_state | `O0_X0` |
| 4 | 2Q | tri_state | `O0_X1` |
| 5 | 3Q | tri_state | `O0_X2` |
| 6 | 4Q | tri_state | `O0_Y` |
| 7 | CK | input | `CLK` |
| 8 | GND | ground | `GND` |
| 9 | ~{G1}（L アクティブ） | input | `OUTLD_n` |
| 10 | ~{G2}（L アクティブ） | input | `OUT_INH` |
| 11 | 4D | input | `A0_Y` |
| 12 | 3D | input | `A0_X2` |
| 13 | 2D | input | `A0_X1` |
| 14 | 1D | input | `A0_X0` |
| 15 | CLR | input | `GND` |
| 16 | VCC | power | `VCC` |

## U2 — 74x173（TC74HC173AP（東芝の資料で照合。実型番は未決で、上流の cell と同じ扱い））

- 役割: 十の位の保持（1Q〜4Q = X0・X1・X2・Y）
- pinspec: `hw/pinspec/74x173.json`（TC74HC173AP/AF / 照合日 2026-12-06 / 読み取り信頼度 95%）

| ピン | 名称 | 方向 | 接続ネット |
|---:|---|---|---|
| 1 | ~{M}（L アクティブ） | input | `GND` |
| 2 | ~{N}（L アクティブ） | input | `GND` |
| 3 | 1Q | tri_state | `O1_X0` |
| 4 | 2Q | tri_state | `O1_X1` |
| 5 | 3Q | tri_state | `O1_X2` |
| 6 | 4Q | tri_state | `O1_Y` |
| 7 | CK | input | `CLK` |
| 8 | GND | ground | `GND` |
| 9 | ~{G1}（L アクティブ） | input | `OUTLD_n` |
| 10 | ~{G2}（L アクティブ） | input | `OUT_INH` |
| 11 | 4D | input | `A1_Y` |
| 12 | 3D | input | `A1_X2` |
| 13 | 2D | input | `A1_X1` |
| 14 | 1D | input | `A1_X0` |
| 15 | CLR | input | `GND` |
| 16 | VCC | power | `VCC` |

## U3 — 74x173（TC74HC173AP（東芝の資料で照合。実型番は未決で、上流の cell と同じ扱い））

- 役割: carry（1Q）。CLR は GND に固定（リセットで消さない）
- pinspec: `hw/pinspec/74x173.json`（TC74HC173AP/AF / 照合日 2026-12-06 / 読み取り信頼度 95%）

| ピン | 名称 | 方向 | 接続ネット |
|---:|---|---|---|
| 1 | ~{M}（L アクティブ） | input | `GND` |
| 2 | ~{N}（L アクティブ） | input | `GND` |
| 3 | 1Q | tri_state | `O_C` |
| 4 | 2Q | tri_state | （未接続: 使わないビット（2D は GND）） |
| 5 | 3Q | tri_state | （未接続: 使わないビット（3D は GND）） |
| 6 | 4Q | tri_state | （未接続: 使わないビット（4D は GND）） |
| 7 | CK | input | `CLK` |
| 8 | GND | ground | `GND` |
| 9 | ~{G1}（L アクティブ） | input | `OUTLD_n` |
| 10 | ~{G2}（L アクティブ） | input | `OUT_INH` |
| 11 | 4D | input | `GND` |
| 12 | 3D | input | `GND` |
| 13 | 2D | input | `GND` |
| 14 | 1D | input | `C` |
| 15 | CLR | input | `GND` |
| 16 | VCC | power | `VCC` |

## U4 — 74x02（SN74HC02N）

- 役割: carry の灯の条件（SHOW・C_n・SHOW_n・CARRY_ON）。SHOW を U6 に渡す
- pinspec: `hw/pinspec/74x02.json`（SCLS076G / 照合日 2026-12-06 / 読み取り信頼度 95%）

| ピン | 名称 | 方向 | 接続ネット |
|---:|---|---|---|
| 1 | 1Y | output | `SHOW` |
| 2 | 1A | input | `SH0_n` |
| 3 | 1B | input | `SH1_n` |
| 4 | 2Y | output | `C_n` |
| 5 | 2A | input | `O_C` |
| 6 | 2B | input | `O_C` |
| 7 | GND | ground | `GND` |
| 8 | 3A | input | `SHOW` |
| 9 | 3B | input | `SHOW` |
| 10 | 3Y | output | `SHOW_n` |
| 11 | 4A | input | `C_n` |
| 12 | 4B | input | `SHOW_n` |
| 13 | 4Y | output | `CARRY_ON` |
| 14 | VCC | power | `VCC` |

## U5 — 74x173（TC74HC173AP（東芝の資料で照合。実型番は未決で、上流の cell と同じ扱い））

- 役割: OUT_VALID（1Q。1D は VCC に固定、CLR で L に戻る）
- pinspec: `hw/pinspec/74x173.json`（TC74HC173AP/AF / 照合日 2026-12-06 / 読み取り信頼度 95%）

| ピン | 名称 | 方向 | 接続ネット |
|---:|---|---|---|
| 1 | ~{M}（L アクティブ） | input | `GND` |
| 2 | ~{N}（L アクティブ） | input | `GND` |
| 3 | 1Q | tri_state | `VALID` |
| 4 | 2Q | tri_state | （未接続: 使わないビット（2D は GND）） |
| 5 | 3Q | tri_state | （未接続: 使わないビット（3D は GND）） |
| 6 | 4Q | tri_state | （未接続: 使わないビット（4D は GND）） |
| 7 | CK | input | `CLK` |
| 8 | GND | ground | `GND` |
| 9 | ~{G1}（L アクティブ） | input | `OUTLD_n` |
| 10 | ~{G2}（L アクティブ） | input | `OUT_INH` |
| 11 | 4D | input | `GND` |
| 12 | 3D | input | `GND` |
| 13 | 2D | input | `GND` |
| 14 | 1D | input | `VCC` |
| 15 | CLR | input | `CLR` |
| 16 | VCC | power | `VCC` |

## U6 — 74x32（SN74HC32N）

- 役割: 出力ラッチの取り込み禁止と DEC の灯の負荷分離
- pinspec: `hw/pinspec/74x32.json`（SCLS200F / 照合日 2026-12-06 / 読み取り信頼度 95%）

| ピン | 名称 | 方向 | 接続ネット |
|---:|---|---|---|
| 1 | 1A | input | `WINH` |
| 2 | 1B | input | `CLR` |
| 3 | 1Y | output | `OUT_INH` |
| 4 | 2A | input | `SHOW` |
| 5 | 2B | input | `GND` |
| 6 | 2Y | output | `DEC_ON` |
| 7 | GND | ground | `GND` |
| 8 | 3Y | output | （未接続: 使わないゲートの出力） |
| 9 | 3A | input | `GND` |
| 10 | 3B | input | `GND` |
| 11 | 4Y | output | （未接続: 使わないゲートの出力） |
| 12 | 4A | input | `GND` |
| 13 | 4B | input | `GND` |
| 14 | VCC | power | `VCC` |

## 受動部品

| 参照名 | 種類 | 値 | 1 番 | 2 番 | 役割 |
|---|---|---|---|---|---|
| R1 | R | 1k | `CARRY_ON` | `LA_CARRY` | carry の LED の電流制限 |
| D1 | LED | carry | `LA_CARRY` | `GND` | carry の灯（H で点灯。GND 側へ流す） |
| R2 | R | 1k | `DEC_ON` | `LA_DEC` | 進数の札 DEC の LED の電流制限 |
| D2 | LED | DEC | `LA_DEC` | `GND` | 進数の札 DEC の灯（H で点灯。GND 側へ流す） |
| C1 | C | 0.1u | `VCC` | `GND` | U1 のパスコン（VCC ピンの近く） |
| C2 | C | 0.1u | `VCC` | `GND` | U2 のパスコン（VCC ピンの近く） |
| C3 | C | 0.1u | `VCC` | `GND` | U3 のパスコン（VCC ピンの近く） |
| C4 | C | 0.1u | `VCC` | `GND` | U4 のパスコン（VCC ピンの近く） |
| C6 | C | 0.1u | `VCC` | `GND` | U5 のパスコン（VCC ピンの近く） |
| C7 | C | 0.1u | `VCC` | `GND` | U6 のパスコン（VCC ピンの近く） |
| C5 | CP | 47u/16V | `VCC` | `GND` | カードの電源の平滑（接続口の近く） |

## J1 — カードコネクタ（暫定 2 × 15（30 極）。VCC 2・GND 3）

| 端子 | 信号 |
|---:|---|
| 1 | `VCC` |
| 2 | `GND` |
| 3 | `CLK` |
| 4 | `OUTLD_n` |
| 5 | `WINH` |
| 6 | `CLR` |
| 7 | `A0_Y` |
| 8 | `A0_X2` |
| 9 | `A0_X1` |
| 10 | `A0_X0` |
| 11 | `A1_Y` |
| 12 | `A1_X2` |
| 13 | `A1_X1` |
| 14 | `A1_X0` |
| 15 | `C` |
| 16 | `O0_Y` |
| 17 | `O0_X2` |
| 18 | `O0_X1` |
| 19 | `O0_X0` |
| 20 | `O1_Y` |
| 21 | `O1_X2` |
| 22 | `O1_X1` |
| 23 | `O1_X0` |
| 24 | `O_C` |
| 25 | `VALID` |
| 26 | `SH0_n` |
| 27 | `SH1_n` |
| 28 | `GND` |
| 29 | `GND` |
| 30 | `VCC` |

## ネット一覧

| ネット | 用途 | 接続先 |
|---|---|---|
| `A0_X0` | A レジスタの一の位の余り X（cell の Q_X）。入力 | U1.14（1D）、J1（コネクタ） |
| `A0_X1` | A レジスタの一の位の余り X（cell の Q_X）。入力 | U1.13（2D）、J1（コネクタ） |
| `A0_X2` | A レジスタの一の位の余り X（cell の Q_X）。入力 | U1.12（3D）、J1（コネクタ） |
| `A0_Y` | A レジスタの一の位の陰陽（cell の Q_Y）。入力 | U1.11（4D）、J1（コネクタ） |
| `A1_X0` | A レジスタの十の位の余り X。入力 | U2.14（1D）、J1（コネクタ） |
| `A1_X1` | A レジスタの十の位の余り X。入力 | U2.13（2D）、J1（コネクタ） |
| `A1_X2` | A レジスタの十の位の余り X。入力 | U2.12（3D）、J1（コネクタ） |
| `A1_Y` | A レジスタの十の位の陰陽。入力 | U2.11（4D）、J1（コネクタ） |
| `C` | 桁上げフラグ。入力 | U3.14（1D）、J1（コネクタ） |
| `CARRY_ON` | carry の灯を点けるとき H（O_C かつ SHOW） | U4.13（4Y）、R1.1（1） |
| `CLK` | 共通クロック。立ち上がりで取り込む。入力 | U1.7（CK）、U2.7（CK）、U3.7（CK）、U5.7（CK）、J1（コネクタ） |
| `CLR` | H で OUT_VALID をクリアし、桁と carry の取り込みを止める（U5.15、U6.2）。入力 | U5.15（CLR）、U6.2（1B）、J1（コネクタ） |
| `C_n` | O_C の反転 | U4.4（2Y）、U4.11（4A） |
| `DEC_ON` | U6.6 から R2 を経て DEC の灯へ。SHOW と同極性。 | U6.6（2Y）、R2.1（1） |
| `GND` | グラウンド | U1.1（~{M}）、U1.2（~{N}）、U1.8（GND）、U1.15（CLR）、U2.1（~{M}）、U2.2（~{N}）、U2.8（GND）、U2.15（CLR）、U3.1（~{M}）、U3.2（~{N}）、U3.8（GND）、U3.11（4D）、U3.12（3D）、U3.13（2D）、U3.15（CLR）、U4.7（GND）、U5.1（~{M}）、U5.2（~{N}）、U5.8（GND）、U5.11（4D）、U5.12（3D）、U5.13（2D）、U6.5（2B）、U6.7（GND）、U6.9（3A）、U6.10（3B）、U6.12（4A）、U6.13（4B）、D1.2（K）、D2.2（K）、C1.2（2）、C2.2（2）、C3.2（2）、C4.2（2）、C6.2（2）、C7.2（2）、C5.2（-）、J1（コネクタ）、J1（コネクタ）、J1（コネクタ） |
| `LA_CARRY` | carry の LED のアノード（抵抗の先） | R1.2（2）、D1.1（A） |
| `LA_DEC` | 進数の札 DEC の LED のアノード（抵抗の先） | R2.2（2）、D2.1（A） |
| `O0_X0` | 出力ラッチの一の位の余り X（show の S_X へ）。出力 | U1.3（1Q）、J1（コネクタ） |
| `O0_X1` | 出力ラッチの一の位の余り X（show の S_X へ）。出力 | U1.4（2Q）、J1（コネクタ） |
| `O0_X2` | 出力ラッチの一の位の余り X（show の S_X へ）。出力 | U1.5（3Q）、J1（コネクタ） |
| `O0_Y` | 出力ラッチの一の位の陰陽（show の S_Y へ）。出力 | U1.6（4Q）、J1（コネクタ） |
| `O1_X0` | 出力ラッチの十の位の余り X。出力 | U2.3（1Q）、J1（コネクタ） |
| `O1_X1` | 出力ラッチの十の位の余り X。出力 | U2.4（2Q）、J1（コネクタ） |
| `O1_X2` | 出力ラッチの十の位の余り X。出力 | U2.5（3Q）、J1（コネクタ） |
| `O1_Y` | 出力ラッチの十の位の陰陽。出力 | U2.6（4Q）、J1（コネクタ） |
| `OUTLD_n` | L で OUT の取り込みを指示する（74HC173 の G1_n）。命令の復号から。入力 | U1.9（~{G1}）、U2.9（~{G1}）、U3.9（~{G1}）、U5.9（~{G1}）、J1（コネクタ） |
| `OUT_INH` | U6.3 から U1〜U3・U5 の G2_n へ。WINH または CLR が H で取り込みを止める。 | U1.10（~{G2}）、U2.10（~{G2}）、U3.10（~{G2}）、U5.10（~{G2}）、U6.3（1Y） |
| `O_C` | 出力ラッチの carry。出力 | U3.3（1Q）、U4.5（2A）、U4.6（2B）、J1（コネクタ） |
| `SH0_n` | 一の位の show の SH_n。L で点灯してよい。入力 | U4.2（1A）、J1（コネクタ） |
| `SH1_n` | 十の位の show の SH_n。L で点灯してよい。入力 | U4.3（1B）、J1（コネクタ） |
| `SHOW` | 両桁とも点灯してよいとき H（nor(SH0_n, SH1_n)）。U6 で DEC_ON を駆動する | U4.1（1Y）、U4.8（3A）、U4.9（3B）、U6.4（2A） |
| `SHOW_n` | SHOW の反転 | U4.10（3Y）、U4.12（4B） |
| `VALID` | OUT_VALID。H で出力ラッチの中身が有効（両方の show の VALID へ）。出力 | U5.3（1Q）、J1（コネクタ） |
| `VCC` | 5 V 電源 | U1.16（VCC）、U2.16（VCC）、U3.16（VCC）、U4.14（VCC）、U5.14（1D）、U5.16（VCC）、U6.14（VCC）、C1.1（1）、C2.1（1）、C3.1（1）、C4.1（1）、C6.1（1）、C7.1（1）、C5.1（+）、J1（コネクタ）、J1（コネクタ） |
| `WINH` | H で取り込みを止める（common カードから U6.1 へ）。入力 | U6.1（1A）、J1（コネクタ） |

## 検査結果

- 警告なし
