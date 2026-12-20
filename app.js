import {startState,advance,replay,legal,check} from './engine.js?v=game-ui-10-20261220';
import {token,name} from './pieces.js?v=game-polish-4-20261220';
import {playMoveSound} from './sound.js?v=game-polish-4-20261220';
import {lessons} from './lessons.js';
import {getGrowthLevel,setGrowthLevel,growthLabel,recordGrowth} from './growth.js';
const $=id=>document.getElementById(id);
const formationSets=[{name:'상마상마',pieces:['E','H','E','H']},{name:'상마마상',pieces:['E','H','H','E']},{name:'마상마상',pieces:['H','E','H','E']},{name:'마상상마',pieces:['H','E','E','H']}];let formations={cho:1,han:1};
const names=['유치원',...Array.from({length:6},(_,i)=>'초등 '+(i+1)+'학년'),...Array.from({length:3},(_,i)=>'중학생 '+(i+1)+'학년'),...Array.from({length:3},(_,i)=>'고등학생 '+(i+1)+'학년'),...Array.from({length:4},(_,i)=>'대학생 '+(i+1)+'학년'),'박사','교수','프로 선수'];
const hints=['자유롭게 말을 골라요.','잡을 수 있는 말을 살펴요.','말의 가치를 살펴요.','중앙의 좋은 자리를 살펴요.','공격과 수비를 비교해요.','궁 주변을 살펴요.','한 수 뒤의 위치를 봐요.','상대의 응수를 살펴요.','두 수 앞을 비교해요.','후보 수를 더 살펴요.','포의 발판을 살펴요.','차의 길을 비교해요.','상대의 공격을 읽어요.','말의 안전을 비교해요.','세 수 앞을 살펴요.','후보를 골라 응수를 읽어요.','더 많은 후보를 비교해요.','말의 협력을 살펴요.','유력한 후보를 깊게 봐요.','현재 가장 깊게 읽는 단계예요.'];
const growthKey='junhyeok-janggi-player-level',fixedKey='junhyeok-janggi-fixed-level',modeKey='junhyeok-janggi-ai-mode';let aiMode=localStorage.getItem(modeKey)==='fixed'?'fixed':'adaptive';
let soundPosition=null,resultAnnounced=false;let view='home',mode='ai',level=getGrowthLevel(aiMode==='adaptive'?growthKey:fixedKey,aiMode==='adaptive'?1:9),side=1,active={mode:'ai',level:getGrowthLevel(growthKey,1),side:1,aiMode},state=startState(formations),moves=[],started=false,sel=null,targets=[],worker=null,timeout=null,thinking=false,last=null,elapsed=0,clock=null,li=0,attempt=false,finished=false,growthRecorded=false;
function renderFormations(){for(const [key,id,sideValue] of [['han','hanFormations',-1],['cho','choFormations',1]]){const box=$(id);box.textContent='';formationSets.forEach((f,i)=>{const b=document.createElement('button');b.type='button';b.className='formation-card'+(formations[key]===i?' selected':'');b.setAttribute('aria-pressed',String(formations[key]===i));b.setAttribute('aria-label',key==='han'?'한 진영 ':'초 진영 '+f.name);const row=document.createElement('span');row.className='formation-preview';for(const t of f.pieces){const holder=document.createElement('span');holder.innerHTML=token({t,s:sideValue});row.append(holder.firstElementChild)}const label=document.createElement('span');label.className='formation-name';label.textContent=f.name;b.append(row,label);b.onclick=()=>{formations[key]=i;renderFormations()};box.append(b)})}}
renderFormations();
function show(v){if(view==='game'&&clock!==null){elapsed+=Date.now()-clock;clock=null}view=v;
 for(const id of ['home','setup','game','learn'])$(id).hidden=id!==v;
 $('nav').hidden=v==='home';document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.closest('nav')&&b.dataset.view===v));
 document.querySelectorAll('[data-resume]').forEach(b=>b.hidden=!started);
 if(v==='game'){if(started&&!state.done)clock=Date.now();render();maybeAI()}
 window.scrollTo(0,0);
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));
document.querySelectorAll('[data-resume]').forEach(b=>b.onclick=()=>show('game'));
function choices(){document.querySelectorAll('[data-opp]').forEach(b=>b.classList.toggle('selected',b.dataset.opp===mode));$('aiPanel').hidden=mode!=='ai';$('sidePanel').hidden=mode!=='ai';
 document.querySelectorAll('[data-side]').forEach(b=>b.classList.toggle('selected',+b.dataset.side===side));document.querySelectorAll('[data-ai-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.aiMode===aiMode);b.setAttribute('aria-pressed',String(b.dataset.aiMode===aiMode))});$('levelSetting').hidden=aiMode==='adaptive';$('hint').textContent=aiMode==='adaptive'?'AI 모드 · '+level+'단계 '+growthLabel(level)+' · 이기면 +1, 지면 −1':'수준 선택 · '+level+'단계 '+growthLabel(level)+'로 고정'}
document.querySelectorAll('[data-opp]').forEach(b=>b.onclick=()=>{mode=b.dataset.opp;choices()});document.querySelectorAll('[data-ai-mode]').forEach(b=>b.onclick=()=>{aiMode=b.dataset.aiMode;try{localStorage.setItem(modeKey,aiMode)}catch(e){};level=getGrowthLevel(aiMode==='adaptive'?growthKey:fixedKey,aiMode==='adaptive'?1:9);$('level').value=level;choices()});
document.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{side=+b.dataset.side;choices()});
names.forEach((n,i)=>{const o=document.createElement('option');o.value=i+1;o.textContent=(i+1)+'단계 · '+n;$('level').append(o);
 const p=document.createElement('p');p.textContent=(i+1)+'단계 · '+n+' — '+hints[i];$('descriptions').append(p)});
$('level').onchange=()=>{level=setGrowthLevel(fixedKey,+$('level').value,9);choices()};$('help').onclick=()=>$('helpDialog').showModal();$('level').value=level;choices();
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
function stop(){if(worker){worker.terminate();worker=null}clearTimeout(timeout);thinking=false}
function human(){return active.mode==='human'||state.s===active.side}
function duration(){return elapsed+(clock===null?0:Date.now()-clock)}
setInterval(()=>{const s=Math.floor(duration()/1000);$('time').textContent='대국 시간 '+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},250);
function lines(){let d='';for(let x=0;x<9;x++)d+='M'+(50+x*100)+' 50V950 ';
 for(let y=0;y<10;y++)d+='M50 '+(50+y*100)+'H850 ';
 d+='M350 50L550 250M550 50L350 250M350 750L550 950M550 750L350 950';
 return '<svg class="gridlines" viewBox="0 0 900 1000" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'" fill="none" stroke="#80552e" stroke-width="5"/></svg>'}
const grid=lines();
function draw(allowed){const el=$('board');el.innerHTML=grid;const flip=active.mode==='ai'&&active.side===-1;
 for(let n=0;n<90;n++){const i=flip?89-n:n,p=state.b[i],b=document.createElement('button');b.className='point';b.setAttribute('aria-label',String.fromCharCode(65+i%9)+(Math.floor(i/9)+1)+' '+name(p));
 if(p)b.innerHTML=token(p);if(i===sel)b.classList.add('chosen');if(targets.some(m=>m[1]===i))b.classList.add(p?'capture':'legal');if(last&&(last[0]===i||last[1]===i))b.classList.add('last');
 b.onclick=()=>square(i,allowed);el.append(b)}}
function render(){if(!started)return;const position=state.b.map(p=>p?p.s+p.t:".").join("");if(soundPosition!==null&&position!==soundPosition)playMoveSound();soundPosition=position;const allowed=state.done?[]:legal(state.b,state.s);
 draw(allowed);
 const bottom=active.mode==='human'?1:active.side,top=-bottom;
 for(const [id,s,label] of [['bottom',bottom,active.mode==='human'?'1P':'플레이어'],['top',top,active.mode==='human'?'2P':'AI · '+active.level+'단계 '+growthLabel(active.level)]]){
  const e=$(id);e.textContent=label+' · '+(s===1?'초 🔵':'한 🔴')+(!state.done&&state.s===s?' · 차례':'');e.classList.toggle('active',!state.done&&state.s===s)}
 let status=state.done?('장군! '+state.done):(thinking?'컴퓨터가 생각 중…':check(state.b,state.s)?'장군! 궁을 지켜요.':state.offer?'빅장! 길을 막거나 무승부를 받아들여요.':(state.s===1?'초':'한')+' 차례예요.');if(!state.done&&moves.length){const prior=replay(moves.slice(0,-1),active.formations);if(check(prior.b,prior.s))status='멍군! '+status;else if(check(state.b,state.s))status='장군! '+status}
 if(active.mode==='ai'&&!growthRecorded&&state.done){growthRecorded=true;if(state.done.includes('무승부'))status+=' · AI 단계 유지';else{const winner=state.done.startsWith('초')?1:-1,aiWon=winner===-active.side;if(active.aiMode==='adaptive'){const result=recordGrowth(growthKey,aiWon,1);level=result.next;$('level').value=level;choices();status+=' · 다음 AI 단계 '+level+' '+growthLabel(level)}else status+=' · '+active.level+'단계 유지'}}
 $('status').textContent=status;if(state.done&&!resultAnnounced){resultAnnounced=true;$('resultText').textContent=status;$('resultDialog').showModal()}
 $('undo').disabled=!moves.length;$('pass').disabled=!!state.done||thinking||!human()||check(state.b,state.s);
 $('draw').hidden=!state.offer||!!state.done;$('draw').disabled=thinking||!human();
 $('history').textContent=moves.map((m,i)=>(i+1)+'. '+(m?String.fromCharCode(65+m[0]%9)+(Math.floor(m[0]/9)+1)+' → '+String.fromCharCode(65+m[1]%9)+(Math.floor(m[1]/9)+1):'쉼')).join('  ·  ')||'아직 둔 수가 없어요.';
}
function square(i,allowed){if(thinking||state.done||!human())return;
 const m=targets.find(v=>v[1]===i);if(sel!==null&&m){play(m,allowed);return}
 sel=state.b[i]?.s===state.s?i:null;targets=sel===null?[]:allowed.filter(v=>v[0]===sel);render()}
function play(m,allowed=null){try{state=advance(state,m,allowed);moves.push(m);last=m;sel=null;targets=[];
 if(state.done&&clock!==null){elapsed+=Date.now()-clock;clock=null}render();maybeAI()}catch(e){$('status').textContent='둘 수 없는 수예요.'}}
function maybeAI(){if(!started||view!=='game'||state.done||human()||thinking)return;
 thinking=true;render();let latest=null;const strong=active.level>=9;let usedFallback=false;
 const finish=()=>{if(!thinking)return;stop();const list=legal(state.b,state.s);const m=latest&&list.some(v=>v[0]===latest[0]&&v[1]===latest[1])?latest:list[0];if(m)play(m,list);else if(!check(state.b,state.s))play(null);else render()};
 const localFallback=()=>{if(!strong||usedFallback){finish();return}usedFallback=true;clearTimeout(timeout);if(worker)worker.terminate();try{worker=new Worker('./ai.js',{type:'module'});worker.onmessage=e=>{if(e.data.move)latest=e.data.move;if(e.data.done&&strong&&!e.data.move){localFallback();return}if(e.data.done)finish()};worker.onerror=finish;worker.postMessage({b:state.b,s:state.s,level:active.level});timeout=setTimeout(finish,2200)}catch(e){finish()}};
 try{worker=new Worker(strong?'./fairy-worker.js':'./ai.js',strong?undefined:{type:'module'});worker.onmessage=e=>{if(e.data.loading){$('status').textContent='장기 엔진을 준비하고 있어요. (약 13MB)';return}if(e.data.ready){$('status').textContent='Fairy-Stockfish가 수를 읽고 있어요.';clearTimeout(timeout);timeout=setTimeout(localFallback,Math.max(12000,active.level*2000));return}if(e.data.error){localFallback();return}if(e.data.move)latest=e.data.move;if(e.data.done)finish()};worker.onerror=localFallback;worker.postMessage({b:state.b,s:state.s,level:active.level});timeout=setTimeout(localFallback,strong?120000:2200)}catch(e){localFallback()}
}
$('start').onclick=()=>{stop();resultAnnounced=false;level=getGrowthLevel(aiMode==='adaptive'?growthKey:fixedKey,aiMode==='adaptive'?1:9);$('level').value=level;choices();state=startState(formations);moves=[];level=getGrowthLevel(aiMode==='adaptive'?growthKey:fixedKey,aiMode==='adaptive'?1:9);$('level').value=level;choices();last=null;sel=null;targets=[];elapsed=0;clock=null;growthRecorded=false;started=true;active={mode,level,side,aiMode,formations:{...formations}};show('game')};
$('undo').onclick=()=>{if(!moves.length)return;stop();moves.pop();state=replay(moves,active.formations);
 if(active.mode==='ai'&&state.s!==active.side&&moves.length){moves.pop();state=replay(moves,active.formations)}
 last=moves.at(-1)||null;sel=null;targets=[];if(clock===null&&view==='game'&&!state.done)clock=Date.now();render();maybeAI()};
$('pass').onclick=()=>{if(!thinking&&human()&&!state.done&&!check(state.b,state.s))play(null)};
$('draw').onclick=()=>{if(state.offer&&!thinking&&human())play(null)};
function leave(){ $('app').classList.remove('full');$('fullMenu').hidden=true;if(document.fullscreenElement){const x=document.exitFullscreen();if(x&&x.catch)x.catch(()=>{})}}
$('fullscreen').onclick=()=>{$('app').classList.add('full');$('fullMenu').hidden=false;if($('app').requestFullscreen)$('app').requestFullscreen().catch(()=>{})};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)leave()});
$('fullMenu').onclick=()=>$('menu').showModal();$('menuButton').onclick=()=>$('menu').showModal();$('fullUndo').onclick=()=>$('undo').click();$('fullExit').onclick=leave;$('fullBack').onclick=()=>$('homeGame').click();$('exit').onclick=()=>{$('menu').close();leave()};
$('settings').onclick=()=>{leave();stop();show('setup')};
document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{$('menu').close();$(b.dataset.action).click()});
const key='junhyeok-janggi-saves';
function saves(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch(e){return []}}
function record(){return {version:1,moves,active:{...active,formations:{...(active.formations||formations)}},elapsed:duration(),date:new Date().toISOString()}}
function load(r){if(!r||r.version!==1)throw Error();const next=replay(r.moves,r.active?.formations);formations={...next.formation};renderFormations();
 stop();state=next;moves=r.moves.slice();active={mode:r.active?.mode==='human'?'human':'ai',level:Math.min(20,Math.max(1,+r.active?.level||1)),side:r.active?.side===-1?-1:1,aiMode:r.active?.aiMode==='fixed'?'fixed':'adaptive',formations:{...next.formation}};
 mode=active.mode;level=active.level;side=active.side;$('level').value=level;choices();
 elapsed=Math.max(0,Number(r.elapsed)||0);clock=null;started=true;growthRecorded=!!state.done;sel=null;targets=[];last=moves.at(-1)||null;$('saveDialog').close();leave();show('game')}
