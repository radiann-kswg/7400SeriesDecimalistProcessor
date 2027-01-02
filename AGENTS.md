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

## X5Y2DP の着手・再開

1. 共有環境で `../_agent-messages/README.md` があれば、先に使い方と open の伝言を読む。以下は単独の作業コピーでも使える。コマンドはこのリポジトリのルートで実行する。
2. `git status -sb`、`git branch --show-current`、`git log -1 --oneline` で対象版と既存の差分を確認する。他の担当が使用中のブランチでは切替・生成・コミットを避ける。レビューだけなら正本・生成物・PDF を書き換えない。
3. [CPU 仕様草案](docs/ARCHITECTURE.md) と [回路設計前の確認順・残り](hw/README.md) を読み、対象の実装・試験・直近の記録と照合する。今回の対象、変える動作、維持する動作、試験入力と期待値を示す。提案と承認済みの仕様を区別する。
4. 上流を使う前に `git ls-tree HEAD structure collection` の記録と、初期化済みの各 `git -C <名前> rev-parse HEAD` を照合する。未取得なら権限のあるものだけ `git submodule update --init <名前>` で取得する。版が違えば作業中の差分を保護し、検査した版を明記する。

### 作業先と正本

| 依頼 | 最初に照合するもの | 変更する範囲 |
|---|---|---|
| 命令・制御 | CPU 仕様、[命令モデル](sim/cpu.mjs)、[試験](sim/verify.mjs) | PC、ROM、A・C、RUN・停止・FAULT、命令復号。段 0 が済むまで v0.1 の LDI・ADD・OUT・HLT を維持する |
| 出力の保持・表示 | [out の結線](hw/cards/out/card.json)、[表示モデル](sim/display.mjs)、[表示段の照合](sim/verify_out_stage.mjs) | CPU 側は二桁・carry・OUT_VALID の保持と carry・DEC の灯、上流の show 二桁との接続を担当する |
| 二五進の符号・演算・桁回路 | `structure/docs/ARCHITECTURE.md`、`structure/docs/ELECTRICAL.md`、`structure/hw/README.md` | BiQuinaryDecimalistStructure の独立した作業コピーで digit・cell・common・check・show を扱う。ここに残る `hw/cards/digit` は移管前の写し |
| 部品の資料・端子 | 7400SeriesCollection の `collection/AGENTS.md`「対話型ファクトチェック手順」 | Collection の修正は独立した作業コピーで行う。ここでは Collection にない型番の照合結果を `hw/pinspec/` に置く |

両機の連携時も X5Y2DP 本体を優先する。7400sCCP8 側が拡張ポートで受ける。こちらでは `structure/docs/ELECTRICAL.md` 1 章に沿い、コンパクト符号・2+5 線・8421 BCD の変換位置、方向、極性、電気レベル、負荷と駆動期間を示す。共有するのは部品資料だけ。回路・命令・クロック・基板・カード・生成器を独立させ、相手機への依存や相手機に合わせた仕様変更を加えない。

## 工程ごとのスキル

着手する工程の `SKILL.md` を開く。一覧になければローカルのプラグイン内も探す。使った手順と結果、代替検査、未実施の理由を記録する。CLI の実行とスキルの適用を区別する。

