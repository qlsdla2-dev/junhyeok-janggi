import {LABEL} from './engine.js';
export function token(p){const c=p.s===1?'cho':'han',label=p.t==='K'?(p.s===1?'楚':'漢'):p.t==='S'?(p.s===1?'卒':'兵'):({G:'士',R:'車',H:'馬',E:'象',C:'包'}[p.t]);
 return '<span class="token '+c+' '+(p.t==='K'?'king':'')+'" aria-hidden="true"><span class="token-ring"><span class="token-glyph">'+label+'</span></span></span>'}
export function name(p){return p?(p.s===1?'초':'한')+' '+(p.t==='S'?(p.s===1?'졸':'병'):LABEL[p.t]):'빈 점'}