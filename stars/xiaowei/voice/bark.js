'use strict';
// Real recordings: ESC-10 dog subset (CC BY 3.0); individual credit in bark-credits.txt.
const barkFiles=['bark-low.wav','bark-mid.wav','bark-high.wav','bark-short.wav','bark-triple.wav'];
let barkBuffer,barkPending;
const barkTracks=[{name:'大狗 · 汪',pan:-.16},{name:'中狗 · 汪',pan:.12},{name:'小狗 · 汪',pan:.24},{name:'短汪',pan:-.24}];
async function getBark(){
 if(barkBuffer)return barkBuffer;
 if(!barkPending)barkPending=(async()=>{await unlock();const buffers=await Promise.all(barkFiles.map(async name=>{const r=await fetch('audio/'+name);if(!r.ok)throw Error('犬吠素材缺失');return ctx.decodeAudioData(await r.arrayBuffer())}));barkBuffer=buffers;$('#barkSource').textContent='真实犬吠录音 · 已本地载入';return buffers})().catch(e=>{barkPending=null;$('#barkSource').textContent='犬吠素材加载失败，请重试';throw e});
 return barkPending;
}
function barkHit(c,b,dest,trackNo,when){const cfg=barkTracks[trackNo]||{pan:0},node=c.createBufferSource();node.buffer=b[trackNo];const g=c.createGain();g.gain.value=.53;node.connect(g);if(c.createStereoPanner){const pan=c.createStereoPanner();pan.pan.value=cfg.pan;g.connect(pan).connect(dest)}else g.connect(dest);node.start(when);return node}
async function barkPreview(i){
 try{haltGame();stop('准备真实犬吠…');const g=++token;const b=await getBark();if(g!==token)return;track(barkHit(ctx,b,master,i,ctx.currentTime));$('#now').textContent=i===4?'汪！汪！汪！':barkTracks[i].name;status('正在播放真实犬吠')}catch(e){status('犬吠加载失败')}
}
