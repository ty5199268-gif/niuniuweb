'use strict';
const dogPatterns={
 call:[[1,0,0,0,0,0,0,0],[0,1,1,0,0,0,0,0],[0,0,0,0,1,1,1,0],[0,0,0,0,0,0,0,0]],
 answer:[[1,0,0,0,1,0,0,0],[0,0,1,0,0,0,1,0],[0,1,0,0,0,1,0,0],[0,0,0,1,0,0,0,1]],
 march:[[1,0,1,0,1,0,1,0],[0,1,0,0,0,1,0,0],[0,0,0,1,0,0,0,1],[0,0,0,0,0,0,0,0]]
};
document.querySelectorAll('[data-bark-pattern]').forEach(button=>button.onclick=()=>{pattern=dogPatterns[button.dataset.barkPattern].map(row=>row.slice());renderBeat();status('已换上预设节奏')});
$('#tripleBark').onclick=()=>barkPreview(4);
let dogRun=0,dogRound=0,dogPoints=0,dogTargets=[],dogTarget=null,dogReady=false,dogListening=false,dogStarted=0;
const dogEligible=()=>approved().filter(x=>x.original&&x.original>=2);
function dogJump(){const el=$('#dogAvatar');el.classList.remove('bounce');void el.offsetWidth;el.classList.add('bounce')}
function dogCancel(){dogRun++;dogReady=false;dogListening=false;$('#dogReplay').disabled=true;$('#dogNext').hidden=true;$('#dogChoices').replaceChildren();$('#dogStart').disabled=false}
function dogReadyButtons(ready){dogReady=ready;$$('#dogChoices button').forEach(b=>b.disabled=!ready);$('#dogReplay').disabled=dogListening||!dogTarget}
function dogBegin(){
 const list=shuffleList(dogEligible());if(list.length<4){$('#dogFeedback').textContent='至少需要四段原声';return}
 haltGame();stop();dogCancel();dogTargets=list.slice(0,8);dogPoints=0;dogRound=0;
 $('#dogScore').textContent='0 分';$('#dogStart').textContent='重新挑战';dogNewRound();
}
function dogNewRound(){
 const q=++dogRun;dogReady=false;dogListening=false;$('#dogNext').hidden=true;
 dogTarget=dogTargets[dogRound];if(!dogTarget){dogFinish();return}
 $('#dogRound').textContent='第 '+(dogRound+1)+' / '+dogTargets.length+' 轮';
 $('#dogPrompt').textContent='仔细听，选出这一句！';$('#dogFeedback').textContent='原声播放结束后开始计时。';
 const distractors=shuffleList(dogEligible().filter(x=>x.id!==dogTarget.id)).slice(0,3);
 $('#dogChoices').innerHTML=shuffleList([dogTarget,...distractors]).map(x=>'<button data-dog-answer="'+x.id+'" disabled>'+esc(x.name)+'</button>').join('');
 dogListen(q);
}
async function dogListen(q=dogRun){
 if(dogListening||!dogTarget)return;dogListening=true;dogReadyButtons(false);haltGame();stop('听指令…');const g=++token;
 try{await unlock();const b=await getBuffer(dogTarget);if(q!==dogRun||g!==token)return;
 track(sound(ctx,b,master,{rate:1,pan:0,rev:false,echo:false,clean:false},ctx.currentTime));
 $('#now').textContent='听声猜台词';$('#dogPrompt').textContent='正在播放…';await wait(b.duration*1000+60);
 if(q!==dogRun||g!==token)return;dogListening=false;dogStarted=performance.now();dogReadyButtons(true);$('#dogPrompt').textContent='小唯刚刚说了什么？';$('#dogFeedback').textContent='选出正确台词！';
 }catch(e){if(q===dogRun){dogListening=false;$('#dogReplay').disabled=false;$('#dogFeedback').textContent='原声加载失败，点击重听'}}
 finally{if(q===dogRun&&g!==token){dogListening=false;$('#dogReplay').disabled=false}}
}
function dogFinish(){
 dogReady=false;dogListening=false;dogTarget=null;$('#dogChoices').replaceChildren();$('#dogReplay').disabled=true;$('#dogNext').hidden=true;
 let title=dogPoints>=85?'汪汪满级驯犬师':dogPoints>=60?'小唯认证乖狗狗':'反应慢半拍的小狗';
 let best=0;try{best=Math.max(dogPoints,Number(localStorage.getItem('xw:dogBest')||0));localStorage.setItem('xw:dogBest',String(best))}catch{}
 $('#dogRound').textContent='挑战结束 · 最高 '+best+' 分';$('#dogPrompt').textContent=title;$('#dogFeedback').textContent='得分 '+dogPoints+' / 100，来再挑战一局吧。';dogJump();
}
$('#dogStart').onclick=dogBegin;
$('#dogReplay').onclick=()=>dogListen();
$('#dogNext').onclick=()=>{dogRound++;dogNewRound()};
$('#dogChoices').onclick=async e=>{
 const b=e.target.closest('[data-dog-answer]');if(!b||!dogReady||!dogTarget)return;
 const q=dogRun,correct=b.dataset.dogAnswer===dogTarget.id,elapsed=performance.now()-dogStarted;
 dogReadyButtons(false);$('#dogReplay').disabled=true;
 const right=$('#dogChoices [data-dog-answer="'+dogTarget.id+'"]');right?.classList.add('right');if(!correct)b.classList.add('wrong');
 const base=Math.floor(100/dogTargets.length),bonus=dogRound===dogTargets.length-1?100-base*dogTargets.length:0;
 if(correct)dogPoints+=Math.max(1,base+bonus-(elapsed>2500?Math.min(4,Math.floor(elapsed/1800)):0));
 $('#dogScore').textContent=dogPoints+' 分';$('#dogPrompt').textContent=correct?'答对啦！汪汪！':'呜！正确答案：'+dogTarget.name;
 $('#dogFeedback').textContent=correct?'反应时间 '+(elapsed/1000).toFixed(1)+' 秒':'听清楚下一句再试！';
 $('#dogNext').hidden=false;$('#dogNext').textContent=dogRound+1===dogTargets.length?'查看成绩':'下一轮';dogJump();
 try{const audio=await getBark();if(q===dogRun&&activeTab==='fun'){track(barkHit(ctx,audio,master,correct?4:3,ctx.currentTime))}}catch{}
};
function refreshReply(){
 const s=$('#replyVoice'),old=s.value;s.innerHTML=approved().map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');if(by(old))s.value=old;
}
async function replyMix(exportFile=false){
 const x=by($('#replyVoice').value);if(!x)return;
 haltGame();dogCancel();stop('准备汪汪对话…');const g=++token;$('#replyStatus').textContent='正在准备…';
 try{await unlock();const [v,b]=await Promise.all([getBuffer(x),getBark()]);if(g!==token)return;
 const dt=v.duration+.22,tail=b[4].duration;
 if(exportFile){const c=new OfflineAudioContext(1,Math.ceil((dt+tail+.12)*24000),24000);const gain=c.createGain();gain.gain.value=.83;gain.connect(c.destination);sound(c,v,gain,{rate:1,pan:0,rev:false,echo:false,clean:false},0);barkHit(c,b,gain,4,dt);download(await c.startRendering(),'小唯-汪汪接话.wav');$('#replyStatus').textContent='对话 WAV 已导出';return}
 let at=ctx.currentTime+.03;track(sound(ctx,v,master,{rate:1,pan:0,rev:false,echo:false,clean:false},at));track(barkHit(ctx,b,master,4,at+dt));$('#now').textContent=x.name+' → 汪汪汪！';document.body.classList.add('playing');$('#replyStatus').textContent='正在播放原声与真实犬吠';timer=setTimeout(()=>{if(g===token){stop('对话结束');$('#replyStatus').textContent='再换一句试试！'}},(dt+tail+.1)*1000);
 }catch(e){if(g===token)$('#replyStatus').textContent='音频加载失败，请重试'}
}
$('#replyPlay').onclick=()=>replyMix();
$('#replyRandom').onclick=()=>{const x=pickVoice();if(x){$('#replyVoice').value=x.id;replyMix()}};
$('#replyExport').onclick=()=>replyMix(true);
$$('[data-tab]').forEach(b=>b.addEventListener('click',()=>{dogCancel();if(b.dataset.tab==='fun')refreshReply()}));
refreshReply();