| 工程 | スキル | 適用する観点 |
|---|---|---|
| 着手・精査 | ponytail・ponytail-review | 既存のモデル・カード・生成器を先に調べる。保護回路と検査範囲を保ち、重複と余分な部品を減らす |
| 指示・要件 | mattpocock-skills の writing-for-agents・grilling | 作業条件・正本・完了条件を結ぶ。未決の仕様は選択肢と推奨理由を添え、一問ずつ確認する |
| 命令・論理 | mattpocock-skills の tdd、Wolfram 系（使えない間は代替 MCP） | 仕様から期待値を先に定め、誤りを検出する例と正常例を同じ入力範囲で試す |
| 一次資料・回路 | kicad-happy の datasheets・kicad・spice | 実型番の一次資料、ピン結線、負荷と整定を照合する。KiCad MCP や解析器が使えなければ生成器と kicad-cli で接続を確認する |
| 保存済みの基板の検査 | `$kicad-engineering` | **一時コピーで ERC・DRC を確認し、元ファイルは変更しない。** 報告先は実行ごとにプロジェクト外に新設する。回路図だけなら ERC を行い、DRC は未実施と記録する。 |
| レビュー | mattpocock-skills の code-review | 規約と仕様を別々に照合し、再現入力と影響を添える。警告除外・期待値の変更・試験範囲の縮小も確認する |
| 図・PDF | emil-design-eng・pdf | 組版後の頁で表の分断、信号名の改行、線や文字の判別、消灯と有効な 00 の識別を確かめる |
| 基板・製造 | kicad-happy の jlcpcb・bom・emc | 対象基板の要件から手はんだと実装委託の範囲を決め、外形・穴径・ランド・DRC・製造データを照合する。別基板の実装条件を流用しない |

## 設計から照合まで

1. **上流の段 0**　採用する回路ごとに資料・しきい値・負荷・時間条件を確認する。低圧の一桁で 4→5、9→0、無効符号の消灯を観測し、二桁加算・命令 ROM・共通クロック・RUN/STEP に進む。IN-12 はその後に 8421 BCD 変換を経由して検討する。高圧部を論理基板から分離し、草案を根拠に換装・通電や既存回路の変更を行わない。
2. **一次資料**　メーカー・実型番・外形ごとに端子図、機能表、定格と動作条件の該当頁を目視し、資料番号・改訂・頁・条件・照合日を残す。信頼度 85% 未満の箇所は保留し、所有者の目視を依頼する。別メーカーの値で保証しない。資料のダウンロード・削除は依頼時のみ。未入手部品の資料は入手まで待つ。
3. **カード**　`hw/cards/<card>/card.json` に全ピンの接続先か未接続理由、電源・未使用入力の処置、信号の用途と極性を書く。回路図や配線表は生成する。新しい IC の動作を [カードモデル](sim/card.mjs) に追加し、`node sim/verify.mjs` で命令・結線・表示を確かめる。
4. **再生成**　配線を変更したら `python scripts/gen_card.py out --svg --erc`（対象カード名に置換）を KiCad 10 の `kicad-cli` で実行する。警告、ERC 違反、コネクタを含む部品・端子・ネットの不一致、意図しない差分を各 0 件にする。`erc.json` とプロジェクトの除外設定も確認し、解析器の調達上の指摘と分ける。
5. **電気・目視確認**　ネットごとに駆動電流と負荷合計、出力電圧と入力しきい値、容量、伝搬遅延、セットアップ・ホールド、クロック到着差の余裕を式と出典で示す。未確定値は明記し、回路図と実物のピン方向、表示位置、実負荷での波形は目視・実測の確認項目に残す。ERC と論理試験の合格だけで基板化を決めない。

## 命令・制御・論理回路を設計、変更、レビューするとき

### 仕様と回路式を独立に比較する

1. Wolfram 系スキルと評価環境の有無を別々に確認する。専用スキルがなくても、接続済みの Wolfram Language 評価器かローカルのカーネルで実行する。Wolfram が使えない間は Jupyter MCP を主に使い、共有環境では親の `CPU_DESIGN.md` 1.4 節に従う。外部に渡すのは公開できる検査式と入力に限る。
2. 仕様から期待値を、制御表・結線から回路式を独立に書く。負論理、更新前後、書き込み禁止、同時駆動、停止・再開・リセットのうち該当する条件を列挙する。再実行できる `.wl`（代替時は検査コード）を残し、正本の変更時には転記した式も確認する。
3. **出力ラッチの例**　[sim/verify_out.wl](sim/verify_out.wl) の全文を一度に渡すか、ルートで `Get["sim/verify_out.wl"]` を評価する。旧状態 4 組 × A の全 256 値 × C の 2 値 × OUTLD_n・WINH・CLR の 8 組で、立ち上がり後の二桁・carry・OUT_VALID を比較する。`pass=True`、`cases=16384`、`mismatches=0` が合格。
4. **異常を検出できるか**　一時コピーで `g2N = Max[winh, clr]` を `g2N = winh` に変える。リセット中に取り込みを許す誤りで 2,044 組が不一致になる。最初の反例は旧状態と A が 0、C=1、OUTLD_n=WINH=0、CLR=1。保持すべき carry が 1 に変わる。正本と期待値は維持する。
5. 同じ入力を下の結線モデルでも確認する。評価器・対象版・入力範囲・一致件数・最初の反例（入力、信号、実際値、期待値）を残す。代替時も手順 3・4 の正常例と反例を同じ条件で再現し、「Wolfram 未実行」と理由、代替結果を記す。MCP も使えないときは Node.js 試験を進め、未確認範囲を残す。

