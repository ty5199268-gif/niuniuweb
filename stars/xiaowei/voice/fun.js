'use strict';
const funTitles=['唯唯快乐超标','原声收藏家','今日好运小兔','直播间气氛组','循环播放专业户','快乐加倍选手','幸运彩字','唯唯小剧场导演','耳朵认证粉丝','今日抽卡欧皇'];
const shuffleList=a=>[...a].map(x=>({x,r:Math.random()})).sort((a,b)=>a.r-b.r).map(o=>o.x);
const pickVoice=()=>{const a=approved();return a[Math.floor(Math.random()*a.length)]};
let luckId=null,luckCount=0,sceneIds=[],match=[],matchFirst=-1,matchBusy=false,matchRound=0,moves=0;
function funRefresh(){
 const a=approved();const old=$('#repeatVoice').value;
 $('#repeatVoice').innerHTML=a.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
 if(a.some(x=>x.id===old))$('#repeatVoice').value=old;
 if(sceneIds.length!==4||sceneIds.some(id=>!by(id)))drawScene();
 if(match.length!==6||match.some(x=>!by(x.id)))resetMatch();
}
$('#luckDraw').onclick=()=>{
 const x=pickVoice();if(!x)return;
 luckId=x.id;luckCount++;$('#luckCount').textContent=luckCount+' 次';$('#luckTitle').textContent=funTitles[Math.floor(Math.random()*funTitles.length)];
 $('#luckClip').textContent=x.name;$('#luckReplay').disabled=false;
 const el=$('#luckCard');el.classList.remove('revealed');void el.offsetWidth;el.classList.add('revealed');run([x.id]);
};
$('#luckReplay').onclick=()=>{if(luckId&&by(luckId))run([luckId])};
async function repeatMode(mode){
 const x=by($('#repeatVoice').value);if(!x)return;haltGame();stop('准备搞怪复读…');const g=++token;
 const configs={bounce:{n:4},fast:{n:5},stutter:{n:6},echo:{n:3}};const cfg=configs[mode];if(!cfg)return;
 try{
  await unlock();const b=await getBuffer(x);if(g!==token)return;let at=ctx.currentTime+.035,end=at;
  for(let i=0;i<cfg.n;i++){
   const speed=mode==='fast'?.85+i*.19:1,pan=mode==='bounce'?(i%2?.85:-.85):0;
   const input=mode==='stutter'&&i<cfg.n-1?slice(ctx,b,0,Math.min(.25,b.duration)):b;
   const s={rate:speed,pan,rev:false,echo:mode==='echo',clean:false};
   track(sound(ctx,input,master,s,at));end=at+input.duration/speed+(mode==='echo'?.22:0);at=end+(mode==='stutter'?.035:.11)
  }
  $('#repeatStatus').textContent='正在播放 '+x.name+' · '+cfg.n+' 连击';$('#now').textContent=x.name+' · 搞怪复读';document.body.classList.add('playing');
  timer=setTimeout(()=>{if(g===token){stop('复读结束');$('#repeatStatus').textContent='再换一个模式试试！'}},Math.max(40,(end-ctx.currentTime)*1000+100));
 }catch(e){if(g===token)stop('原声加载失败')}
}
$$('[data-repeat]').forEach(b=>b.onclick=()=>repeatMode(b.dataset.repeat));
function drawScene(){const a=shuffleList(approved());sceneIds=a.slice(0,4).map(x=>x.id);$('#funScene').innerHTML=sceneIds.map((id,i)=>'<button data-scene="'+id+'"><small>'+['开场','转折','加码','收尾'][i]+'</small><b>'+esc(by(id).name)+'</b></button>').join('')}
$('#sceneDraw').onclick=()=>{stop();drawScene()};
$('#funScene').onclick=e=>{const b=e.target.closest('[data-scene]');if(b)run([b.dataset.scene])};
$('#scenePlay').onclick=()=>{if(sceneIds.length)run(sceneIds)};
$('#sceneMix').onclick=()=>{queue=sceneIds.slice();renderQueue();$('[data-tab="pads"]').click();status('小剧场已送入混音台')};
$('#sceneExport').onclick=async()=>{try{await unlock();const buffers=await Promise.all(sceneIds.map(id=>getBuffer(by(id))));const total=buffers.reduce((a,b)=>a+b.duration+.12,0);const c=new OfflineAudioContext(1,Math.ceil(total*24000),24000),g=c.createGain();g.gain.value=.85;g.connect(c.destination);let t=0;for(const b of buffers){sound(c,b,g,{rate:1,pan:0,rev:false,echo:false,clean:false},t);t+=b.duration+.12}download(await c.startRendering(),'小唯随机小剧场.wav');status('小剧场已导出')}catch(e){status('导出失败')}};
function renderMatch(){
 $('#matchGrid').innerHTML=match.map((x,i)=>'<button data-match="'+i+'" '+(x.done?'disabled':'')+' class="'+(x.done?'matched':i===matchFirst?'selected':'')+'" aria-label="卡片 '+(i+1)+'">'+(x.done?'✓':i===matchFirst?'♫':'?')+'<small>'+(x.done?'已配对':'卡 '+(i+1))+'</small></button>').join('');
 $('#matchCount').textContent=match.filter(x=>x.done).length/2+' / 3'
}
function resetMatch(){matchRound++;matchBusy=false;matchFirst=-1;moves=0;let ids=shuffleList(approved()).slice(0,3).map(x=>x.id);match=shuffleList([...ids,...ids]).map(id=>({id,done:false}));renderMatch();$('#matchStatus').textContent='点两张卡，找出一样的声音。'}
$('#matchReset').onclick=()=>{stop();resetMatch()};
$('#matchGrid').onclick=async e=>{
 const b=e.target.closest('[data-match]');if(!b||matchBusy)return;const i=+b.dataset.match,item=match[i];if(!item||item.done||i===matchFirst)return;
 const round=matchRound;matchBusy=true;haltGame();stop();const g=++token;
 try{
  await unlock();const audio=await getBuffer(by(item.id));if(round!==matchRound||g!==token)return;
  track(sound(ctx,audio,master,{rate:1,pan:0,rev:false,echo:false,clean:false},ctx.currentTime));$('#matchStatus').textContent='正在试听卡 '+(i+1);await wait(audio.duration*1000+80);
  if(round!==matchRound||g!==token)return;
  if(matchFirst<0){matchFirst=i;$('#matchStatus').textContent='再找一张声音一样的卡。'}
  else{moves++;if(match[matchFirst].id===item.id){match[matchFirst].done=item.done=true;$('#matchStatus').textContent='配对成功！'}else{$('#matchStatus').textContent='不一样，再试一次。'}matchFirst=-1}
  renderMatch();if(match.length&&match.every(x=>x.done))$('#matchStatus').textContent='通关！用了 '+moves+' 次配对，唯唯听力王！'
 }catch(e){$('#matchStatus').textContent='原声加载失败，请重试'}finally{if(round===matchRound)matchBusy=false}
};
$('[data-tab="fun"]').addEventListener('click',funRefresh);
funRefresh();