function list(){const box=$('saves');box.textContent='';saves().forEach(r=>{const row=document.createElement('div');row.className='save-row';const p=document.createElement('span'),b=document.createElement('button');p.textContent=new Date(r.date).toLocaleString('ko-KR');b.textContent='이어 두기';b.onclick=()=>{try{load(r)}catch(e){$('saveMsg').textContent='기보를 읽지 못했어요.'}};row.append(p,b);box.append(row)})}
function openSave(){$('localSave').hidden=!started;$('export').hidden=!started;$('saveMsg').textContent='';list();$('saveDialog').showModal()}
$('save').onclick=$('load').onclick=$('homeLoad').onclick=openSave;
$('localSave').onclick=()=>{try{const a=saves();if(a.length>=30){$('saveMsg').textContent='저장 목록이 가득 찼어요. 기보를 파일로 받아 주세요.';return}a.unshift(record());localStorage.setItem(key,JSON.stringify(a));$('saveMsg').textContent='저장했어요!';list()}catch(e){$('saveMsg').textContent='저장하지 못했어요.'}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(record())],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='junhyeok.janggi';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)};
$('file').onchange=async function(){const f=this.files[0];if(!f)return;try{if(f.size>1000000)throw Error();load(JSON.parse(await f.text()))}catch(e){$('saveMsg').textContent='기보 파일을 읽지 못했어요.'}finally{this.value=''}};
let results={};try{results=JSON.parse(localStorage.getItem('janggi-lessons')||'{}')||{}}catch(e){}
function mark(v){results[li]=v;try{localStorage.setItem('janggi-lessons',JSON.stringify(results))}catch(e){}numbers()}
function numbers(){const box=$('numbers');box.textContent='';box.className='choices numbers';lessons.forEach((l,i)=>{const b=document.createElement('button');b.textContent=i+1;b.title=l[1];b.classList.toggle('selected',i===li);if(results[i])b.dataset.result=results[i];b.onclick=()=>{li=i;lesson()};box.append(b)})}
function lesson(){attempt=false;finished=false;const l=lessons[li];$('lessonTitle').textContent=(li+1)+'강 · '+l[0]+' · '+l[1];$('lessonText').textContent=l[2];$('feedback').textContent='';$('answers').textContent='';
 const q=document.createElement('p');q.textContent=l[3];$('answers').append(q);
 l[4].forEach((o,i)=>{const b=document.createElement('button');b.textContent=o;b.onclick=()=>{if(finished)return;const ok=i===l[5];$('feedback').className=ok?'good':'bad';$('feedback').textContent=ok?'잘했어요!':'다시 생각해 봐요.';if(ok){finished=true;if(!attempt)mark('O');$('next').disabled=false}else{attempt=true;mark('X')}};$('answers').append(b)});
 $('prev').disabled=li===0;$('next').disabled=true;$('next').textContent=li===lessons.length-1?'대국하기':'다음 →';numbers()}
