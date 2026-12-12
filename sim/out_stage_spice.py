"""out の代表経路の負荷試験。上流 R18 と同じ NXP HCMOS v1.2 の hc.zip を指定する。"""
import sys
from pathlib import Path
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "structure" / "sim"))
from ngspice import log, run
from transistor import FILES, check, sample


def main(archive):
    with ZipFile(archive) as z:
        names = {Path(n).name.lower(): n for n in z.namelist()}
        library = "\n".join(z.read(names[f]).decode("ascii").strip() for f in FILES)

    # 独立した 3 経路に同じ刺激を与える。HC32 と HC02 は 1 入力経路のモデル。
    # LED は VF 1.8 V と直列ダイオードで近似し、1 kΩ の両端から電流を読む。
    deck = """OUT representative loads
VCC vcc 0 5
.temp 25
.options method=gear reltol=0.005 vntol=10u abstol=100p gmin=100p
VA a 0 PWL(0 0 50n 0 56n 5 200n 5 206n 0)
X1 a inh vcc 0 HC32pck
C1 inh 0 50p
X2 a dec vcc 0 HC32pck
C2 dec 0 40p
X3 a carry vcc 0 HC02pck
C3 carry 0 40p
VF clamp 0 1.8
R2 dec sd 1k
D2 sd clamp LED_CLAMP
R1 carry sc 1k
D1 sc clamp LED_CLAMP
.model LED_CLAMP D (IS=1e-9 N=0.1)
.tran 0.2n 350n
"""
    wave = run(deck + library, ["v(inh)", "v(dec)", "v(carry)", "v(sd)", "v(sc)"])
    for line in log():
        if "aborted" in line or line.startswith("stderr Error"):
            raise RuntimeError(line)
    for t, high in [(30e-9, False), (150e-9, True), (320e-9, False)]:
        check(wave, "inh", t, high)
        for node, sense, on in [("dec", "sd", high), ("carry", "sc", not high)]:
            v = check(wave, node, t, on)
            ma = v - sample(wave, sense, t)
            if not (0 < ma <= 4 if on else abs(ma) < 0.02):
                raise ValueError(f"{node} at {t:g} s: {ma:.3f} mA")
            if on:
                print(f"{node} at {t*1e9:.0f} ns: {v:.3f} V, {ma:.3f} mA")
    print("PASS: 9 logic levels and 6 LED branch currents")


if __name__ == "__main__":
    main(sys.argv[1])
