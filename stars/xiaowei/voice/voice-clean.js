'use strict';
// Conservative, non-generative spectral noise reduction for actual source audio.
function fft(re,im,inverse=false){
 const n=re.length;
 for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let m=2;m<=n;m*=2){const a=(inverse?2:-2)*Math.PI/m,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=m){let r=1,q=0;for(let j=0;j<m/2;j++){const u=i+j,v=u+m/2,x=re[v]*r-im[v]*q,y=re[v]*q+im[v]*r;re[v]=re[u]-x;im[v]=im[u]-y;re[u]+=x;im[u]+=y;const z=r*wr-q*wi;q=r*wi+q*wr;r=z}}}
 if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n}
}
function reduceNoise(input,sr){
 const N=1024,H=256,half=N/2+1,L=input.length,w=Float64Array.from({length:N},(_,i)=>Math.sin(Math.PI*(i+.5)/N)),frames=Math.ceil((L+N)/H),energy=[],re=new Float64Array(N),im=new Float64Array(N);
 function frame(k){let start=k*H-N/2;im.fill(0);for(let i=0;i<N;i++)re[i]=(input[start+i]||0)*w[i];fft(re,im)}
 for(let k=0;k<frames;k++){let a=k*H-N/2,v=0;for(let i=0;i<N;i++){let x=input[a+i]||0;v+=x*x}energy.push({k,v:v/N})}
 const quiet=energy.filter(x=>x.k*H>=N&&x.k*H<L-N).sort((a,b)=>a.v-b.v).slice(0,Math.max(3,Math.round(frames*.12))),noise=new Float64Array(half);
 for(const {k} of quiet){frame(k);for(let i=0;i<half;i++)noise[i]+=re[i]**2+im[i]**2}
 for(let i=0;i<half;i++)noise[i]/=Math.max(1,quiet.length);
 const out=new Float32Array(L),norm=new Float32Array(L),prev=new Float64Array(half).fill(1),gain=new Float64Array(half);
 for(let k=0;k<frames;k++){
  frame(k);
  for(let i=0;i<half;i++){let p=re[i]**2+im[i]**2;let g=Math.sqrt(Math.max(.20,1-1.25*noise[i]/(p+1e-12)));if(i*sr/N<75)g*=.3;gain[i]=g}
  for(let i=0;i<half;i++){const g=(gain[Math.max(0,i-1)]+2*gain[i]+gain[Math.min(half-1,i+1)])/4;prev[i]=.32*prev[i]+.68*g;re[i]*=prev[i];im[i]*=prev[i];if(i>0&&i<N/2){re[N-i]*=prev[i];im[N-i]*=prev[i]}}
  fft(re,im,true);let start=k*H-N/2;
  for(let i=0;i<N;i++){const j=start+i;if(j>=0&&j<L){out[j]+=re[i]*w[i];norm[j]+=w[i]*w[i]}}
 }
 for(let i=0;i<L;i++)out[i]/=Math.max(1e-7,norm[i]);return out
}
async function enhanceVoice(buffer,onProgress=()=>{}){
 const sr=buffer.sampleRate,L=buffer.length,mono=new Float32Array(L);
 for(let c=0;c<buffer.numberOfChannels;c++){const d=buffer.getChannelData(c);for(let i=0;i<L;i++)mono[i]+=d[i]/buffer.numberOfChannels}
 onProgress('正在分析背景噪声…');await new Promise(r=>setTimeout(r,30));
 const denoised=reduceNoise(mono,sr);
 onProgress('正在增强人声清晰度…');await new Promise(r=>setTimeout(r,20));
 const ctx=new OfflineAudioContext(1,L,sr),b=ctx.createBuffer(1,L,sr);b.copyToChannel(denoised,0);
 const src=ctx.createBufferSource();src.buffer=b;
 const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=85;hp.Q.value=.707;
 const eq=ctx.createBiquadFilter();eq.type='peaking';eq.frequency.value=2500;eq.Q.value=.9;eq.gain.value=2;
 const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.min(10500,sr*.44);lp.Q.value=.707;
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-20;comp.knee.value=15;comp.ratio.value=2;comp.attack.value=.009;comp.release.value=.17;
 src.connect(hp).connect(eq).connect(lp).connect(comp).connect(ctx.destination);src.start();
 return await ctx.startRendering()
}
if(typeof module!=='undefined')module.exports={fft,reduceNoise};
