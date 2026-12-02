/* Views shared by the cover, annual decisions and the life archive. */
const modes = {
  random: ['天命', '随机抽取故乡、家境与禀赋。'],
  daily: ['今日同命', '每天一卷。以北京时间零点为界，同一天的玩家从相同的江湖起步。'],
  custom: ['自择', '自定姓名、出身与故乡。先天禀赋仍由天命决定。'],
  hard: ['逆命', '从流离孤儿起步。行囊很轻，命途由你。']
};
let coverMode='random', mobilePane='journey', modalOpener=null;
let invitation = Chronicle.readInvite(location.hash,DATA);
let lastResponse=null;
const routeList = Object.entries(Chronicle.routes);
function inkIcon(id) {
  const shapes={
    ferry:'<path d="M4 21q12 5 24 0l-4 5H9zM11 21V8l10 9H11m10 5V8l5 9h-5M3 29q3-2 6 0t6 0t6 0t7 0"/>',
    herb:'<path d="M6 27c7-8 13-12 19-20M12 20c-6 0-7-5-6-9 6 1 8 4 7 8m4-4c-4-3-3-9 0-12 4 4 4 8 1 12m0 0c4-5 9-6 12-4-2 6-7 8-12 7M9 25c6-2 10-1 13 3-5 2-9 1-13-3"/>',
    courier:'<path d="M10 8h12l3 4-1 10-3 3H11l-3-3-1-10zm-2 4h16M9 22h14M13 8V5a3 3 0 0 1 6 0v3m-3 17v5m-3-2h6M13 13l-1 8m7-8 1 8"/>'
  };
  return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[id]+'</svg>';
}
function homeCover(){
  const resume=life&&!life.ended;
  const heroCopy='<p class="cover-kicker"><span></span>原创武侠人生模拟</p><h1>江湖浮生录</h1><p class="cover-volume">第三卷<span>山河有信</span></p><p class="cover-desc">渡口留下了三件旧物。你年少时随手接过的那一件，<br class="wide-break">会在十八年后，带一个人回到你面前。</p>';
  const resumeLine=resume?'<p class="resume-line">上回书写至 <b>'+h(life.name)+' · '+life.age+'岁</b></p>':'';
  const action=invitation&&resume?btn('打开同命帖','configure','btn btn-primary cover-main')+btn('续写此生','continue','btn ghost'):resume?btn('续写此生','continue','btn btn-primary cover-main')+btn('另起一卷','configure','btn ghost'):btn(invitation?'打开同命帖':'开启此生',invitation?'configure':'quickStart','btn btn-primary cover-main')+btn('选择出身','configure','btn ghost');
  const notes=invitation?'<p class="invite-line">收到一封同命帖，可从朋友的出身开始。</p>':'';
  const archiveLink=life?.ended?btn('回顾上一世','continue','text-link'):'';
  $('gameScene').innerHTML='<section class="cover"><div class="cover-inner">'+heroCopy+resumeLine+notes+'<div class="cover-actions">'+action+'</div><div class="cover-links">'+btn('今日同命','daily','text-link')+'<i></i>'+btn('导入存档','import','text-link')+(archiveLink?'<i></i>'+archiveLink:'')+'</div></div></section><section class="story-shelf" aria-labelledby="shelf-title"><div class="shelf-title"><h2 id="shelf-title">渡口的三件旧物</h2><span>四岁拾物 · 十二岁寻访 · 二十二岁回信</span></div><div class="story-tiles">'+routeList.map(([id,r])=>'<button class="story-tile" data-act="teaser:'+id+'"><span class="object-icon">'+inkIcon(id)+'</span><span><b>'+r.name+'</b><small>'+r.teaser+'</small></span></button>').join('')+'</div></section>';
}
function configure(mode){
  if(mode)coverMode=mode;
  const tabs=Object.entries(modes).map(([id,v])=>'<button type="button" class="mode-pick" data-mode="'+id+'" aria-pressed="'+(id===coverMode)+'">'+v[0]+'</button>').join('');
  const invited=invitation?'<div class="invite-box"><b>朋友的同命帖</b><p>同一组出身与世界，后续选择由你作主。</p>'+btn('接受同命帖','acceptInvite','btn btn-green')+'</div>':'';
  popup('择一卷命书',invited+'<div class="mode-picker" role="group" aria-label="人生模式">'+tabs+'</div><p class="mode-description" id="modeNote"></p><div id="customFields"><div class="field"><label for="playerName">江湖姓名（可留空）</label><input id="playerName" maxlength="12" placeholder="沈云舟" autocomplete="off"></div><div class="row"><div class="field"><label for="gender">性别</label><select id="gender"><option>男</option><option>女</option></select></div><div class="field"><label for="origin">出身</label><select id="origin">'+D.origins.map(o=>'<option value="'+o.id+'">'+o.name+'</option>').join('')+'</select></div></div><div class="field"><label for="region">故乡</label><select id="region">'+D.regions.map(r=>'<option value="'+r.id+'">'+r.name+'</option>').join('')+'</select></div></div>'+btn('启程入世','start','btn btn-primary btn-wide'));
  function modeChanged(id){
    if(!modes[id])return;
    coverMode=id;$('modeNote').textContent=modes[id][1];$('customFields').hidden=id!=='custom';
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===id)));
  }
  modeChanged(coverMode);document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>modeChanged(b.dataset.mode));
}
function routePreview(id){
  const r=Chronicle.routes[id];if(!r)return;
  popup(r.name,'<div class="letter-preview"><span class="object-icon">'+inkIcon(id)+'</span><h3>'+r.object+'</h3><p>'+r.opening+'</p><p>'+r.teaser+'</p></div><p class="note">新生到四岁可择一件旧物。途中你的决定，将改变最后收到的回信。</p>'+btn('合上旧物匣','dismiss','btn btn-wide'));
}
function storyPanel(s){
  const j=Chronicle.ensure(s),r=Chronicle.routes[j.route],step=j.record.length;
  const names=['拾物','寻访','回信'];
  const steps='<ol class="letter-steps">'+names.map((n,i)=>'<li class="'+(i<step?'marked':i===step?'current':'')+'"><span>'+n+'</span><small>'+(i<step?j.record[i].age+'岁':j.due[i]+'岁起')+'</small></li>').join('')+'</ol>';
  const last=j.record.at(-1);
  return '<section class="panel letter-panel"><div class="letter-heading"><div><small>山河来信</small><h3>'+(r?r.name:'渡口的三件旧物')+'</h3></div><button class="text-link" data-act="letters">翻阅手记</button></div>'+steps+'<p>'+(step===3?'你收到了「'+h(j.ending)+'」。':last?h(last.text):'渡口的摆渡人，替过客保管着三件旧物。')+'</p></section>';
}
function showLetters(s){
  const j=Chronicle.ensure(s),r=Chronicle.routes[j.route];
  const rows=j.record.map(x=>'<article class="journal-entry"><small>'+x.age+' 岁</small><h3>'+h(x.title)+'</h3><p>'+h(x.text)+'</p></article>').join('');
  popup('山河手记 · '+(r?r.name:'尚待启封'),(rows||'<p>摆渡人的蓝布包还没有打开。</p>')+(j.record.length<3?'<p class="note">'+(s.ended?'手记在此处停笔。':'下一章将于 '+j.due[j.record.length]+' 岁起出现。')+'</p>':''));
}
function responsePanel(){
  if(!lastResponse)return '';
  return '<div class="decision-result" role="status"><small>抉择回音</small><strong>'+h(lastResponse.title)+'</strong><p>'+h(lastResponse.text)+'</p>'+(lastResponse.delta?'<span>'+h(lastResponse.delta)+'</span>':'')+'</div>';
}
function resolveChoice(index){
  if(!life?.pending)return false;
  const pending=life.pending, before={...life.stats}, selected=pending.options[index];
  if(!selected||!E.choose(life,index))return false;
  const isLetter=pending.id==='letters',isMatch=pending.id==='spar';
  const log=life.log.slice().reverse().find(e=>e.age===life.age&&e.title===pending.title);
  const last=isLetter?life.journal.record.at(-1):null;
  const delta=Object.keys(D.keys).flatMap(k=>{
    const diff=Math.round((life.stats[k]-before[k])*10)/10;
    return diff?[D.keys[k]+(diff>0?' +':' ')+diff]:[];
  }).join(' · ');
  const resultText = isMatch ? (life.pending?.match.last || life.log.at(-1).text) : (log ? log.text.split('。')[0]+'。' : '这一笔已记入人生编年。');
  lastResponse={title:last?.title||selected.label,text:last?.text||resultText,delta};
  return true;
}
function setGamePane(which,showStart=false){
  if(!['journey','person','world'].includes(which))return;
  mobilePane=which;
  const grid=document.querySelector('.play-grid');
  if(grid)grid.dataset.pane=which;
  for(const button of $('lifeClock').querySelectorAll('[data-act^="pane:"]')){
    button.setAttribute('aria-pressed',String(button.dataset.act==='pane:'+which));
  }
  if(showStart&&grid)revealBelowClock(grid);
}
function updatePlaybackButtons(){
  const running=timer!==null, pending=!!life?.pending;
  $('clockAuto').textContent=running?'暂停':'自动推进';
  $('clockAuto').setAttribute('aria-pressed',String(running));
  $('clockAuto').disabled=pending&&!auto&&!running;
  $('clockYear').disabled=pending;
  $('clockNext').textContent=pending?'查看抉择':'下一事件';
  $('clockNext').title=pending?'返回当前事件，亲自选择':'推进到下一次需要选择的事件';
  $('clockSpeed').querySelector('b').textContent=speed+'×';
  $('clockSpeed').setAttribute('aria-label','倍速 '+speed+'×，点击切至 '+(speed===8?1:speed*2)+'×');
  $('autoChoice').checked=auto;
}
function syncClock(){
  const age=life.age, phase=age<6?'幼年':age<14?'童年':age<24?'少年':age<45?'壮年':age<65?'中年':'暮年';
  $('clockAge').textContent=age+' 岁';
  $('clockPhase').textContent=phase;
  $('lifeProgress').value=age;
  $('lifeProgress').setAttribute('aria-valuetext',age+'岁，'+phase+'，模拟上限105岁');
  updatePlaybackButtons();
  setGamePane(mobilePane);
}
function revealBelowClock(target){
  const clock=$('lifeClock');
  const pinnedHeight=clock.offsetHeight+(parseFloat(getComputedStyle(clock).top)||0);
  const rect=target.getBoundingClientRect();
  if(rect.top<pinnedHeight+8 || rect.bottom>window.innerHeight-12){
    const y=window.scrollY+rect.top-pinnedHeight-12;
    window.scrollTo({top:Math.max(0,y),behavior:'instant'});
  }
}
function revealDecision(){
  setGamePane('journey');
  const target=life?.pending?$('pendingEvent'):document.querySelector('.center-stack .decision-result');
  if(!target)return;
  revealBelowClock(target);
  if(life.pending)$('pendingTitle').focus({preventScroll:true});
}
function untilDecision(){
  if(!life||life.ended)return;
  stop();
  if(life.pending){revealDecision();return}
  lastResponse=null;
  const before=life.age;
  while(!life.ended&&!life.pending&&life.age<105)E.next(life);
  render();
  if(life.ended)window.scrollTo({top:0,behavior:'instant'});else revealDecision();
  toast('走过 '+(life.age-before)+' 年，停在'+(life.ended?'人生终卷':'下一次抉择')+'。');
}
function afterword(s){
  const j=Chronicle.ensure(s),r=Chronicle.routes[j.route];
  const line=j.record.at(-1);
  const ancestry=s.legacy?'<p>传灯谱 · 第 '+s.legacy.generation+' 卷。前卷 '+h(s.legacy.ancestors.at(-1).name)+' 留下了'+h(s.legacy.ancestors.at(-1).gift)+'。</p>':'';
  return '<section class="afterword"><small>山河手记</small><h3>'+h(j.ending||r?.name||'尚未启封的信')+'</h3><p>'+h(line?.text||'你走过的日子，也在这片江湖留下了一行字。')+'</p>'+ancestry+'</section>';
}
function sendoff(){
  if(!life?.ended)return;
  const gifts=Chronicle.gifts(life);
  popup('隔世传灯','<p>同一年，同一方山河，故乡将迎来另一个新生。天下的掌门、盟约和纷争延续。选一件遗泽，交给下一卷的主角。</p>'+gifts.map(g=>'<button class="choice" data-act="inherit:'+g.id+'" '+(g.enabled?'':'disabled')+'><div><b>'+g.name+'</b><small>'+h(g.detail)+(g.enabled?'':g.id==='purse'?' · 此生余银不足20两':' · 此生未得功法')+'</small></div></button>').join('')+'<p class="note">前一卷保存在往世录。历代可传给故乡后辈。</p>');
}
function lifeText(s){
  const j=Chronicle.ensure(s);
  const lines=['《江湖浮生录》 · '+String(s.name)+'的'+(s.ended?'一生':'江湖手记'),s.age+'岁 · '+E.origin(s).name+' · '+(s.ended?E.epitaph(s):E.rank(s))];
  if(j.record.length)lines.push(j.record.map(e=>e.age+'岁「'+e.title+'」').join('，')+'。');
  lines.push('游历 '+s.travelled.length+' 地，作出 '+s.choices+' 次抉择。');
  return lines.join('\n');
}
function sharePopup(s=life){
  if(!s)return;
  const hash=Chronicle.inviteHash(s.birth),onWeb=/^https?:$/.test(location.protocol);
  const base=onWeb?location.href.split(/[?#]/)[0]:'';
  const share=lifeText(s);
  let html='<div class="field"><label for="bioText">我的江湖小传</label><textarea id="bioText" rows="4" readonly>'+h(share)+'</textarea></div>'+btn('复制小传','copyBio','btn btn-green');
  if(hash&&onWeb)html+='<div class="field"><label for="inviteText">同命帖 · 同一出身与初始江湖</label><input id="inviteText" readonly value="'+h(base+hash)+'"></div>'+btn('复制同命帖','copyInvite','btn btn-primary')+'<p class="note">链接包含开局编号'+(s.birth.mode==='custom'?'及自择姓名、出身':'')+'。个人抉择和存档留在你的设备上。</p>';
  else if(hash)html+='<p class="note">在发布后的游戏网址中，可复制同命帖。</p>';
  else html+='<p class="note">本卷可分享小传。新版独立开局另有可复现出身的同命帖。</p>';
  popup('寄一封江湖帖',html);
}
async function copyField(id){
  const el=$(id);if(!el)return;
  const value=el.value;
  try{await navigator.clipboard.writeText(value);toast('已复制');}
  catch{el.focus();el.select();try{if(!document.execCommand('copy'))throw Error();toast('已复制');}catch{toast('内容已选中，可手动复制。');}}
}
function storageInfo(){
  popup('存档与作品说明','<h3>存档跟着浏览器走</h3><p>角色、抉择和往世录保存在本机当前网址的浏览器存储中。游戏不注册玩家账号。换设备、换网址或清理浏览器前，在游戏内选择「导出」保存 JSON 文件，到新设备后从首页「导入存档」接续。</p><h3>作品与声音</h3><p>本作采用架空世界、原创角色与规则驱动的剧情。封面山水为本作生成，环境音由浏览器即时合成，可在页顶开关。</p><h3>第三卷 · 山河有信</h3><p>加入三条来信、纸上问招、同命帖和隔世传灯。旧版角色的年龄、师承、财物与已作抉择随存档保留。首次打开旧存档后，会按当前年岁安排新的来信。</p>');
}
