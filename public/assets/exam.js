(function(){
'use strict';
const $=id=>document.getElementById(id),gate=$('examAuthGate'),main=$('examMain'),lobby=$('examLobby'),play=$('examPlay'),resultView=$('examResult');
const names={calf:'初级牛犊认证',satellite:'卫星通行证',planet:'行星通行证',star:'恒星通行证'},levels=Object.keys(names),keys=['A','B','C','D'];
let attempt=null,answers={},index=0,history=[],passed=[],busy=false,authId=null,authEpoch=0,loaded=false,result=null,wrongOnly=false,timer,marked=new Set(),companion=true,rapid=false,advanceTimer=null,helloCount={egg:0,bull:0},arenaMessage="蛋牛双线已就位，准备开播！";
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function notify(s){const t=$('examToast');t.textContent=s;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),3200)}
async function api(url,method='GET',data){const r=await fetch(url,{method,credentials:'same-origin',cache:'no-store',...(method==='GET'?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data||{})})});const d=await r.json();if(!r.ok){const e=new Error(d.error||'请求失败');e.status=r.status;throw e}return d}
function show(which){cancelAdvance();lobby.hidden=which!=='lobby';play.hidden=which!=='play';resultView.hidden=which!=='result';document.body.classList.toggle('exam-in-play',which==='play');window.scrollTo({top:0,behavior:'instant'})}
const storageKey=()=>attempt?'nn_exam_v3_'+authId+'_'+attempt.id:'';
function save(){if(attempt)try{localStorage.setItem(storageKey(),JSON.stringify({answers,index,marked:[...marked],companion,rapid}))}catch(e){}}
function restore(){cancelAdvance();answers={};index=0;marked=new Set();companion=true;rapid=false;arenaMessage="蛋牛双线已就位，准备开播！";try{const a=JSON.parse(localStorage.getItem(storageKey())||'{}');for(const q of attempt.questions){if(keys.includes(a.answers?.[q.id]))answers[q.id]=a.answers[q.id]}index=Math.min(attempt.questions.length-1,Math.max(0,Math.trunc(Number(a.index)||0)));marked=new Set(attempt.questions.filter(q=>Array.isArray(a.marked)&&a.marked.includes(q.id)).map(q=>q.id));companion=a.companion!==false;rapid=a.rapid===true}catch(e){}}
function unlocked(level){let i=levels.indexOf(level);return loaded&&i>=0&&levels.slice(0,i).every(l=>passed.includes(l))}
function renderLocks(){$('journeyProgress').textContent=loaded?'已认证 '+levels.filter(l=>passed.includes(l)).length+' / 4':'认证进度加载中';document.querySelectorAll('[data-level]').forEach(b=>{const l=b.dataset.level,ok=unlocked(l),done=passed.includes(l);b.disabled=busy||!ok;b.textContent=!loaded?'正在读取认证…':!ok?'🔒 先通过前级':done?'再次挑战 ↗':'开始考试 →';b.closest('.level-card').classList.toggle('locked',!ok);b.closest('.level-card').querySelector('.level-stamp').textContent=done?'已认证':ok?'可挑战':'待解锁'});$('resumeBanner').hidden=!attempt}
async function refreshAccount(){const epoch=authEpoch;try{const d=await api('/api/member/wallet');if(epoch!==authEpoch)return;$('examCoin').textContent=Number(d.wallet.balance||0).toLocaleString('zh-CN')}catch(e){$('examCoin').textContent='—'}}
async function loadHistory(){const epoch=authEpoch;try{const d=await api('/api/member/exam/history');if(epoch!==authEpoch)return;history=d.history||[];passed=d.passed_levels||[];loaded=true;$('historyCount').textContent='最近 '+history.length+' 场';$('examHistory').innerHTML=history.length?history.map(h=>'<button class="history-row history-link" data-history="'+esc(h.id)+'"><span class="history-level">'+esc(names[h.level]||h.level)+'</span><span class="history-score">'+Number(h.score)+'% '+(h.score>=80?'通过':'未通过')+'</span><span class="history-reward">+'+Number(h.reward)+' 牛币</span><span class="history-date">'+new Date(h.completed_at).toLocaleDateString('zh-CN')+' ↗</span></button>').join(''):'<div class="history-empty">完成第一场考试后，你的认证档案会显示在这里。</div>'}catch(e){loaded=false;$('examHistory').textContent=e.message+'，请刷新重试。'}renderLocks()}
function openAttempt(a){attempt=a;restore();$('playLevelLabel').textContent=names[a.level]||'认证考试';renderQuestion();show('play');renderLocks()}
async function resume(){const epoch=authEpoch;try{const d=await api('/api/member/exam/current');if(epoch!==authEpoch||busy||!play.hidden)return;attempt=d.attempt||null;renderLocks()}catch(e){notify(e.message)}}
async function start(level){if(busy||!unlocked(level))return;if(attempt){openAttempt(attempt);notify('请先完成上次考试');return}busy=true;const epoch=authEpoch;renderLocks();try{const d=await api('/api/member/exam/start','POST',{level});if(epoch!==authEpoch)return;if(d.attempt)openAttempt(d.attempt)}catch(e){notify(e.message)}finally{busy=false;renderLocks()}}
function cancelAdvance(){if(advanceTimer!==null){clearTimeout(advanceTimer);advanceTimer=null}}
function motion(el,frames,options){if(!el||!el.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;el.animate(frames,options)}
function greet(side){const responses=side==='egg'?['铁蛋集合了，镜头就位，切片开考！','户外频道营业中，紫色舞步先热热身。','蛋壳雷达启动，今天接几个梗？']:['冷静得像牛，路上慢慢答。','牛人已到集合点，双线一起营业。','牛角收到信号，下一站认证大厅。'];$('lobbyReaction').textContent=responses[helloCount[side]++%responses.length];motion($(side==='egg'?'greetEgg':'greetBull'),[{transform:'translateY(0)'},{transform:'translateY(-7px) rotate('+ (side==='egg'?'-3':'3')+'deg)'},{transform:'translateY(0)'}],{duration:420,easing:'ease-out'})}
function answered(q){return keys.includes(answers[q.id])}
function arenaProgress(q){
 const n=attempt.questions.filter(answered).length,total=attempt.questions.length,p=n/total;
 const stages=[{at:0,label:'集合点 · 开场热身'},{at:.25,label:'第一站 · 节目效果'},{at:.5,label:'中途补给 · 双线中场'},{at:.75,label:'终点冲刺 · 最后回合'},{at:1,label:'双线收麦'}];
 $('arenaStage').textContent=stages.filter(x=>p>=x.at).at(-1).label;
 for(const [person,side] of [['DANK1NG','egg'],['Karsamzing苏弟','bull']]){
  const items=attempt.questions.filter(x=>x.person===person),done=items.filter(answered).length,percent=items.length?Math.round(done/items.length*100):0;
  $(side+'Count').textContent=done+' / '+items.length+' 已答';
  const meter=$(side+'Meter');meter.style.width=percent+'%';meter.parentElement.setAttribute('aria-valuenow',String(percent));
  $(side+'Team').classList.toggle('on-air',q.person===person);$(side+'Team').classList.toggle('line-complete',items.length>0&&done===items.length);
 }
 $('arenaCheckpoints').innerHTML=stages.slice(1).map((x,i)=>'<span class="'+(p>=x.at?'reached':'')+'"><i aria-hidden="true"></i><b>'+['第一站','中途补给','终点冲刺','收麦'][i]+'</b><small>'+(p>=x.at?'已打卡 · ':'')+Math.round(x.at*100)+'%</small></span>').join('');
 $('companionSwitch').setAttribute('aria-pressed',String(companion));$('companionSwitch').textContent='陪考弹幕：'+(companion?'开':'关');$('rapidSwitch').setAttribute('aria-pressed',String(rapid));$('rapidSwitch').textContent='连答：'+(rapid?'开':'关');
 $('arenaComment').hidden=!companion;$('arenaMessage').textContent=arenaMessage;
 $('activeQuestion').dataset.team=q.person==='DANK1NG'?'egg':'bull';
 $('markQuestion').setAttribute('aria-pressed',String(marked.has(q.id)));$('markQuestion').textContent=marked.has(q.id)?'★ 已标存疑':'☆ 标记存疑';
 $('markedCount').textContent=marked.size;$('jumpMarked').disabled=marked.size===0;$('skipQuestion').disabled=n===total;
}
function jumpWhere(predicate){if(!attempt||busy)return;const qs=attempt.questions;for(let step=1;step<=qs.length;step++){const next=(index+step)%qs.length;if(predicate(qs[next])){move(next);$('questionText').focus({preventScroll:true});return}}notify('没有符合条件的题目了')}
function toggleMark(){cancelAdvance();if(!attempt||busy)return;const id=attempt.questions[index].id;if(marked.has(id)){marked.delete(id);notify('已取消存疑标记')}else{marked.add(id);notify('已暂存，交卷前可以再检查')}save();renderQuestion();$('markQuestion').focus({preventScroll:true})}
function renderFuse(n,total){const pct=100*n/total;$('progressBar').style.width=pct+'%';$('fuseSpark').style.left=pct+'%';$('fuseProgress').dataset.phase=n===total?'ready':n?'burning':'waiting';$('fuseStatus').textContent=n===total?'引线已到牛粪 · 交卷后爆开':n?'引线燃烧中 · '+n+'/'+total+' 题':'苏弟就位 · 答题点亮引线'}
async function revealFuse(epoch){$('fuseProgress').scrollIntoView?.({block:'center',behavior:'instant'});$('fuseProgress').dataset.phase='burst';$('fuseStatus').textContent='牛粪炸开！正在揭晓认证报告';if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)await new Promise(resolve=>setTimeout(resolve,850));return epoch===authEpoch}
function renderQuestion(){if(!attempt)return;const q=attempt.questions[index],total=attempt.questions.length,selected=answers[q.id],n=attempt.questions.filter(x=>keys.includes(answers[x.id])).length,pc=Math.round(n/total*100);
 $('progressText').textContent='第 '+(index+1)+' / '+total+' 题';$('progressPercent').textContent=pc+'% 已完成';renderFuse(n,total);$('questionPerson').textContent=(q.person==='DANK1NG'?'🥚 铁蛋':'🐮 牛人')+' · '+(q.topic||'名场面');$('questionPerson').className=q.person==='DANK1NG'?'egg-label':'bull-label';$('questionIndex').textContent='第 '+(index+1)+' 题';$('questionText').textContent=q.question;
 $('questionOptions').innerHTML=keys.map(k=>'<button type="button" class="question-option '+(selected===k?'selected':'')+'" data-answer="'+k+'" aria-pressed="'+(selected===k)+'"><span class="option-key">'+k+'</span><span>'+esc(q.options[k])+'</span></button>').join('');
 $('prevQuestion').disabled=index===0;$('nextQuestion').hidden=index===total-1;$('submitExam').hidden=index!==total-1&&n!==total;$('answeredCount').textContent='已答 '+n+' / '+total+' 题';
 arenaProgress(q);
 $('answerMap').innerHTML=attempt.questions.map((x,i)=>'<button data-jump="'+i+'" class="'+(answered(x)?'done ':'')+(marked.has(x.id)?'marked ':'')+(index===i?'current':'')+'" aria-label="第 '+(i+1)+' 题'+(answered(x)?' 已答':' 未答')+(marked.has(x.id)?' 存疑':'')+'">'+(i+1)+(marked.has(x.id)?'<sup aria-hidden="true">★</sup>':'')+'</button>').join('');
}
function move(i){cancelAdvance();if(!attempt||busy||i<0||i>=attempt.questions.length)return;index=i;save();renderQuestion()}
function choose(k){cancelAdvance();if(!attempt||busy||!keys.includes(k))return;
 const q=attempt.questions[index],first=!answered(q),before=attempt.questions.filter(answered).length;
 answers[q.id]=k;
 if(first){const n=before+1,total=attempt.questions.length;
  const egg=['铁蛋线记录＋1，继续接梗！','切片雷达已启动，下一题见真章。','这一帧已存档，稳住别急。'];
  const bull=['冷静得像牛，答题卡已记好。','牛人线继续营业，下一回合见。','这题先收下，回头还能再看。'];
  const msgs=q.person==='DANK1NG'?egg:bull;
  const crossed=[.25,.5,.75].find(x=>before/total<x&&n/total>=x);
  arenaMessage=n===total?'引线已经到牛粪啦！交卷后揭晓成绩。':crossed?'已完成 '+Math.round(crossed*100)+'% 里程，蛋牛双线继续！':msgs[(n-1)%msgs.length];
 }else{arenaMessage='已更新这题选择，最终答案以交卷为准。'}
 save();renderQuestion();
 const chosen=$('questionOptions').querySelector('[data-answer="'+k+'"]');chosen?.focus({preventScroll:true});
 if(first){
  motion($(q.person==='DANK1NG'?'eggTeam':'bullTeam'),[{transform:'scale(1)'},{transform:'scale(1.018)'},{transform:'scale(1)'}],{duration:360,easing:'ease-out'});
  if(attempt.questions.every(answered))motion($('examArena'),[{filter:'brightness(1)'},{filter:'brightness(1.15)'},{filter:'brightness(1)'}],{duration:550,easing:'ease-out'});
 }
 if(first&&rapid&&!marked.has(q.id)&&attempt.questions.some(x=>!answered(x))){
  const id=attempt.id,questionId=q.id;
  advanceTimer=setTimeout(()=>{advanceTimer=null;if(!attempt||attempt.id!==id||play.hidden||busy||document.hidden||$('reviewSubmitDialog').open||attempt.questions[index]?.id!==questionId||!rapid||marked.has(questionId))return;jumpWhere(x=>!answered(x));},650)
 }
}
async function submit(confirmed=false){cancelAdvance();if(!attempt||busy)return;const missing=attempt.questions.findIndex(q=>!keys.includes(answers[q.id]));if(missing>=0){move(missing);notify('还有未作答题目，完成后再交卷');return}
 if(confirmed!==true){$('submitDialogSummary').textContent='已答 '+attempt.questions.length+' / '+attempt.questions.length+' 道。'+(marked.size?'还有 '+marked.size+' 道存疑题，可返回检查。':'没有存疑标记。')+' 确认后无法修改答案。';$('reviewSubmitDialog').showModal();return}
 $('reviewSubmitDialog').close();busy=true;const epoch=authEpoch;$('submitExam').disabled=true;$('submitExam').textContent='正在判卷…';try{const d=await api('/api/member/exam/submit','POST',{attempt_id:attempt.id,answers});if(epoch!==authEpoch)return;try{localStorage.removeItem(storageKey())}catch(e){}attempt=null;if(!await revealFuse(epoch))return;renderResult(d.result,true);await Promise.all([refreshAccount(),loadHistory()])}catch(e){notify(e.message);if(e.status===410){try{localStorage.removeItem(storageKey())}catch{}attempt=null;show('lobby');renderLocks()}}finally{busy=false;$('submitExam').disabled=false;$('submitExam').textContent='提交试卷';renderLocks()}}
