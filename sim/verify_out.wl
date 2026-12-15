(* X5Y2DP の OUT。sim/verify.mjs と同じラッチ初期値と入力を使う。
   各行の入力は {旧状態, A, C, OUTLD_n, WINH, CLR}。0/1 は端子の L/H。
   CK 立ち上がり前後の状態を比較し、遅延と命令復号は含めない。 *)
Module[{prior, inputs, spec, pins, check, bad, example},
  (* {出力の二桁, carry, OUT_VALID}。最後の二組は無効な符号も含む。 *)
  prior = {{0, 0, 0}, {16^^8B, 0, 1}, {16^^5F, 1, 1}, {16^^E7, 1, 0}};
  inputs = Tuples[{prior, Range[0, 255], {0, 1}, {0, 1}, {0, 1}, {0, 1}}];

  (* docs/ARCHITECTURE.md と hw/README.md。リセット優先、禁止時は保持。 *)
  spec[old_, a_, c_, ldN_, winh_, clr_] := Which[
    clr == 1, ReplacePart[old, 3 -> 0],
    winh == 1 || ldN == 1, old,
    True, {a, c, 1}];

  (* hw/cards/out/card.json の結線を転記。U1〜U3 の CLR は GND、U5 のみ非同期クリア。 *)
  pins[old_, a_, c_, ldN_, winh_, clr_] := Module[{g2N, load},
    g2N = Max[winh, clr];
    load = (1 - ldN) (1 - g2N);
    (load {a, c, 1} + (1 - load) old) {1, 1, 1 - clr}
  ];
  check[row_] := With[{got = pins @@ row, want = spec @@ row},
    If[got === want, Nothing, <|"input" -> row, "actual" -> got, "expected" -> want|>]];
  bad = check /@ inputs;
  example = {{16^^8B, 0, 1}, 0, 1, 0, 0, 1};
  <|"pass" -> (Length[inputs] == 16384 && bad === {} && (pins @@ example) === {16^^8B, 0, 0}),
    "cases" -> Length[inputs], "mismatches" -> Length[bad], "first" -> Take[bad, UpTo[1]]|>
]
