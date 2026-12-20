export function unlockMoveSound(){
 try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;if(!window.junhyeokMoveAudio)window.junhyeokMoveAudio=new C();const c=window.junhyeokMoveAudio;if(c.state==='suspended')c.resume().catch(()=>{});return c}catch{return null}
}
export function playMoveSound(){
 const c=unlockMoveSound();if(!c)return;const strike=()=>{if(c.state!=='running')return;try{const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(210,t);o.frequency.exponentialRampToValueAtTime(105,t+.075);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.11);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.12);const n=c.createBufferSource(),noise=c.createBuffer(1,Math.floor(c.sampleRate*.025),c.sampleRate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const f=c.createBiquadFilter(),ng=c.createGain();f.type='lowpass';f.frequency.value=1250;ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.08,t+.002);ng.gain.exponentialRampToValueAtTime(.0001,t+.035);n.buffer=noise;n.connect(f);f.connect(ng);ng.connect(c.destination);n.start(t);n.stop(t+.04)}catch{}};
 if(c.state==='running')strike();else c.resume().then(strike).catch(()=>{});
}
for(const event of ['pointerdown','touchstart','keydown'])document.addEventListener(event,unlockMoveSound,{capture:true,passive:true});
