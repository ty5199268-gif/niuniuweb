'use strict';
// Public-domain bark by Broadbeer, fetched only on first drum-machine use.
const barkURL='https://upload.wikimedia.org/wikipedia/commons/4/4c/George_vuf_1996.ogg';
let barkBuffer,barkPending,barkSource='';
function electronicBark(c){
 const sr=24000,len=Math.round(sr*.31),b=c.createBuffer(1,len,sr),d=b.getChannelData(0);
 let phase=0,z=0,seed=13579;
 for(let i=0;i<len;i++){const t=i/sr;seed=(1664525*seed+1013904223)>>>0;const noise=(seed/4294967296*2-1);z=.78*z+.22*noise;
 const env=Math.min(1,t/.013)*Math.exp(-t*12)*(1+.2*Math.sin(2*Math.PI*35*t)),f=155+110*Math.exp(-t*14)+18*Math.sin(2*Math.PI*23*t);phase+=2*Math.PI*f/sr;
 const buzz=Math.tanh(2.1*(Math.sin(phase)+.57*Math.sin(phase*2)+.3*Math.sin(phase*3.02)+.35*z));d[i]=.62*env*buzz+.18*env*noise}
 return b
}
async function getBark(){
 if(barkBuffer)return barkBuffer;
 if(!barkPending)barkPending=(async()=>{await unlock();try{const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),2400);let res;try{res=await fetch(barkURL,{signal:abort.signal})}finally{clearTimeout(timeout)}if(!res.ok)throw Error('bark');barkBuffer=await ctx.decodeAudioData(await res.arrayBuffer());barkSource='真实狗叫录音 · Broadbeer（公有领域）'}catch{barkBuffer=electronicBark(ctx);barkSource='电子汪汪拟声（真实录音暂不可用）'}$('#barkSource').textContent=barkSource;return barkBuffer})();
 return barkPending;
}
const barkTracks=[{name:'大狗低汪',rate:.72,pan:-.16},{name:'中狗汪',rate:1,pan:.12},{name:'小狗高汪',rate:1.5,pan:.26},{name:'短促小汪',rate:1.9,pan:-.25}];
function barkHit(c,b,dest,trackNo,when){const cfg=barkTracks[trackNo],node=c.createBufferSource();node.buffer=b;node.playbackRate.value=cfg.rate;const g=c.createGain();g.gain.value=.40;node.connect(g);if(c.createStereoPanner){const pan=c.createStereoPanner();pan.pan.value=cfg.pan;g.connect(pan);pan.connect(dest)}else g.connect(dest);node.start(when);return node}
