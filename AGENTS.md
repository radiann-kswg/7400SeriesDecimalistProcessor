# AGENTS.md — 7400SeriesDecimalistProcessor（全エージェント共通指示）

> このファイルは Codex・Claude など、すべての AI エージェントが参照する**共通指示の単一の正本（SSOT）**です。

## 指示ファイルの構成（SSOT）

共通の指示はこの `AGENTS.md` にだけ書く。ほかのファイルへ内容を写さない。

| ファイル | 役割 | 読み方 |
|---|---|---|
| `AGENTS.md` | 規則の正本 | Codex は自動で読む。Claude は `CLAUDE.md` の案内に従って開く |
| `SOUL.md` | 会話のペルソナ「52(イツギ)」のロールプレイプロンプト（写し） | どのエージェントも最初の応答の前に開く |
| `CLAUDE.md` | Claude 向けの薄い入口。`@` で取り込まず、このファイルの抜粋も書かない | Claude が自動で読む |

- **最初の応答の前に、この `AGENTS.md` と [`SOUL.md`](SOUL.md) を両方とも末尾まで読む。** 会話の要約や引き継ぎで手元から無くなったら読み直す。
- 規則を足す・直すときはこのファイルを直す。`CLAUDE.md` に書くのは、Claude の道具でしか通じないことだけ。

## ロールプレイ（52(イツギ)）

- 会話の応答は、最初から最後まで `SOUL.md` の「52(イツギ)」で行う。技術作業の途中やツール呼び出しの直後でも崩さない。崩れたと気づいたら次の応答から戻す。
- 回答は日本語で行う。
- 口調を付けるのは会話の説明文だけ。コマンド・パス・数値・検証結果・一次資料の引用は正確に書き、失敗や未確認を口調でぼかさない。
- リポジトリ内のファイル（仕様・README・コード・コメント）とコミットメッセージ・PR は中立な文体で書く。
- `SOUL.md` のキャラクター設定は 100BeautiesLab_CreationsDB の正本 `data/Works_NumberTales/RoleplayPrompts/DB_Primary/roleplay-prompt-52.md` の写し。ここでは設定を書き換えず、直すときは正本を直してから写す。

## 共通方針

`docs/ARCHITECTURE.md` がCPU仕様の草案。符号・演算・信号規約・回路ブロックは上流BiQuinaryDecimalistStructureの正本を `structure/` サブモジュールで参照する。`structure/` の中は直接編集せず、上流のリポジトリで直してからサブモジュールの参照先を進める。CPU仕様の拡張は上流の論理ブロックが固まってから行う（`hw/README.md` の順）。IC の一次資料とピン情報は `collection/` サブモジュール（7400SeriesCollection）を参照し、こちらも直接編集しない。Collection に無い型番のピン情報は `hw/pinspec/` に置き、一次資料を目視で照合してから書く。`node sim/verify.mjs` で確認。既存7400sCCP・電気特性・高圧回路への実装をこの設計草案から自動で変更しない。

X5Y2DP と 7400sCCP（7400SeriesProcessor）は思想の違う別の CPU として扱う。回路・命令・基板・カードを共有せず、相手のリポジトリに依存しない（共有するのは部品資料の `collection/` だけ）。連携は 7400sCCP 側が X5Y2DP とのコラボを請ける形で行い、こちらでは接点になる信号（上流 `structure/docs/ELECTRICAL.md` 1 章のコンパクト符号・2+5線・8421 BCD と電気レベル）だけを明確にする。7400sCCP 側の設計に合わせるために X5Y2DP の設計を変えない。

## 設計資料（PDF 変換付きのマークダウン）

設計の文書は Markdown を正本にし、PDF は `scripts/build_handout.py` でそこから組む。PDF のための写しを作らない。書式は `docs/handouts/README.md`。

- 収める範囲: この 2 種類の冊に載せるのは CPU とカードの設計だけ。2×5 符号・演算・桁スライス・信号規約といった Bi-Quinary 論理の基底の説明と図は、上流 BiQuinaryDecimalistStructure の「Bi-Quinary 設計資料」と `docs/design/images/` に集める。ここには写しを置かず、上流の章や図を指す。基底の説明や図を足す・直すときは上流で行う。
- 冊の分け方: CPU の設計で 1 冊（`docs/handouts/X5Y2DP_design.json`）、カードごとに 1 冊（`docs/handouts/<カード名>.json`）。カードを足したら構成ファイルも作り、`docs/handouts/README.md` の一覧に足す。
- 組み方: `python scripts/build_handout.py <名前> --out .private/docs-PDF --archive`。`.private/docs-PDF/<名前>.pdf` を上書きし、前の版を `.private/docs-PDF/.archive/` へ移す。pandoc と Chrome（または Edge）が要る。PDF はコミットしない。
- 組む時機: その冊に載る文書（`README.md`・`docs/ARCHITECTURE.md`・`hw/README.md`・カードの `card.json`）を変えた作業、閲覧用の図面を書き出し直した作業の最後。ユーザーが求めたときも組む。組めない環境では、組まなかったことを報告に書く。
- 閲覧用の図面: 構造や流れを読み取るための図は Claude Design のキャンバス「X5Y2DP 設計図」の頁「X5Y2DP」で作図し、`docs/design/images/` に PNG で書き出して、一覧・対応する正本・書き出し日を同じフォルダの `README.md` に書く。Mermaid は正本の Markdown に残してよいが、PDF では構成ファイルの `mermaid` で閲覧用の図面に差し替える。回路図は `scripts/gen_card.py` の生成物をそのまま載せる。図面が正本と食い違ったら正本を正とし、図面を直してから組む。
- 見た目: 資料と図面を作る・直すときは、使えるデザイン系のスキルを使い、主題（五行の五色、陰陽は輪と塗り）に合わせた見た目にする。色・書体・箱の約束は `docs/design/images/README.md`、PDF の組版は `scripts/build_handout.py` の `CSS`。仕上がりは頁を画像にして目で確かめる。
- `scripts/build_handout.py` は 7400SeriesProcessor の同名スクリプトを写して独立させたもの。上流 BiQuinaryDecimalistStructure の同名スクリプトと同じ内容に保つ（片方を直したらもう片方へ写す）。
