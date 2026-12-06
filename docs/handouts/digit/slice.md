# 桁スライスの位置づけ

digit カードは、上流 BiQuinaryDecimalistStructure の十進桁スライス一桁ぶんを 74HC で組んだもの。同じカードを桁の数だけ並べ、X5Y2DP v0.1 の二桁の 2×5 加算器は 2 枚で作る。

結線の正本は `hw/cards/digit/card.json`。回路の式、制御線（`MIR`・`INV`・`CE`・`K`）の意味、補正と繰り上がりの門の図は、上流の `structure/docs/ELECTRICAL.md` 3 章「十進桁スライス」が正本で、上流の「Bi-Quinary 設計資料」3 章に載っている。ここには写さない。

このカードの結線が上流の式どおりであることは、`node sim/verify.mjs` が `card.json` の結線を IC の動作モデルでたどり、上流のゲート単位モデルと全入力（8192 通り）で照合して確かめている。
