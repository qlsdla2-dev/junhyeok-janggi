import {legal,apply,check,VALUE} from './engine.js';
function evalBoard(b,root){
 let score=0,kings={1:-1,'-1':-1},mobility={1:0,'-1':0};
 for(let i=0;i<90;i++){const p=b[i];if(!p)continue;const x=i%9,y=Math.floor(i/9);
  if(p.t==='K')kings[p.s]=i;
  const advance=p.s===1?9-y:y,center=4-Math.abs(4-x);
  let v=VALUE[p.t];
  if(p.t==='S')v+=advance*17+center*4;
  if(p.t==='H')v+=center*16;
  if(p.t==='E')v+=center*7;
  if(p.t==='R')v+=center*4+(advance>2?10:0);
  if(p.t==='C')v+=center*7;
  if(p.t==='K'){const palaceY=p.s===1?y:9-y;v+=Math.max(0,3-palaceY)*18}
  score+=p.s*root*v;
 }
 for(const side of [1,-1]){
  const m=legal(b,side);mobility[side]=m.length;
  score+=root*side*Math.min(36,m.length)*2.2;
  if(check(b,side))score+=root*side*-55;
  if(!m.length&&check(b,side))score+=root*side*-100000;
 }
 return score;
}
function ordered(b,s,limit){return legal(b,s).map(m=>({m,score:(VALUE[b[m[1]]?.t]||0)*10+(b[m[0]]?.t==='S'?5:0)}))
 .sort((a,c)=>c.score-a.score).slice(0,limit).map(v=>v.m)}
function search(b,turn,root,depth,alpha,beta,width,deadline){
 if(Date.now()>deadline)return evalBoard(b,root);
 const moves=ordered(b,turn,width);
 if(!moves.length)return check(b,turn)?(turn===root?-1000000:1000000):evalBoard(b,root);
 if(depth===0)return evalBoard(b,root);
 const maximizing=turn===root;let best=maximizing?-Infinity:Infinity;
 for(const m of moves){const next=apply(b,m),v=search(next,-turn,root,depth-1,alpha,beta,width,deadline);
  if(maximizing){best=Math.max(best,v);alpha=Math.max(alpha,best)}
  else{best=Math.min(best,v);beta=Math.min(beta,best)}
  if(beta<=alpha||Date.now()>deadline)break
 }return best;
}
self.onmessage=e=>{const {b,s,level}=e.data,lv=Math.max(1,Math.min(20,+level||1));try{
 const moves=legal(b,s);if(!moves.length){self.postMessage({move:null,done:true});return}
 if(lv<=2){self.postMessage({move:moves[Math.floor(Math.random()*Math.min(moves.length,lv===1?12:6))],done:true});return}
 const depth=lv<=5?0:lv<=9?1:lv<=14?2:lv<=18?3:4;
 const width=lv<=5?8:lv<=9?12:lv<=14?18:lv<=18?23:28;
 const jitter=lv<=5?140:lv<=9?42:lv<=14?10:lv<=18?2:0;
 const deadline=Date.now()+(lv>=19?1750:lv>=14?1450:850);
 let best=-Infinity,choice=moves[0],count=0;
 for(const m of ordered(b,s,Math.max(width,moves.length))){
  const v=search(apply(b,m),-s,s,depth,-Infinity,Infinity,Math.max(8,Math.floor(width*.72)),deadline)+(jitter?Math.random()*jitter:0);
  if(v>best){best=v;choice=m}
  count++;self.postMessage({move:choice,done:false});
  if(count>=width&&Date.now()>deadline)break;
 }
 self.postMessage({move:choice,done:true});
 }catch(err){self.postMessage({done:true,error:true})}
};