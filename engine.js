export const LABEL={K:'궁',G:'사',R:'차',H:'마',E:'상',C:'포',S:'졸'};
export const VALUE={K:0,G:300,R:1300,H:550,E:350,C:750,S:200};
const inside=(x,y)=>x>=0&&x<9&&y>=0&&y<10;
const palace=(x,y,s)=>x>=3&&x<=5&&(s===1?y>=7&&y<=9:y>=0&&y<=2);
const diagonals=[[[3,0],[4,1],[5,2]],[[5,0],[4,1],[3,2]],[[3,7],[4,8],[5,9]],[[5,7],[4,8],[3,9]]];
const orth=[[1,0],[-1,0],[0,1],[0,-1]];
export const FORMATIONS=[['E','H','E','H'],['E','H','H','E'],['H','E','H','E'],['H','E','E','H']];
const formationIndex=n=>Number.isInteger(+n)&&+n>=0&&+n<FORMATIONS.length?+n:1;
function diagSteps(x,y){const a=[];for(const line of diagonals){const i=line.findIndex(([u,v])=>u===x&&v===y);if(i<0)continue;for(const j of [i-1,i+1])if(line[j])a.push(line[j])}return a}
function rays(x,y){const a=orth.map(([dx,dy])=>{const r=[];for(let u=x+dx,v=y+dy;inside(u,v);u+=dx,v+=dy)r.push([u,v]);return r});
 for(const line of diagonals){const i=line.findIndex(([u,v])=>u===x&&v===y);if(i<0)continue;
 if(i>0)a.push(line.slice(0,i).reverse());if(i<2)a.push(line.slice(i+1));}return a}
export function initial(formation={}){
 const b=Array(90).fill(null);const put=(x,y,t,s)=>b[y*9+x]={t,s};
 for(const s of [-1,1]){const y=s===1?9:0,cy=s===1?8:1,py=s===1?7:2,sy=s===1?6:3,key=s===1?'cho':'han',arr=FORMATIONS[formationIndex(formation[key])];
 put(0,y,'R',s);put(1,y,arr[0],s);put(2,y,arr[1],s);put(3,y,'G',s);put(5,y,'G',s);put(6,y,arr[2],s);put(7,y,arr[3],s);put(8,y,'R',s);
 put(4,cy,'K',s);put(1,py,'C',s);put(7,py,'C',s);for(const x of [0,2,4,6,8])put(x,sy,'S',s)}
 return b;
}
function pseudo(b,i){
 const p=b[i];if(!p)return [];const x=i%9,y=Math.floor(i/9),{t,s}=p,out=[];
 const add=(u,v)=>{if(inside(u,v)&&(!b[v*9+u]||b[v*9+u].s!==s))out.push(v*9+u)};
 if(t==='R'||t==='C'){
  for(const ray of rays(x,y)){let screen=false;for(const [u,v] of ray){const q=b[v*9+u];
   if(t==='R'){add(u,v);if(q)break}
   else if(!screen){if(q){if(q.t==='C')break;screen=true}}
   else{if(!q)add(u,v);else{if(q.t!=='C'&&q.s!==s)add(u,v);break}}
  }}return out;
 }
 if(t==='H'||t==='E'){
  for(const [dx,dy] of orth){const u=x+dx,v=y+dy;if(!inside(u,v)||b[v*9+u])continue;
   for(const k of [-1,1]){const px=-dy*k,py=dx*k;
    if(t==='H')add(x+2*dx+px,y+2*dy+py);
    else{const u2=x+2*dx+px,v2=y+2*dy+py;if(inside(u2,v2)&&!b[v2*9+u2])add(x+3*dx+2*px,y+3*dy+2*py)}
   }}return out;
 }
 if(t==='K'||t==='G'){for(const [dx,dy] of orth)if(palace(x+dx,y+dy,s))add(x+dx,y+dy);
  for(const [u,v] of diagSteps(x,y))if(palace(u,v,s))add(u,v);return out}
 if(t==='S'){add(x,y-s);add(x-1,y);add(x+1,y);
  for(const [u,v] of diagSteps(x,y))if(palace(u,v,-s)&&v===y-s)add(u,v);
 }return out;
}
export function check(b,s){const k=b.findIndex(p=>p&&p.s===s&&p.t==='K');if(k<0)return true;
 return b.some((p,i)=>p&&p.s===-s&&pseudo(b,i).includes(k));}
export function facing(b){const a=b.findIndex(p=>p&&p.s===1&&p.t==='K'),c=b.findIndex(p=>p&&p.s===-1&&p.t==='K');
 if(a<0||c<0||a%9!==c%9)return false;for(let i=Math.min(a,c)+9;i<Math.max(a,c);i+=9)if(b[i])return false;return true}
export function apply(b,m){const n=b.slice();if(m!==null){n[m[1]]=n[m[0]];n[m[0]]=null}return n}
export function legal(b,s){const a=[];b.forEach((p,i)=>{if(!p||p.s!==s)return;
 for(const j of pseudo(b,i)){if(b[j]?.t==='K')continue;const m=[i,j];if(!check(apply(b,m),s))a.push(m)}});return a}
export function startState(formation={cho:1,han:1}){const f={cho:formationIndex(formation.cho),han:formationIndex(formation.han)};return {b:initial(f),s:1,passes:0,done:'',offer:false,formation:f}}
export function advance(state,m,known=null){
 const {b,s,passes,done,offer}=state;if(done)throw Error('종료된 대국');
 if(m===null){if(check(b,s))throw Error('장군 중 쉼 불가')}
 else if(!Array.isArray(m)||!(known||legal(b,s)).some(v=>v[0]===m[0]&&v[1]===m[1]))throw Error('불법 수');
 const n=apply(b,m),p=m===null?passes+1:0,next=-s,face=facing(n);let result='';
 if(m===null&&(offer||p>=2))result='무승부';
 if(m!==null&&offer&&face)result='빅장 무승부';
 if(!result&&check(n,next)&&!legal(n,next).length)result=(next===1?'한':'초')+' 승리 · 외통';
 return {b:n,s:next,passes:p,done:result,offer:face,formation:state.formation||{cho:1,han:1}};
}
export function replay(moves,formation={cho:1,han:1}){if(!Array.isArray(moves)||moves.length>500)throw Error('기보 형식');
 let state=startState(formation);for(const m of moves)state=advance(state,m);return state;
}