'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const film=$('#video'),start=$('#start'),clip=$('#moment'),share=$('#share'),msg=$('#message');
let zh=navigator.language.toLowerCase().startsWith('zh'),current='',timeout=0;
const txt=(e,z)=>zh?z:e, clock=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
const options={
 rooms:{len:80,title:['Dinner and a reading light','从晚餐到书房'],intro:['Watch the pitcher, the place settings and the light on the page.','留意水壶、餐盘旁的餐巾，还有收走杯子后，灯光落在了哪里。'],chapters:[[0,'water','Empty pitcher','餐厅 · 水壶空了'],[24,'napkins','Missing napkins','餐厅 · 补齐餐巾'],[48,'study','Cup and lamp','书房 · 收走杯子'],[72,'results','Plan comparison','计划对比']]},
 graph:{len:112,title:['From observation to action','从观察到行动'],intro:['Follow the highlighted paths for pouring water and reading, then compare the plans.','跟着图谱看倒水和阅读各需要什么条件，再比较两组行动。'],chapters:[[0,'waterkg','Graph · Water supply','图谱 · 倒水条件'],[16,'water','Empty pitcher','餐厅 · 水壶空了'],[40,'napkins','Missing napkins','餐厅 · 补齐餐巾'],[64,'studykg','Graph · Reading light','图谱 · 阅读照明'],[80,'study','Cup and lamp','书房 · 收走杯子'],[104,'results','Plan comparison','计划对比']]},
};
const copy=[
 [['Refill an empty pitcher','水壶空了怎么办？'],['Pour if water is available. The plan gives no refill step.','确认有水才倒，计划里没有补水步骤。'],['If the pitcher is empty, refill it in the kitchen and come back to serve both diners.','如果壶里没水，去厨房补水，回来给两个人倒水。']],
 [['Turn the lamp toward the book','把台灯转向书页'],['One plan redirects the light. In the first trial, the robot moves the pencil away from the edge and leaves the lamp in place.','有一份计划提到了转灯。画面中的第一轮将铅笔从桌沿移回桌垫，台灯方向没变。'],['All three plans redirect the lamp after clearing the cup, keeping the light out of the reader’s eyes.','三份计划都在收杯后把灯光转向书页，并避免直射读者的眼睛。']],
 [['Set out missing napkins','给两人补齐餐巾'],['Serve water. The plan gives no step for missing napkins.','为两人倒水，计划里没有补餐巾的步骤。'],['If napkins are missing, find clean ones and set them within reach.','如果餐巾缺了，取来干净的餐巾，放在两人手边。']]
];
const phrases=all('[data-z]');phrases.forEach(el=>el.dataset.en=el.textContent);
function jump(sec){
 sec=Math.max(0,Math.min(options[current].len-.1,sec));
 if(waiting){jumpTo=sec;resume=true;return}film.currentTime=sec;
 film.play().catch(()=>{if(film.paused)start.hidden=false});
}
function tick(){
 const secs=waiting?jumpTo:(film.currentTime||0);
 $('#now').textContent=clock(secs)+' / '+clock(options[current].len);
 all('#chapters button').forEach((el,i)=>{
  const x=options[current].chapters,next=x[i+1]?.[0]??options[current].len;
  const a=x[i][0],on=secs>=a&&(secs<next||i===x.length-1);
  el.classList.toggle('active',on);
  if(on)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current');
  el.querySelector('i').style.width=Math.min(1,Math.max(0,(secs-a)/(next-a)))*100+'%';
 });
 all('#script button').forEach((el,i)=>{const [a,b]=transcripts[keyNow()][i];el.classList.toggle('active',secs>=a&&secs<b)});
}
function ui(){
 const meta=options[current];
 document.documentElement.lang=zh?'zh':'en';
 phrases.forEach(el=>el.textContent=zh?el.dataset.z:el.dataset.en);
 $('#lang').textContent=zh?'EN':'中文';film.setAttribute('aria-label',txt('Robot plan replay with English captions','机器人计划回放，英文旁白、中文字幕'));start.setAttribute('aria-label',txt('Play video','播放视频'));
 $('#title').textContent=txt(...meta.title);$('#intro').textContent=txt(...meta.intro);
 document.title=txt('Interaction KG · ','交互知识图谱 · ')+txt(...meta.title);
 $('#duration').textContent=clock(meta.len);$('#download').href=assetURL(keyNow(),'mp4');
 $('#download').download='interaction-kg-'+keyNow()+'.mp4';$('#subs').href=assetURL(keyNow(),'vtt');
 all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===current)));
 $('#chapters').replaceChildren(...meta.chapters.map(([s,img,e,z])=>{
  let b=document.createElement('button');b.innerHTML='<img alt="" src="'+assetURL(img+(zh&&['results','studykg','waterkg'].includes(img)?'-zh':''),'jpg')+'"><span><b>'+txt(e,z)+'</b><span class="time">'+clock(s)+'</span></span><i class="progress"></i>';b.onclick=()=>jump(s);return b
 }));
 const steps=[[0,0,0],[2,0,24],[1,1,48]];
 $('#rows').innerHTML=steps.map(([id,count])=>{
  const [name,a,b]=copy[id];
  return '<article class="info"><h3>'+txt(...name)+'</h3><span class="score warm">'+txt('Baseline','无图')+' · '+count+'/3</span><p>'+txt(...a)+'</p><span class="score">'+txt('Graph','有图')+' · 3/3</span><p>'+txt(...b)+'</p><button class="replay">'+txt('Replay this pair','回看这组对比')+'</button></article>'
 }).join('');
 all('.replay').forEach((el,i)=>el.onclick=()=>{jump(current==='graph'?[16,40,80][i]:steps[i][2]);$('#viewer').scrollIntoView({block:'center'})});
 $('#method').textContent=txt(
 'Each test compares three written plans per group. Both groups received the same instructions, observations and planning prompt. The graph group also received retrieved knowledge. We animated selected steps from the first pair of plans in each test. Counts show how often a plan included each step. Motion is scripted and the tests measure planning only. We chose the two dinner examples after reviewing the plans. They use separate observations. The replay assumes an empty pitcher in the first and spare napkins in the second. Neither group mentioned refilling in the second test. In the study, before running the comparison we chose to count explicit plans to light the reading area. The graph supplied the link between reading and page lighting, including an adjustable light source. In a separate test asking for a field guide, both groups suggested adjusting the lamp in all three plans.',
 '每个测试每组生成 3 份计划。两组收到相同的指令、观察和规划提示词，有图组另有检索知识。数字表示明确写出该动作的计划份数。动画选取每项测试第一轮的关键动作，三维运动由程序编排，只比较计划内容。晚餐的两个例子在查看计划后挑选，来自两次不同的观察。第一段假设水壶已空，第二段假设有备用餐巾。第二次观察中两组都没有提到补水。书房收杯测试事先确定统计是否明确提出照亮阅读区。图谱检索提供了阅读与纸面光照的关系，包括可调光源的用途。另一次要求机器人取图鉴的测试里，两组都是 3 份计划都提到了调灯。'
 );
 $('#script').replaceChildren(...transcripts[keyNow()].map(([a,b,line])=>{const el=document.createElement('button');const x=document.createElement('span');x.className='time';x.textContent=clock(a);el.append(x,line);el.onclick=()=>{jump(a);$('#viewer').scrollIntoView({block:'center'})};return el}));
 tick();
}
function keyNow(){return current+(zh?'-zh':'')}
function assetURL(key,ext){return ''+key+'.'+ext+'?rev=3'}
const cache=new Map();
let request=0,waiting=false,jumpTo=0,resume=false;
async function fileURL(key){
 const src=assetURL(key,'mp4');
 if(location.protocol==='file:')return src.split('?')[0];
 if(cache.has(key))return cache.get(key);
 const resp=await fetch(src,{credentials:'omit'});
 if(!resp.ok)throw new Error('Video unavailable');
 const blob=await resp.blob();
 if(!blob.size||blob.type.indexOf('text/')===0)throw new Error('Video unavailable');
 const url=URL.createObjectURL(blob.type==='video/mp4'?blob:new Blob([blob],{type:'video/mp4'}));
 if(cache.has(key))URL.revokeObjectURL(cache.get(key));
 cache.set(key,url);
 return url;
}
async function switchFilm(name,time=0,play=false){
 if(!Object.hasOwn(options,name))name='rooms';
 const ticket=++request;
 const rate=film.playbackRate;
 current=name;
 const k=keyNow();
 jumpTo=Math.min(Math.max(0,time),options[name].len-.12);
 resume=play;waiting=true;
 film.pause();film.poster=assetURL(k,'jpg');
 film.removeAttribute('src');film.load();
 start.hidden=true;$('#busy').hidden=false;$('#busy').textContent=txt('Loading video…','正在载入视频…');
 ui();
 let link;
 try{link=await fileURL(k)}
 catch(e){if(ticket!==request)return;link=assetURL(k,'mp4')}
 if(ticket!==request)return;
 film.onloadedmetadata=()=>{
  if(ticket!==request)return;
  film.onloadedmetadata=null;
  film.playbackRate=rate;
  if(jumpTo)film.currentTime=jumpTo;
  waiting=false;$('#busy').hidden=true;
  start.hidden=resume;
  if(resume)film.play().catch(()=>{if(ticket===request)start.hidden=false});
  tick();
 };
 film.onerror=()=>{if(ticket!==request||!film.getAttribute('src'))return;waiting=false;$('#busy').hidden=true;start.hidden=false;toast(txt('Video unavailable. Tap play to retry.','暂时无法加载，点击播放重试。'))};
 film.src=link;film.load();
}
function route(){
 const q=new URLSearchParams(location.hash.slice(1));
 if(q.has('lang'))zh=q.get('lang')==='zh';
 let name=q.get('film')||'rooms',time=Number(q.get('t'))||0;
 if(name==='dinner'){
  name='rooms';
  if(time>=48)time+=24;
  q.set('film',name);
  if(q.has('t'))q.set('t',String(time));
  history.replaceState(null,'','#'+q.toString());
 }
 switchFilm(name,time);
}
function shareURL(fromHere){
 const q=new URLSearchParams({film:current,lang:zh?'zh':'en'});
 if(fromHere)q.set('t',Math.min(Math.floor(waiting?jumpTo:film.currentTime),options[current].len-1));
 return location.href.split('#')[0]+'#'+q;
}

