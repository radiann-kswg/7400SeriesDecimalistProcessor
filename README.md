# 7400SeriesDecimalistProcessor

**X5Y2DP** は五行・陰陽の2×5符号をデータに使う自作十進CPUの設計案。現行7400sCCP8とは独立しています。

- [設計・命令セット](docs/ARCHITECTURE.md)／[ハードウェアの検証順](hw/README.md)
- [命令単位モデル](sim/cpu.mjs)。上流の [BiQuinaryDecimalistStructure](https://github.com/radiann-kswg/BiQuinaryDecimalistStructure) を `structure/` サブモジュールとして参照します。取得後に `git submodule update --init`、続けて `node sim/verify.mjs`。算術モデルは上流から参照し、複製しません。
- 符号・演算・信号規約・回路ブロックの正本は上流の `structure/docs/ARCHITECTURE.md` と `structure/docs/ELECTRICAL.md`。CPU 仕様の拡張は、上流の桁スライス・表示・検査の回路を固めてから進めます（[検証順](hw/README.md)）。
