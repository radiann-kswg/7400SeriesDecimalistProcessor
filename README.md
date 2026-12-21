<a href="https://github.com/radiann-kswg/LustrousTechnica_Instrument"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/LustrousTechnica-Instrument-light.svg"><img src="docs/brand/LustrousTechnica-Instrument.svg" alt="LustrousTechnica Instrument" width="64" align="right"></picture></a>

# 7400SeriesDecimalistProcessor

**五行・陰陽の 2×5 符号で数える、二桁の十進 CPU「X5Y2DP」の設計案。** データを十進 00〜99 のまま持ち、4 つの命令で「置く・足す・出す・止める」を行います。出した値は、各桁を月令の五行配当（5 土・6 水・7 火・8 木・9 金）で表示します。いまは命令単位のシミュレータで動きを確かめる段階で、回路は未製作・未検証です。現行の 7400sCCP8 とは独立した設計です。

![X5Y2DP でできること。二桁の十進 CPU、4 命令、月令の表示、空・有効・異常の区別、照合できるモデル、上流と部品資料](docs/design/images/x5y2dp_features.png)

| 項目 | 内容 |
| --- | --- |
| データ | 2×5 符号の二桁（十進 00〜99）。1 桁は陰陽 `Y`（5 以上か）と五行 `X`（5 で割った余り）の 4 ビット |
| 番地と命令 | 二進。PC 4 ビット、16 語 × 16 ビットの ROM |
| 命令 | `LDI`（置く）・`ADD`（足す）・`OUT`（出す）・`HLT`（止める） |
| 状態 | A（二桁）、C（百の位への桁上げ）、出力ラッチ（桁・carry・`OUT_VALID`）、PC、RUN／HALT／FAULT |
| 表示 | 確定した出力ラッチを月令配当で読む。空（未出力）・有効・表示の異常を分ける |
| 段階 | 設計草案（CPU 仕様 v0.1）。シミュレータで照合済み、回路は未製作・未検証 |

## やりたいことから探す

