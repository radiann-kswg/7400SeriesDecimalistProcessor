# 設計資料（PDF）の構成ファイル

リポジトリの Markdown・閲覧用の図面・回路図を 1 冊の PDF に組むための構成ファイルと、その資料のための書き下ろしの章を置く。本文の正本は各 Markdown のままで、ここには写さない。PDF は置かない。

| 資料 | 構成ファイル | 内容 |
|---|---|---|
| X5Y2DP 設計資料 | [`X5Y2DP_design.json`](X5Y2DP_design.json) | `README.md`、CPU 仕様 `docs/ARCHITECTURE.md`、`hw/README.md`、付録に閲覧用の図面の一覧 |
| digit カード設計資料 | [`digit.json`](digit.json) | 桁スライスの位置づけ、回路図、配線表 |
| out カード設計資料 | [`out.json`](out.json) | 出力ラッチと表示制御の回路図、配線表 |

2×5 符号・演算・桁スライス・信号規約の説明と図は、上流 BiQuinaryDecimalistStructure の「Bi-Quinary 設計資料」（`structure/docs/handouts/BiQuinary_design.json`）に収める。ここの冊には載せず、章の中から上流の章を指す。

## 組み方

```
python scripts/build_handout.py X5Y2DP_design --out .private/docs-PDF --archive  # 設計資料 PDF: X5Y2DP_design.pdf を上書きし、前の版を .archive/ へ移す
python scripts/build_handout.py digit              # .temp/handouts/digit_<日付>.pdf を作る（配る前の確認用）
python scripts/build_handout.py digit --keep-html  # 組版前の HTML も残す（見た目の確認用）
```

- 要るもの: [pandoc](https://pandoc.org/)、Chrome か Edge（ヘッドレスで PDF を書き出す）。Python は標準ライブラリだけ。
- 出力先の `.private/` と `.temp/` は Git 管理外。PDF はコミットしない。
- 見た目（書体・配色・表・章番号の灯）は `scripts/build_handout.py` の `CSS` にまとめてある。図の約束は [`../design/images/README.md`](../design/images/README.md)。

## 構成ファイル `<名前>.json`

| キー | 中身 |
|---|---|
| `title` / `subtitle` | 表紙の題と副題。頁の上の見出しは `title`（日付） |
| `repository` | 表紙の題の上に出すリポジトリ名。省くとリポジトリのフォルダ名 |
| `cover_image` | 表紙の図（リポジトリからの相対パス） |
| `status` | 表紙の「状態」の欄 |
| `contents` | 表紙の「収録」の欄 |
| `note` | 表紙の下の注記 |
| `chapters` | 章の並び（下の表） |

章（`chapters` の要素）は、次のどれか 1 つで中身を指す。パスはリポジトリのルートからの相対パス。

| キー | 中身 |
|---|---|
| `md` | Markdown を 1 本。先頭が `# 見出し` ならそれを章の題にする（`title` を書けばそちらが優先）。下の `include` を展開する |
| `schematic` | 回路図の SVG（`scripts/gen_card.py` の生成物）。描いてある範囲に詰めて、A3 横の頁に置く |
| `code` | ソースコードを 1 本、そのまま載せる |

共通のキー: `num`（章番号。「付録 A」なども可。数字だけの番号には、その数を 2×5 符号で表す灯が付く）、`title`、`source_label`（章の題の下に出す出典。既定はパス）、`figure_before`（`{"src", "caption"}`。章の頭に置く図）、`note`（`schematic` の説明文）、`mermaid`（下の節）。

## 書き下ろしの章から正本を取り込む `include`

書き下ろしの章（`docs/handouts/<名前>/*.md`）でほかの文書の表や節を使うときは、写さずに次の 1 行で取り込む。HTML コメントなので GitHub 上では見えない。組むたびに正本から取り込むので、正本を直せば資料も追従する。

```
<!-- include: hw/README.md section="## カードと回路図" table=1 -->
```

| 引数 | 意味 |
|---|---|
| 先頭のパス | 取り込む Markdown |
| `section` | 見出しの行（前方一致）。その見出しから、同じか上の階層の次の見出しの手前まで。省略すると文書全体 |
| `table` | 範囲の中の何番目の表か（1 から）。`rows`（先頭の列の値を `;` で区切る。見出し行は常に入る）と `cols`（左から何列）で絞れる |
| `lines` | 範囲の中で、これで始まる行だけを取り込む（`;` で区切って複数） |

`table` も `lines` も無ければ、見出しの行を除いた範囲全体を取り込む。指定に合うものが無いときは組版を止める（正本の見出しや表が変わったことに気づけるように）。

## Mermaid の図を差し替える `mermaid`

`md` の章（`include` で取り込んだ分を含む）に Mermaid のコードがあると、そのままではコードの文字で載る。その章に `mermaid` を書き、上から順に差し替える図を `docs/design/images/` の閲覧用の図面から並べる。

```
"mermaid": [{"src": "docs/design/images/x5y2dp_datapath.png", "caption": "図 2-1　X5Y2DP v0.1 の最小データパス"}]
```

章の中の Mermaid の数と `mermaid` の数が合わないと止まる（正本に Mermaid の図が増えたことに気づけるように）。

## 載せてよいもの

リポジトリにある Markdown・閲覧用の図面・生成物の回路図だけ。データシートの本文・図表、購入先・入手メモ、`.private/` と `collection/getstarting/` の内容は載せない。スクリプトもそれらのパスを拒む。