function bar(p,label){return '<div class="person-stat"><strong>'+esc(label)+'</strong><small>'+p.correct+'/'+p.total+' · '+p.accuracy+'%</small><div class="stat-track"><i style="width:'+Math.max(0,Math.min(100,Number(p.accuracy)||0))+'%"></i></div></div>'}
function renderReview(){const rows=(result.review||[]).filter(q=>!wrongOnly||!q.is_correct);$('reviewCount').textContent=rows.length+' 题';$('wrongOnly').textContent=wrongOnly?'查看全部':'只看错题';$('reviewList').innerHTML=rows.map(q=>{const href=/^https:\/\/www\.bilibili\.com\/video\/BV[\w]+\/$/.test(q.source_url||'')?'<a href="'+esc(q.source_url)+'" target="_blank" rel="noopener noreferrer">去补这条切片 ↗</a>':'';return '<details class="review-item"><summary><span class="review-status '+(q.is_correct?'':'wrong')+'">'+(q.is_correct?'答对':'答错')+'</span><span class="review-q">'+esc(q.question)+'</span></summary><div class="review-detail">你的选择：'+esc(q.options?.[q.user_answer]||'未答')+'<br><b>正确答案：'+esc(q.correct_text)+'</b><br>'+href+'</div></details>'}).join('')||'<p>这一场没有错题！</p>'}
const validOutfit=id=>['valorant','delta','cs','original'].includes(id)?id:'original';
function renderFanType(r){
 const p=r.fan_profile,card=$('fanTypeCard');card.hidden=!p;
 if(!p){card.innerHTML='';return}
 const side=['egg','bull','dual'].includes(p.side)?p.side:'dual';
 card.dataset.side=side;card.dataset.outfit=validOutfit(p.outfit?.id);card.dataset.theme=p.code?.[1]==='G'?'game':'meme';
 const code=/^[DP][MG][HR][SV]$/.test(p.code)?p.code:'—';
 card.innerHTML='<div class="fan-type-head"><div class="type-mini '+side+'" aria-hidden="true"><div class="mascot egg"><i></i><b></b><em></em><span class="avatar-accessory"><span></span></span></div><div class="mascot bull"><i></i><b></b><em></em><span class="avatar-accessory"><span></span></span></div></div><div><span class="fan-type-code">'+esc(code)+' · '+esc(p.collection)+'</span><h3>'+esc(p.title)+'</h3><p>'+esc(p.motif)+'</p>'+(p.outfit?'<p class="fan-outfit-label">'+esc(p.outfit.name)+' · '+esc(p.outfit.inspiration)+'</p>':'')+'</div></div><div class="fan-axis-grid">'+(Array.isArray(p.axes)?p.axes:[]).map(a=>'<article><span>'+esc(a.label)+'</span><strong>'+esc(a.value)+'</strong><small>'+esc(a.evidence)+'</small></article>').join('')+'</div>'+(p.outfit?'<p class="fan-type-note">'+esc(p.outfit.evidence)+'</p>':'')+'<p class="fan-type-note">根据本场答题数据生成的娱乐图鉴，并非真实人格测试、粉丝牌或身份认证。</p>';
}
function fanDebrief(r){renderFanType(r);
 const stats=(r.person_stats||[]).filter(p=>Number(p.total)>0);
 const egg=stats.find(p=>p.person==='DANK1NG'),bull=stats.find(p=>p.person==='Karsamzing苏弟');
 const pct=x=>Math.max(0,Math.min(100,Number(x?.accuracy)||0));
 const topics=(r.topic_stats||[]).filter(t=>Number(t.total)>0).sort((a,b)=>pct(b)-pct(a)||b.total-a.total||String(a.topic).localeCompare(String(b.topic),'zh-CN'));
 const strong=topics[0],weak=topics.filter(t=>pct(t)<100).sort((a,b)=>pct(a)-pct(b)||b.total-a.total)[0];
 const balanced=egg&&bull&&Math.abs(pct(egg)-pct(bull))<20;
 let title,summary;
 if(r.perfect){title='蛋牛全收集';summary='双线全部命中，这场题库没有考住你。'}
 else if(Number(r.score)<30){title='刚进直播间';summary='先看最熟悉的一条线，补完经典切片再来。'}
 else if(egg&&bull&&!balanced&&Math.abs(pct(egg)-pct(bull))>=25){title=pct(egg)>pct(bull)?'铁蛋频道优先':'牛人频道优先';summary=(pct(egg)>pct(bull)?'铁蛋':'牛人')+'线更熟，另一条线还有补档空间。'}
 else if(r.passed){title='蛋牛双开观众';summary='双线都能接梗，保持状态继续挑战。'}
 else{title='补档进行时';summary='这场已经记住不少梗，错题就是下一站。'}
 const short=(name,text)=>'<article><span>'+esc(name)+'</span><strong>'+esc(text)+'</strong></article>';
 $('fanDebrief').innerHTML='<div class="debrief-lead"><span>本场直播间状态</span><strong>'+esc(title)+'</strong><p>'+esc(summary)+'</p></div><div class="debrief-details">'+short('拿手梗类',strong?strong.topic+' '+pct(strong)+'%':'暂无分类数据')+short('补档方向',weak?weak.topic+' · '+pct(weak)+'%':r.perfect?'名场面已全答对':'继续挑战')+'</div>';
 $('portraitEvidence').textContent=egg&&bull?'铁蛋 '+pct(egg)+'% · 牛人 '+pct(bull)+'%':title;
 const clips=[],seen=new Set();
 for(const q of (r.review||[])){if(q.is_correct||seen.has(q.source_url)||!/^https:\/\/www\.bilibili\.com\/video\/BV[\w]+\/$/.test(q.source_url||''))continue;seen.add(q.source_url);clips.push(q);if(clips.length===3)break}
 $('clipRecap').hidden=clips.length===0;
 $('clipRecapList').innerHTML=clips.map(q=>'<a class="clip-recap-item" href="'+esc(q.source_url)+'" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span><div><strong>'+esc(q.question)+'</strong><small>'+esc(q.person==='DANK1NG'?'铁蛋频道':'牛人频道')+' · '+esc(q.topic||'经典切片')+'</small></div><b>补档 ↗</b></a>').join('');
}
function renderResult(r,auto){if(!r)return;result=r;wrongOnly=false;show('result');$('resultScore').innerHTML=Number(r.score)+'<span>%</span>';$('resultFeedback').textContent=r.feedback;$('resultSub').textContent=(r.passed?'认证通过 · '+r.level_label:'本次未通过认证')+(r.reward_note?' · '+r.reward_note:'');$('resultPersonality').textContent=r.personality;$('personalityCopy').textContent=r.personality_copy;$('resultCertificate').textContent=r.certificate||'暂未获得证件';$('resultCorrect').textContent=r.correct_count;$('resultWrong').textContent=r.wrong_count;$('resultReward').textContent='+'+r.reward;$('resultMedal').textContent=r.perfect?'★':r.passed?'证':'牛';$('resultHero').classList.toggle('perfect',!!r.perfect);$('personStats').innerHTML=(r.person_stats||[]).map(p=>bar(p,p.person==='DANK1NG'?'🥚 铁蛋熟悉度':'🐮 牛人熟悉度')).join('');$('topicStats').innerHTML=(r.topic_stats||[]).map(p=>bar(p,p.topic)).join('');const next=levels[levels.indexOf(r.level)+1];$('nextLevel').hidden=!r.passed||!next;$('nextLevel').dataset.next=next||'';fanDebrief(r);renderReview();if(auto)openPortrait()}
function openPortrait(){if(!result)return;$('portraitTitle').textContent=result.personality;$('portraitCopy').textContent=result.personality_copy;$('portraitScore').textContent=result.score+'% · '+result.feedback;$('portraitArt').className='portrait-art '+(result.portrait||'dual');const p=result.fan_profile;$('portraitArt').dataset.outfit=validOutfit(p?.outfit?.id);$('portraitArt').dataset.theme=p?.code?.[1]==='G'?'game':'meme';$('portraitArt').dataset.rank=p?.code?.[2]==='H'?'high':'practice';$('portraitType').textContent=p?p.code+' · '+p.collection:'本场娱乐画像';$('portraitMotif').hidden=!p;$('portraitMotif').textContent=p?p.motif:'';$('portraitOutfit').hidden=!p?.outfit;$('portraitOutfit').textContent=p?.outfit?p.outfit.name+' · '+p.outfit.inspiration:'';const d=$('portraitDialog');if(!d.open)d.showModal()}
function shareText(){return '我的牛牛宇宙娱乐画像：'+(result.fan_profile?result.fan_profile.code+' · ':'')+result.personality+'｜'+result.score+'%｜'+result.feedback+'\n'+result.personality_copy+'\n'+location.origin+'/exam'}
function saveCard(){
 if(!result)return;const c=document.createElement('canvas');c.width=1080;c.height=720;const ctx=c.getContext('2d');if(!ctx)return;
 const p=result.fan_profile||{},side=p.side||result.portrait,theme=p.code?.[1],outfit=validOutfit(p.outfit?.id);
 const g=ctx.createLinearGradient(0,0,1080,720);g.addColorStop(0,side==='bull'?'#21483b':'#33254e');g.addColorStop(1,'#19372f');ctx.fillStyle=g;ctx.fillRect(0,0,1080,720);
 const ellipse=(x,y,rx,ry,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
 const face=(x,y,isEgg,muted)=>{ctx.save();ctx.globalAlpha=muted?.38:1;
  if(!isEgg){for(const sign of [-1,1]){ctx.fillStyle='#e3c58e';ctx.beginPath();ctx.moveTo(x+sign*48,y-38);ctx.quadraticCurveTo(x+sign*95,y-105,x+sign*102,y-53);ctx.quadraticCurveTo(x+sign*80,y-15,x+sign*48,y-38);ctx.fill()}}
  const grad=ctx.createLinearGradient(x-70,y-85,x+70,y+84);grad.addColorStop(0,isEgg?'#fff1c8':'#c7f4cb');grad.addColorStop(1,isEgg?'#bf8552':'#44846b');ellipse(x,y,isEgg?73:80,isEgg?94:76,grad);
  ellipse(x-27,y-10,8,11,'#30273c');ellipse(x+27,y-10,8,11,'#30273c');
  if(isEgg){ctx.strokeStyle='#674153';ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y+18,22,.2,Math.PI-.2);ctx.stroke()}
  else{ellipse(x,y+32,39,22,'#e1efd5');ellipse(x-14,y+29,4,5,'#456959');ellipse(x+14,y+29,4,5,'#456959')}
  if(outfit==='valorant'){
   ctx.fillStyle='#532f48';ctx.beginPath();ctx.moveTo(x-56,y+49);ctx.lineTo(x-12,y+73);ctx.lineTo(x+54,y+41);ctx.lineTo(x+42,y+67);ctx.lineTo(x-8,y+86);ctx.lineTo(x-46,y+72);ctx.closePath();ctx.fill();
   ctx.fillStyle='#f77072';ctx.beginPath();ctx.moveTo(x+8,y+64);ctx.lineTo(x+42,y+49);ctx.lineTo(x+35,y+64);ctx.lineTo(x+5,y+75);ctx.closePath();ctx.fill();ellipse(x+35,y+54,3,3,'#b6f3d8');
  }else if(outfit==='delta'){
   ctx.fillStyle='#4d624d';ctx.beginPath();ctx.moveTo(x-58,y+37);ctx.lineTo(x-38,y+60);ctx.lineTo(x+45,y+48);ctx.lineTo(x+53,y+67);ctx.lineTo(x-35,y+81);ctx.lineTo(x-59,y+61);ctx.closePath();ctx.fill();
   ctx.fillStyle='#9fa682';ctx.fillRect(x+25,y+52,15,14);ctx.fillStyle='#293e38';ctx.fillRect(x+54,y+24,17,29);ctx.strokeStyle='#637c63';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+64,y+24);ctx.lineTo(x+68,y+8);ctx.stroke();
  }else if(outfit==='cs'||theme==='G'){ctx.strokeStyle='#423b52';ctx.lineWidth=10;ctx.beginPath();ctx.arc(x,y,82,Math.PI,Math.PI*2);ctx.stroke();ellipse(x-82,y,10,24,'#53496e');ellipse(x+82,y,10,24,'#53496e')}
  else if(isEgg){ctx.fillStyle='#b889ef';ctx.font='bold 34px sans-serif';ctx.fillText('✦',x+67,y-65)}
  else{ctx.fillStyle='#f5e6a4';ctx.font='bold 30px sans-serif';ctx.fillText('✦',x-68,y-58)}
  ctx.restore()};
 ctx.textAlign='center';ctx.fillStyle='#e4d1f4';ctx.font='bold 25px sans-serif';ctx.fillText('牛牛宇宙 · 居民图鉴',540,61);
 face(390,195,true,side==='bull');face(690,195,false,side==='egg');
 ctx.fillStyle='#f3d999';ctx.font='bold 28px sans-serif';ctx.fillText(p.code?p.code+' · '+p.collection:'蛋牛双核娱乐画像',540,333,980);
 ctx.fillStyle='#fff';ctx.font='bold 46px sans-serif';ctx.fillText(result.personality,540,398,960);
 ctx.font='bold 88px sans-serif';ctx.fillText(result.score+'%',540,500);ctx.font='bold 30px sans-serif';ctx.fillText(result.feedback,540,552);
 ctx.font='23px sans-serif';ctx.fillStyle='#efe4fa';ctx.fillText(p.outfit?p.outfit.name+' · '+p.motif:p.motif||'蛋壳 · 牛角',540,610,980);ctx.font='18px sans-serif';ctx.fillText('本场答题娱乐画像 · 非真实人格测试',540,660);
 c.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='蛋牛居民图鉴.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)})
}
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>start(b.dataset.level));
$('resumeBtn').onclick=()=>attempt&&openAttempt(attempt);$('questionOptions').onclick=e=>{const b=e.target.closest('[data-answer]');if(b)choose(b.dataset.answer)};$('answerMap').onclick=e=>{const b=e.target.closest('[data-jump]');if(b)move(Number(b.dataset.jump))};$('prevQuestion').onclick=()=>move(index-1);$('nextQuestion').onclick=()=>move(index+1);$('submitExam').onclick=()=>submit(false);$('confirmSubmit').onclick=()=>submit(true);$('cancelSubmit').onclick=()=>{ $('reviewSubmitDialog').close();if(marked.size)jumpWhere(q=>marked.has(q.id));};$('markQuestion').onclick=toggleMark;$('skipQuestion').onclick=()=>jumpWhere(q=>!answered(q));$('jumpMarked').onclick=()=>jumpWhere(q=>marked.has(q.id));$('companionSwitch').onclick=()=>{companion=!companion;save();renderQuestion();};$('rapidSwitch').onclick=()=>{cancelAdvance();rapid=!rapid;save();renderQuestion();notify(rapid?'已开启连答：首次选择后自动跳题':'已关闭连答')};$('greetEgg').onclick=()=>greet('egg');$('greetBull').onclick=()=>greet('bull');$('backLobby').onclick=()=>{if(busy)return;save();show('lobby');renderLocks()};$('resultBack').onclick=()=>{show('lobby');loadHistory()};$('nextLevel').onclick=()=>start($('nextLevel').dataset.next);$('openPortrait').onclick=openPortrait;$('closePortrait').onclick=()=>$('portraitDialog').close();$('wrongOnly').onclick=()=>{wrongOnly=!wrongOnly;renderReview()};$('sharePortrait').onclick=async()=>{try{await navigator.clipboard.writeText(shareText());notify('已复制画像')}catch(e){notify('复制失败，请使用保存分享图')}};$('savePortrait').onclick=saveCard;$('examHistory').onclick=e=>{const b=e.target.closest('[data-history]');if(b){const h=history.find(x=>x.id===b.dataset.history);if(h?.result?.review)renderResult(h.result,false)}};document.addEventListener('keydown',e=>{if(play.hidden||busy||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select,[contenteditable]')||$('reviewSubmitDialog').open)return;const k=e.key.toUpperCase();if(keys.includes(k)){e.preventDefault();choose(k)}if(k==='M'){e.preventDefault();toggleMark()}if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(index+(e.key==='ArrowRight'?1:-1));$('questionText').focus({preventScroll:true})}});
$('examLoginBtn').onclick=()=>window.NNMemberUI?.openModal('login');
function auth(s){const id=s?.logged_in?String(s.member?.id||s.member?.username):null;gate.hidden=!!id;main.hidden=!id;if(id===authId)return;authId=id;authEpoch++;cancelAdvance();attempt=null;answers={};marked=new Set();companion=true;rapid=false;history=[];passed=[];loaded=false;result=null;if($('portraitDialog').open)$('portraitDialog').close();if($('reviewSubmitDialog').open)$('reviewSubmitDialog').close();show('lobby');renderLocks();if(id){$('examUser').textContent=s.member.display_name||s.member.username;refreshAccount();loadHistory();resume()}}
if(window.NNMemberUI)window.NNMemberUI.init({mount:'#memberNavSlot',onAuthChange:auth}).then(auth);else{gate.hidden=false;main.hidden=true}
})();
