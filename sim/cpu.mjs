import {addDigit} from '../structure/model/decimal.mjs';

const validByte = byte => (byte & 7) < 5 && ((byte >> 4) & 7) < 5;

export class X5Y2DP {
  constructor(rom) {
    if (!Array.isArray(rom) || rom.length > 16) throw new RangeError('ROM length');
    this.rom = [...rom]; this.output=0; this.outCarry=0; this.reset();
  }
  // リセットは outValid だけを落とし、出力ラッチの桁と carry は消さない（Issue #1。hw/cards/out は CLR を OUT_VALID のビットにだけ入れる）。
  // 実機の電源投入直後の桁と carry は不定。このモデルは 0 から始める
  reset() {
    this.pc=0; this.a=0; this.c=0; this.outValid=0;
    this.halted=false; this.fault=false;
  }
  // reset=true は、その一歩にリセットが重なった場合。命令（OUT を含む）より優先する
  step(reset=false) {
    if(reset) return this.reset();
    if(this.halted) return;
    const word=this.rom[this.pc];
    if(!Number.isInteger(word) || word<0 || word>0xFFFF) return this.stopFault();
    const op=word>>12, imm=word&255;
    if((word&0x0F00)!==0 || ![1,2,3,15].includes(op) ||
        (op<=2 ? !validByte(imm) : imm!==0)) return this.stopFault();
    if(op===15){this.halted=true;return;}
    if(op===1){this.a=imm; this.c=0;}
    if(op===2){
      const lo=addDigit(this.a&15,imm&15);
      const hi=addDigit(this.a>>4,imm>>4,lo.carry);
      this.a=(hi.code<<4)|lo.code; this.c=hi.carry;
    }
    if(op===3){this.output=this.a;this.outCarry=this.c;this.outValid=1;}
    this.pc=(this.pc+1)&15;
  }
  stopFault(){this.fault=true;this.halted=true;}
}