$('prev').onclick=()=>{if(li>0){li--;lesson()}};$('next').onclick=()=>{if(!finished)return;if(li===lessons.length-1)show('setup');else{li++;lesson()}};
lesson();show('home');


function toHome(){if(started&&!state.done&&!confirm("대국이 끝나지 않았어요. 대국을 종료하고 메인 화면으로 갈까요?"))return;document.getElementById("menu").close();stop();leave();show("home")}function restartMatch(){if(started&&!state.done&&!confirm("진행 중인 대국을 다시 시작할까요?"))return;document.getElementById("menu").close();document.getElementById("start").click()}document.getElementById("homeGame").onclick=toHome;document.getElementById("restart").onclick=document.getElementById("menuRestart").onclick=restartMatch;document.getElementById("resultAgain").onclick=()=>{document.getElementById("resultDialog").close();restartMatch()};

if('serviceWorker' in navigator&&!window.crossOriginIsolated){navigator.serviceWorker.register('./coi-sw.js').then(()=>{if(!navigator.serviceWorker.controller){navigator.serviceWorker.addEventListener('controllerchange',()=>{const k='janggi-coi-reloaded';if(!window.crossOriginIsolated&&!sessionStorage.getItem(k)){sessionStorage.setItem(k,'1');location.reload()}},{once:true})}}).catch(()=>{});}
