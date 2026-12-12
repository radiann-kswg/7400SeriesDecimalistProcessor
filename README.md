# 7400SeriesDecimalistProcessor

**X5Y2DP** は五行・陰陽の2×5符号をデータに使う自作十進CPUの設計案。現行7400sCCP8とは独立しています。

- [設計・命令セット](docs/ARCHITECTURE.md)／[ハードウェアの検証順](hw/README.md)
- 設計資料の PDF は Markdown から組みます（[組み方](docs/handouts/README.md)、[閲覧用の図面](docs/design/images/README.md)）。PDF は Git 管理外です。
- [命令単位モデル](sim/cpu.mjs)。上流の [BiQuinaryDecimalistStructure](https://github.com/radiann-kswg/BiQuinaryDecimalistStructure) を `structure/` サブモジュールとして参照します。取得後に `git submodule update --init`、続けて `node sim/verify.mjs`。算術モデルは上流から参照し、複製しません。
- OUT の表示は、確定した出力ラッチを上流の月令の五行配当（余り 0〜4 を土・水・火・木・金）で読み、空（未出力）・有効・表示の異常を分けます（[OUT の表示](docs/ARCHITECTURE.md#out-の表示月令配当)、モデルは [表示段](sim/display.mjs)）。いまはシミュレータでの照合までで、表示の回路は未設計です。
- 符号・演算・信号規約・回路ブロックの正本は上流の `structure/docs/ARCHITECTURE.md` と `structure/docs/ELECTRICAL.md`。CPU 仕様の拡張は、上流の桁スライス・表示・検査の回路を固めてから進めます（[検証順](hw/README.md)）。
- 基底のカード（一桁ユニットの `digit`・`cell`・`common`・`check`）と、Unity・.NET・JavaScript の仮想回路の正本は上流にあります（上流の `docs/REQUIREMENTS.md` D3）。カードは `structure/hw/cards/`、回路の説明は `structure/docs/ELECTRICAL.md`（v0.3）、生成と検証の手順は `structure/hw/README.md` にあります。上流の一桁ユニットの電気設計は要件定義の完了の条件までそろい、次は X5Y2DP 側への展開です。ここの `hw/cards/digit/`・`scripts/gen_card.py`・`hw/pinspec/` は移す前の写しで、X5Y2DP の作業を再開するときに最初に整理します（上流の `docs/REQUIREMENTS.md` 5 章）。
- IC の一次資料とピン情報は [7400SeriesCollection](https://github.com/radiann-kswg/7400SeriesCollection) を `collection/` サブモジュールとして参照します。Collection に無い型番のピン情報は `hw/pinspec/` に置きます。データシートの PDF は Collection でも Git 管理外で、手元の Collection の `datasheets/_download/` にあります。
