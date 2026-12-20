importScripts('./fairy-stockfish.js');
let engine=null,stage=9;
function fenFrom(b,side){
 const code={R:'r',E:'b',H:'n',G:'a',K:'k',C:'c',S:'p'},rows=[];
 for(let y=0;y<10;y++){let row='',empty=0;for(let x=0;x<9;x++){const p=b[y*9+x];if(!p){empty++;continue}if(empty){row+=empty;empty=0}const t=code[p.t];row+=p.s===1?t.toUpperCase():t}if(empty)row+=empty;rows.push(row)}
 return rows.join('/')+' '+(side===1?'w':'b')+' - - 0 1';
}
self.onmessage=async event=>{
 const {b,s,level}=event.data;stage=Math.max(1,Math.min(20,+level||9));
 try{
  if(!self.crossOriginIsolated)throw Error('브라우저가 엔진 메모리 공유를 허용하지 않아요');
  self.postMessage({loading:true});engine=await Stockfish({locateFile:file=>new URL(file,self.location.href).href});
  const net=await fetch(new URL('./janggi.nnue',self.location.href));if(!net.ok)throw Error('NNUE download failed');engine.FS.writeFile('/janggi.nnue',new Uint8Array(await net.arrayBuffer()));
  engine.addMessageListener(line=>{
   line=String(line);
   if(line.startsWith('uciok')){
    engine.postMessage('setoption name Threads value 1');
    engine.postMessage('setoption name Hash value 32');
    engine.postMessage('setoption name UCI_Variant value janggi');
    engine.postMessage('setoption name Skill Level value '+Math.max(0,Math.min(20,stage)));
    engine.postMessage('setoption name EvalFile value /janggi.nnue');
    engine.postMessage('isready');
   }else if(line.startsWith('readyok')){
    self.postMessage({ready:true});engine.postMessage('position fen '+fenFrom(b,s));
    engine.postMessage('go movetime '+Math.round(180+stage*115));
   }else if(line.startsWith('bestmove ')){
    const m=line.match(/bestmove\s+([a-i][0-9][a-i][0-9])/);if(m){const u=m[1];self.postMessage({move:[(+u[1])*9+u.charCodeAt(0)-97,(+u[3])*9+u.charCodeAt(2)-97],done:true})}else self.postMessage({done:true});
   }
  });
  engine.postMessage('uci');
 }catch(error){self.postMessage({error:String(error),done:true})}
};