| やりたいこと | 入口 |
| --- | --- |
| CPU の構成と命令を知る | [CPU 仕様](docs/ARCHITECTURE.md) |
| 表示の決まり（月令配当、空・有効・異常）を知る | [OUT の表示](docs/ARCHITECTURE.md#out-の表示月令配当) |
| 命令の動きをプログラムで試す | [`sim/cpu.mjs`](sim/cpu.mjs)、[`sim/display.mjs`](sim/display.mjs) |
| 動きが仕様どおりか確かめる | `node sim/verify.mjs`（[`sim/verify.mjs`](sim/verify.mjs)） |
| 2×5 符号と演算の定義を知る | 上流の [BiQuinaryDecimalistStructure](https://github.com/radiann-kswg/BiQuinaryDecimalistStructure)（`structure/`） |
| 回路をどの順で確かめるかを知る | [回路設計前の確認順](hw/README.md) |
| 図を見る、設計資料の PDF を組む | [閲覧用の図面](docs/design/images/README.md)、[PDF の組み方](docs/handouts/README.md) |

## まず試す

Node.js だけで動きます。サブモジュールを取得してから実行します。

```sh
git submodule update --init
node sim/verify.mjs
```

`PASS` が出れば、命令の動き、OUT の表示、桁スライスのカードの結線が、固定した期待値と上流のモデルに一致しています。

`LDI 08; ADD 07; OUT; HLT` を動かして、表示を読む例です。

```js
import {X5Y2DP} from './sim/cpu.mjs';
import {outDisplay} from './sim/display.mjs';

const cpu = new X5Y2DP([0x100B, 0x200A, 0x3000, 0xF000]);
for (let i = 0; i < 4; i++) cpu.step();
console.log(outDisplay(cpu).numeral);                  // '15'
console.log(outDisplay(cpu, {radix: 'HEX'}).numeral);  // '0F'（数字と札だけが変わる）
```

## OUT の表示

表示は、最後に確定した出力ラッチだけから作ります。`OUT 58` の後に A を書き換えても、表示は 58 のままです。各桁は上流の月令の五行配当で読み、58 は十の位が日・土、一の位が日・木になります。

![OUT の表示。出力ラッチから検査と月令の置換を経て灯へ。空・有効・表示の異常の 3 状態と代表例](docs/design/images/x5y2dp_out_display.png)

| 状態 | 条件 | 見え方 |
| --- | --- | --- |
| 空 | まだ `OUT` していない（電源投入、リセットの後） | すべて消灯 |
| 有効 | 正常な `OUT` の後 | 数字、両桁の五行と日月、carry、進数の札が点灯。`OUT 00` は両桁とも月・土 |
| 表示の異常 | 表示へ届いた線が壊れている | すべて消灯し、表示の異常だけを知らせる。CPU は止めない |

<details>
<summary><b>詳しく</b>（データパス、命令、上流との関係、資料の作り方）</summary>

### データパス

![X5Y2DP v0.1 の最小データパス](docs/design/images/x5y2dp_datapath.png)

プログラムの番地と命令は二進、データは 2×5 符号の二桁です。下位桁の桁上げだけを上位桁へ伝え、上位桁の桁上げを C に持ちます。データ RAM・分岐・スタック・割込みはまだありません。

### 命令

16 ビット語の上位 4 ビットが命令、次の 4 ビットは予約（0）、下位 8 ビットが即値です。

| 命令 | 語の例 | 作用 |
| --- | --- | --- |
| `LDI` | `100B`（08 を置く） | 即値を A へ置き、C を 0 にする |
| `ADD` | `200A`（07 を足す） | A と即値を十進で足す。下 2 桁を A に、百の位への桁上げを C に |
| `OUT` | `3000` | A と C を出力ラッチへ置き、`OUT_VALID` を 1 にする |
| `HLT` | `F000` | 停止 |

未定義の命令、予約ビットが 0 でない語、無効な符号の即値は FAULT で止まり、A・C・出力ラッチを変えません。`ADD` は十進加算のままで、月令の相生・相剋は命令にありません。細部は [CPU 仕様](docs/ARCHITECTURE.md)。

### 上流と部品資料

- 符号・演算・信号規約・回路ブロックの正本は、上流 [BiQuinaryDecimalistStructure](https://github.com/radiann-kswg/BiQuinaryDecimalistStructure) の `structure/docs/ARCHITECTURE.md` と `structure/docs/ELECTRICAL.md` です。算術のモデル、月令の変換の表、2+5 線の検査は上流の関数を使い、ここでは複製しません。
- 基底のカード（一桁ユニットの `digit`・`cell`・`common`・`check`）と、Unity・.NET・JavaScript の仮想回路の正本も上流にあります（`structure/hw/cards/`、`structure/hw/README.md`）。ここの `hw/cards/digit/`・`scripts/gen_card.py`・`hw/pinspec/` は移す前の写しで、X5Y2DP の回路の作業を再開するときに整理します。
- IC の一次資料とピン情報は [7400SeriesCollection](https://github.com/radiann-kswg/7400SeriesCollection) を `collection/` サブモジュールとして参照します。Collection に無い型番のピン情報は `hw/pinspec/` に置きます。データシートの PDF は Git 管理外です。
- CPU 仕様の拡張は、上流の論理ブロックを固めてから進めます。OUT 専用の表示段は上流の `show` 二桁と CPU 側の `hw/cards/out` を接続します。[負荷・切替波形と代表経路の SPICE](hw/README.md) まで確認し、基板と実機は未検証です。

### 置き場所

| 場所 | 内容 |
| --- | --- |
| `docs/ARCHITECTURE.md` | CPU 仕様の草案（データパス、命令、OUT の表示） |
| `sim/` | 命令単位モデル `cpu.mjs`、表示段のモデル `display.mjs`、カードの結線の評価 `card.mjs`、照合 `verify.mjs`、電源投入時の灯の電流の試算 `out_stage_led.cir` |
| `hw/` | 回路の確認順、カード、ピン情報 |
| `docs/design/images/` | 閲覧用の図面（Claude Design のキャンバスから書き出した PNG） |
| `docs/handouts/`、`scripts/build_handout.py` | 設計資料の PDF の構成ファイルと組版 |
| `structure/`、`collection/` | サブモジュール（上流の Bi-Quinary 論理、IC の資料）。直接編集しない |

### 設計資料の PDF

設計の文書は Markdown が正本で、PDF はそこから組みます。PDF は Git 管理外です。

```sh
python scripts/build_handout.py X5Y2DP_design --out .private/docs-PDF --archive
```

pandoc と Chrome（または Edge）が要ります。書式と組み方は [`docs/handouts/README.md`](docs/handouts/README.md)、図の約束は [`docs/design/images/README.md`](docs/design/images/README.md)。

</details>

## ライセンス

MIT License（[LICENSE](LICENSE)）。サブモジュール（`structure/`・`collection/`）はそれぞれのライセンスに従う。データシートの本文・図表は含まない。

**創作ロールプレイプロンプトは、このリポジトリの MIT ライセンスの対象に含みません。** 外部またはプロジェクト設定から参照するキャラクター設定とプロンプトは、出典で示された権利者の利用条件に従います。百花繚乱研究所のキャラクターについては、[百花繚乱研究所ガイドライン](https://github.com/radiann-kswg/100BeautiesLab_CreationsDB/blob/develop/guideline.md)を参照してください。このリポジトリに置く [`SOUL.md`](SOUL.md)（「52(イツギ)」のロールプレイプロンプトの写し）は CC BY-NC 4.0 で、条件は [ROLEPLAY-LICENSE.md](ROLEPLAY-LICENSE.md) にあります。

ラストラステクニカ・インストゥルメントのロゴ（[`docs/brand/`](docs/brand/README.md)）はこのリポジトリの MIT License の対象に含まず、[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.ja) で提供します。
