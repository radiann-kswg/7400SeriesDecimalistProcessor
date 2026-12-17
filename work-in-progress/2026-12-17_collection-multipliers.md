# 乗算器の分類変更に追従

`git submodule update --remote --checkout -- collection` で 3c64dec1 から be62d783 に更新。743型番の分類と使用例を照合し、`node structure/model/verify.mjs`・`node sim/verify.mjs` が成功した。命令・制御・回路に変更はなく、Wolfram での設計検証と PDF 再生成は対象外。

## 残課題

所有者指定でローカルのみ。記録版は 3c64dec1 のまま。別作業による structure の差分は維持。
