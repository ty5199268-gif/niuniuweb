'use strict';
let fxKind='normal',fxRunning=false,fxRun=0;
const fxNames={normal:'原声',squirrel:'松鼠音',monster:'怪兽音',robot:'机器人',phone:'老式电话',radio:'复古电台',space:'宇宙回响',water:'水底咕噜',glitch:'卡带故障',reverse:'倒带小唯'};
function refreshFx(){const old=$('#fxVoice').value;$('#fxVoice').innerHTML=approved().map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');if(by(old))$('#fxVoice').value=old}
function chooseFx(kind){if(!fxNames[kind])return;fxKind=kind;$$('[data-fx]').forEach(x=>{toggle(x,x.dataset.fx===kind);if(x.dataset.fx===kind)$('#fxSymbol').textContent=x.querySelector('i').textContent});$('#fxTitle').textContent=fxNames[kind]}
$('#fxPresets').onclick=e=>{const b=e.target.closest('[data-fx]');if(b){stop();chooseFx(b.dataset.fx)}};
$('#fxAmount').oninput=e=>{$('#fxAmountOut').textContent=e.target.value+'%'};
$('#fxSpeed').oninput=e=>{$('#fxSpeedOut').textContent=(+e.target.value).toFixed(2)+'×'};
function fxFilter(c,n,type,f,q=.707,gain=0){const a=c.createBiquadFilter();a.type=type;a.frequency.value=f;a.Q.value=q;a.gain.value=gain;n.connect(a);return a}
async function renderFx(){
 await unlock();const x=by($('#fxVoice').value);if(!x)throw Error('没有原声');const b=await getBuffer(x),p=+$('#fxAmount').value/100,k=fxKind,base=+$('#fxSpeed').value;
 let r=base*(k==='squirrel'?1+.66*p:k==='monster'?1-.43*p:1),extra=k==='space'?.11+1.3*p:k==='glitch'?.70*p:0;
 const sampleRate=24000,c=new OfflineAudioContext(1,Math.ceil((b.duration/r+extra+.12)*sampleRate),sampleRate),masterFx=c.createGain();masterFx.gain.value=.82;masterFx.connect(c.destination);
 const source=c.createBufferSource();source.buffer=k==='reverse'&&p>0?slice(c,b,0,b.duration,true):b;source.playbackRate.value=r;
 let n=source;
 if(k==='squirrel')n=fxFilter(c,n,'highshelf',2100,.707,7*p);
 if(k==='monster')n=fxFilter(c,n,'lowshelf',260,.707,8*p);
 if(k==='phone'){n=fxFilter(c,n,'highpass',90+480*p);n=fxFilter(c,n,'lowpass',10000-7500*p);n=fxFilter(c,n,'peaking',1500,.9,4*p)}
 if(k==='robot'||k==='water'){
  if(k==='water'){n=fxFilter(c,n,'lowpass',9000-7400*p,2.8*p+.707)}
  const am=c.createGain();am.gain.value=1-.54*p;const lfo=c.createOscillator(),depth=c.createGain();
  lfo.frequency.value=k==='robot'?65+80*p:3+4*p;lfo.type=k==='robot'?'triangle':'sine';depth.gain.value=.43*p;lfo.connect(depth).connect(am.gain);n.connect(am);n=am;lfo.start();lfo.stop(c.length/sampleRate);
 }
 if(k==='radio'){
  n=fxFilter(c,n,'highpass',100+240*p);n=fxFilter(c,n,'lowpass',10000-5700*p);
  const sh=c.createWaveShaper(),curve=new Float32Array(2048),drive=1+8*p;
  for(let i=0;i<curve.length;i++){const u=2*i/(curve.length-1)-1;curve[i]=Math.tanh(u*drive)/Math.tanh(drive)}sh.curve=curve;sh.oversample='2x';n.connect(sh);n=sh;
 }
 if(k==='space'){
  const dry=c.createGain();dry.gain.value=1-.26*p;n.connect(dry).connect(masterFx);
  for(let j=1;j<=4;j++){const d=c.createDelay(1.5),g=c.createGain();d.delayTime.value=j*(.12+.13*p);g.gain.value=.48*p*Math.pow(.61,j-1);n.connect(d).connect(g).connect(masterFx)}
 }else n.connect(masterFx);
 if(k==='glitch'&&p>.05){
  const part=slice(c,b,0,Math.min(.16+.06*p,b.duration));let at=0,nrep=Math.max(1,Math.round(4*p));
  for(let j=0;j<nrep;j++){const s=c.createBufferSource();s.buffer=part;s.playbackRate.value=1+.15*j;s.connect(masterFx);s.start(at);at+=part.duration/s.playbackRate.value+.035}
  source.start(Math.min(extra,at));
 }else source.start();
 const out=await c.startRendering(),a=out.getChannelData(0);let peak=0;for(const v of a)peak=Math.max(peak,Math.abs(v));if(peak>.9)for(let i=0;i<a.length;i++)a[i]*=.9/peak;
 return out
}
async function fxPlay(){
 if(fxRunning)return;fxRunning=true;haltGame();stop('正在处理变声效果…');const g=++token,q=++fxRun;$('#fxStatus').textContent='正在处理…';$('#fxPlay').disabled=true;
 try{const b=await renderFx();if(g!==token||q!==fxRun)return;$('#now').textContent=fxNames[fxKind]+' · '+by($('#fxVoice').value)?.name;document.body.classList.add('playing');$('#fxStatus').textContent='正在试听 '+fxNames[fxKind];track(sound(ctx,b,master,{rate:1,pan:0,rev:false,echo:false,clean:false},ctx.currentTime));timer=setTimeout(()=>{if(g===token){stop('试听结束');$('#fxStatus').textContent='试听结束，试试其他效果。'}},b.duration*1000+80)}catch(e){if(g===token)status('变声处理失败：'+e.message)}finally{$('#fxPlay').disabled=false;fxRunning=false}
}
$('#fxPlay').onclick=fxPlay;
$('#fxRandom').onclick=()=>{const keys=Object.keys(fxNames).filter(k=>k!=='normal'&&k!==fxKind);chooseFx(keys[Math.floor(Math.random()*keys.length)]);$('#fxAmount').value=55+Math.round(Math.random()*40);$('#fxAmount').oninput({target:$('#fxAmount')});fxPlay()};
$('#fxExport').onclick=async()=>{const b=$('#fxExport');b.disabled=true;try{const buf=await renderFx();download(buf,'小唯-'+fxNames[fxKind]+'.wav');$('#fxStatus').textContent='变声 WAV 已导出'}catch(e){$('#fxStatus').textContent='导出失败：'+e.message}finally{b.disabled=false}};
$('[data-tab="changer"]').addEventListener('click',refreshFx);refreshFx();
