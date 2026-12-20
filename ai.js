import {legal,apply,check,VALUE} from './engine.js';
function evalBoard(b,s){let n=0;for(let i=0;i<90;i++){const p=b[i];if(!p)continue;const x=i%9,y=Math.floor(i/9),advance=p.s===1?9-y:y;
 n+=p.s*s*(VALUE[p.t]+(p.t==='S'?advance*14:0)+(p.t==='H'||p.t==='R'||p.t==='C'?(4-Math.abs(4-x))*7:0))}return n}
function order(b,s){return legal(b,s).sort((a,c)=>(VALUE[b[c[1]]?.t]||0)-(VALUE[b[a[1]]?.t]||0))}
self.onmessage=e=>{const {b,s,level}=e.data;try{
 const moves=order(b,s);if(!moves.length){self.postMessage({move:null,done:true});return}
 if(level<=3){self.postMessage({move:moves[Math.floor(Math.random()*moves.length)],done:true});return}
 const depth=level<8?0:level<15?1:2,limit=level<8?12:Math.min(12,4+Math.floor(level/2)),end=Date.now()+1400;
 function search(pos,turn,d,alpha,beta){if(d===0||Date.now()>end)return evalBoard(pos,s);
  const list=order(pos,turn).slice(0,6);if(!list.length)return check(pos,turn)?-turn*s*50000:evalBoard(pos,s);
  let best=turn===s?-Infinity:Infinity;
  for(const m of list){const v=search(apply(pos,m),-turn,d-1,alpha,beta);
   if(turn===s){best=Math.max(best,v);alpha=Math.max(alpha,best)}else{best=Math.min(best,v);beta=Math.min(beta,best)}if(beta<=alpha)break}return best}
 let best=-Infinity,choice=moves[0];
 for(const m of moves.slice(0,limit)){let score=search(apply(b,m),-s,depth,-Infinity,Infinity)+Math.random()*(21-level)*5;
  if(score>best){best=score;choice=m}self.postMessage({move:choice,done:false});if(Date.now()>end)break}
 self.postMessage({move:choice,done:true});
 }catch(e){self.postMessage({done:true,error:true})}};