function toast(line){msg.textContent=line;clearTimeout(timeout);timeout=setTimeout(()=>msg.textContent='',2850)}
async function send(at){
 if(location.protocol==='file:'){toast(txt('Use MP4 to send a local copy.','本地版请点 MP4 下载后转发。'));return}
 const url=shareURL(at);
 if(!at&&navigator.share){try{await navigator.share({url,title:document.title});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url);toast(at?txt('Timestamp link copied','已复制当前时间链接'):txt('Video link copied','已复制视频链接'))}
 catch(e){$('#copytext').value=url;$('#copydialog').showModal();$('#copytext').select()}
}
share.onclick=()=>send(false);clip.onclick=()=>send(true);
start.onclick=()=>{if(film.error){cache.delete(keyNow());switchFilm(current,jumpTo,true);return}if(film.ended)film.currentTime=0;film.play().catch(()=>toast(txt('Use the video controls to play.','请用播放器控件播放。')))};
film.addEventListener('play',()=>start.hidden=true);
film.addEventListener('ended',()=>start.hidden=false);
film.addEventListener('timeupdate',tick);film.addEventListener('seeked',tick);
all('[data-mode]').forEach(b=>b.onclick=()=>{if(current===b.dataset.mode)return;const keepPlaying=waiting?resume:!film.paused;switchFilm(b.dataset.mode,0,keepPlaying);history.replaceState(null,'',shareURL(false))});
$('#lang').onclick=()=>{
 const seek=waiting?jumpTo:film.currentTime;
 const play=waiting?resume:!film.paused;
 zh=!zh;
 switchFilm(current,seek,play);
 history.replaceState(null,'',shareURL(true));
};
window.addEventListener('hashchange',route);route();