### Wolfram Engine と代わりの MCP

所有者の PC（Halvan）では、ローカルの Wolfram Engine 15.0（公式の [AgentTools](https://github.com/WolframResearch/AgentTools) 経由）を先に使う。無料版の同時起動は 4 つまで。次の 4 つの MCP は導入済みで、検算と、Engine が満員のときやつながらないときの代わりに使う。どちらも使えない環境（クラウドなど）では、使えないと報告し、下の結線モデルで代える。`.wl` はこれらの MCP では評価できない。代わりに使うときは、同じ仕様・入力範囲で検査を書き直し、Wolfram は未実行、代わりに使った道具と範囲を記録する。

1. [Jupyter MCP](https://github.com/datalayer/jupyter-mcp-server): 4 つのうち主に使う。SymPy・SciPy・Z3 による式の検算、真理値表の総当たり、等価性の証明。
2. [Digital MCP](https://github.com/yakupkahraman/digital-mcp): 論理回路のシミュレーション（Digital 0.31 と同じ版、Windows 対応）。
3. [SageMath MCP](https://github.com/XBP-Europe/sagemath-mcp): 数論と代数。実行制限と検算の機能がある。Docker Desktop の起動が必要。
4. [ngspice MCP](https://github.com/pavlol/mcp-ngspice): アナログ回路。`.meas` の値は返らないので、波形から読む。

### Node.js で結線と動作を照合する

- **CPU 全体**　`node sim/verify.mjs` を実行し、全項目成功を確認する。十進加算 10,000 組、PC の折り返し、HLT の PC 保持、不正な命令での FAULT と A・C・PC・出力の更新禁止、out の結線 16,384 組を含む。例として `10CC 2001 3000 F000` は 99＋01 で有効な 00 と carry=1 を出力する。リセット後は PC・A・C が 0、出力の二桁と carry は保持し、OUT_VALID が 0 で消灯する。
- **表示段**　全体試験に含む `node sim/verify_out_stage.mjs` は単独でも実行できる。out と show 2 枚をつないだ 1,024 状態、7 サイクルとクロック停止中のリセットを確認する。空、有効な 00、無効符号による表示異常を区別する。表示の異常は CPU の FAULT に接続しない。現構成は `check` を省いており、モデルで試す線の破損すべてを検出できるとは限らない。
- **上流変更・参照更新**　`node structure/model/verify.mjs` と CPU 全体試験を両方通す。非公開の `collection/` を取得できず旧 digit 用の 74x08 が不足する場合は、`structure/` があれば表示段だけを実行できる。全体試験は未完了と記す。

**判定の範囲**　上の独立検査は整定後の式、結線モデルは `card.json` を読む。どちらも out の入力を直接与える。命令復号の実装時には、命令語から OUTLD_n（op=3 で L）と WINH を経て出力が確定するまでの試験を追加する。リセット競合時の保持には [負荷と整定](hw/README.md) の条件があり、現設計では WINH・CLR を CK 立ち上がりの 50 ns 以上前に安定させる。論理の一致、遅延計算、SPICE、実測、所有者の目視確認を分けて報告する。

## 記録と変更内容ごとのコミット

- 多数ファイルの生成・構成変更など大きな変更は計画を示し「このような計画で進めようと思います。」と提案して合意を取る。生成物込みで 500 行を超えそうなら「この指示では変更量が 500 行を超える可能性がありますが、実行しますか?」と事前確認する。
- 判断の根拠、対象版、正本と生成物、実行コマンド・結果、省略理由と残る確認事項を該当する設計書か作業ログに残す。閲覧用の図の更新は Claude が担当する。図名・対応する正本・変更箇所を記し、共有環境では伝言板で引き継ぐ。図待ちの冊は更新後に組む。
- `structure/`・`collection/` の中で編集・コミットしない。上流で検証し、依頼された push が反映された後に、上流の main の履歴に残るコミットを参照する。利用側で記録する SHA と取得版を照合し、CPU の試験を再実行する。
- commit・push・PR はそれぞれ依頼時のみ。作業コピーと変更目的ごとにコミットを分け、一つの変更に必要な正本・生成物・試験・説明を一緒に検証する。自分の差分だけをステージし、`git diff --cached` と `git diff --cached --check` を確認する。最後に `git log --oneline` と `git status -sb` でハッシュ・内容・残る差分を報告する。
- 伝言、私物情報、`getstarting/`・`.private/` の内容、データシートの本文・図表をコミットや外部評価に含めない。発注・支払い・業者へのログインは所有者が行う。

## 設計資料（PDF 変換付きのマークダウン）

設計の文書は Markdown を正本にし、PDF は `scripts/build_handout.py` でそこから組む。PDF のための写しを作らない。書式は `docs/handouts/README.md`。

- 収める範囲: この 2 種類の冊に載せるのは CPU とカードの設計だけ。2×5 符号・演算・桁スライス・信号規約といった Bi-Quinary 論理の基底の説明と図は、上流 BiQuinaryDecimalistStructure の「Bi-Quinary 設計資料」と `docs/design/images/` に集める。ここには写しを置かず、上流の章や図を指す。基底の説明や図を足す・直すときは上流で行う。
- 冊の分け方: CPU の設計で 1 冊（`docs/handouts/X5Y2DP_design.json`）、カードごとに 1 冊（`docs/handouts/<カード名>.json`）。カードを足したら構成ファイルも作り、`docs/handouts/README.md` の一覧に足す。
- 組み方: `python scripts/build_handout.py <名前> --out .private/docs-PDF --archive`。`.private/docs-PDF/<名前>.pdf` を上書きし、前の版を `.private/docs-PDF/.archive/` へ移す。pandoc と Chrome（または Edge）が要る。PDF はコミットしない。
- 組む時機: その冊に載る文書（`README.md`・`docs/ARCHITECTURE.md`・`hw/README.md`・カードの `card.json`）を変えた作業、閲覧用の図面を書き出し直した作業の最後。ユーザーが求めたときも組む。組めない環境では、組まなかったことを報告に書く。
- 閲覧用の図面: 構造や流れを読み取るための図は Claude Design のキャンバス「X5Y2DP 設計図」の頁「X5Y2DP」で作図し、`docs/design/images/` に PNG で書き出して、一覧・対応する正本・書き出し日を同じフォルダの `README.md` に書く。Mermaid は正本の Markdown に残してよいが、PDF では構成ファイルの `mermaid` で閲覧用の図面に差し替える。回路図は `scripts/gen_card.py` の生成物をそのまま載せる。図面が正本と食い違ったら正本を正とし、図面を直してから組む。
- 見た目: 資料と図面を作る・直すときは、使えるデザイン系のスキルを使い、主題（五行の五色、陰陽は輪と塗り）に合わせた見た目にする。色・書体・箱の約束は `docs/design/images/README.md`、PDF の組版は `scripts/build_handout.py` の `CSS`。仕上がりは頁を画像にして目で確かめる。
- `scripts/build_handout.py` は 7400SeriesProcessor の同名スクリプトを写して独立させたもの。上流 BiQuinaryDecimalistStructure の同名スクリプトと同じ内容に保つ（片方を直したらもう片方へ写す）。
