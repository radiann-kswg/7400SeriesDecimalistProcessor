# 2027-01-01　台帳の参照更新

collection を a1e37a4a に更新（前は 46d54984）。structure は 4828ea7 を維持した。設計変更はない。

上流で入った主な変更は、レアリティの区分への Archived (XU) の追加と全番号の再照合の初回結果（多くは保留で旧値のまま）、К1802 系・アナログ信号用・記憶器の台帳の参照、README の概要の図。

node structure/model/verify.mjs と node sim/verify.mjs はいずれも合格。検査は origin/main から作った別の作業コピーで実施した。structure の下の quint-logic と balanced-radix は取得しておらず、その分の検査は省かれている。

## 残課題

上流のレアリティは初回観測による暫定の値で、2 回目の照合（1 月 8 日以降）で変わり得る。今回の参照更新では採用品を変更していない。
