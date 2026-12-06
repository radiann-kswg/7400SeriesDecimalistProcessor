# 7400SeriesDecimalistProcessor

**X5Y2DP** は五行・陰陽の2×5符号をデータに使う自作十進CPUの設計案。現行7400sCCP8とは独立しています。

- [設計・命令セット](docs/ARCHITECTURE.md)／[ハードウェアの検証順](hw/README.md)
- [命令単位モデル](sim/cpu.mjs)。このリポジトリと [BiQuinaryDecimalistStructure](https://github.com/radiann-kswg/BiQuinaryDecimalistStructure) を**同じ親フォルダ**に置き、ここで `node sim/verify.mjs`。算術モデルは上流から参照し、複製しません。
