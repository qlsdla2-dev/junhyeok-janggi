const names=['유치원',...Array.from({length:6},(_,i)=>'초등 '+(i+1)+'학년'),...Array.from({length:3},(_,i)=>'중학생 '+(i+1)+'학년'),...Array.from({length:3},(_,i)=>'고등학생 '+(i+1)+'학년'),...Array.from({length:4},(_,i)=>'대학생 '+(i+1)+'학년'),'박사','교수','프로 선수'];
export function getGrowthLevel(key,fallback=9){try{const n=+localStorage.getItem(key);return Number.isInteger(n)&&n>=1&&n<=20?n:fallback}catch{return fallback}}
export function setGrowthLevel(key,n,fallback=9){n=Math.max(1,Math.min(20,Math.round(+n||fallback)));try{localStorage.setItem(key,String(n))}catch{}return n}
export function growthLabel(n){return names[Math.max(0,Math.min(19,n-1))]}
export function recordGrowth(key,aiWon,fallback=9){const old=getGrowthLevel(key,fallback),next=setGrowthLevel(key,old+(aiWon?-1:1),fallback);return {old,next}}
