const $=id=>document.getElementById(id);
const D=DATA,E=Engine,W=World;
const MAP_ART="<svg class=\"map-art\" preserveAspectRatio=\"none\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 450 350\"><defs><pattern id=\"p\" width=\"9\" height=\"9\" patternUnits=\"userSpaceOnUse\"><path d=\"M0 3L8 4M1 8L4 7\" stroke=\"#b6955c\" stroke-width=\".4\" opacity=\".5\"/></pattern></defs><rect width=\"450\" height=\"350\" fill=\"#ead7b1\"/><rect width=\"450\" height=\"350\" fill=\"url(#p)\"/><path d=\"M60 22L183 18L235 40L321 26L401 64L418 160L365 214L409 286L357 324L244 313L145 328L39 285L45 182L19 112Z\" fill=\"#dbca9c\" stroke=\"#9a8155\" stroke-width=\"1.4\"/><path d=\"M33 55L102 26L142 68L171 54L191 92L222 86L258 148L202 139L183 117L157 124L101 84L70 104Z\" fill=\"#ac9872\" opacity=\".7\"/><path d=\"M55 245L97 197L143 258L180 205L214 260L243 239L278 302L202 284L156 297Z\" fill=\"#b9a37c\"/><path d=\"M260 20C230 95 330 95 294 153S177 194 244 234 290 268 326 350\" fill=\"none\" stroke=\"#89938c\" stroke-width=\"7\" opacity=\".65\"/><path d=\"M133 64L218 151L316 93L353 222L230 276L100 222L133 64M218 151L100 222M218 151L230 276\" fill=\"none\" stroke=\"#ad7a42\" stroke-width=\"2\" stroke-dasharray=\"4 6\"/><g fill=\"#8d7d5e\" opacity=\".65\"><path d=\"M138 40l-12 22h24zM161 54l-12 22h24zM89 50l-12 22h24zM82 243l-12 22h24zM106 258l-12 22h24zM129 235l-12 22h24zM361 102l-12 22h24zM382 117l-12 22h24zM344 125l-12 22h24z\"/></g><g transform=\"translate(419 26)\" fill=\"#96703f\" stroke=\"#96703f\"><path d=\"M0-13L4 0L0 13L-4 0Z\"/><path d=\"M-13 0H13M0-17V17\" stroke-width=\"1\"/><text x=\"-3\" y=\"-19\" font-size=\"8\" stroke=\"none\">北</text></g></svg>";
const STORAGE='jianghu.v1.current',ARCHIVE='jianghu.v1.archive';
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const h=escapeHtml;
let life=null,archives=[],timer=null,auto=false,speed=1,rightTab='people',music=null,toastTimer;
function get(key,defaultValue){try{return JSON.parse(localStorage.getItem(key))??defaultValue}catch{return defaultValue}}
function put(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{toast('浏览器存储空间不足，请导出存档。');return false}}
const speedKey='jianghu.playback.speed';
const savedSpeed=get(speedKey,1);
if([1,2,4,8].includes(savedSpeed))speed=savedSpeed;
function storageText(){try{return localStorage.getItem(STORAGE)}catch{return undefined}}
function parseCurrent(raw){try{return raw?SaveFormat.read(JSON.parse(raw)):null}catch{return null}}
let lastStored=storageText(), storageWarning=false;
life=parseCurrent(lastStored);
let unreadableSave=!!lastStored&&!life;
function readArchives(){
 const saved=get(ARCHIVE,[]);
 return Array.isArray(saved)?saved.map(s=>SaveFormat.read(s)).filter(Boolean):[];
}
archives=readArchives();
function archiveCount(){$('archiveCount').textContent=archives.length?' · '+archives.length:''}
function receiveCurrent(raw){
 const inGame=!!document.querySelector('.play-grid,.end-card');
 stop();if(!$('modal').hidden)closePopup();
 life=parseCurrent(raw);lastStored=raw;unreadableSave=!!raw&&!life;
 lastResponse=null;storageWarning=false;mobilePane='journey';archives=readArchives();archiveCount();
 render(inGame&&life?undefined:'home',false);
 toast('已同步此浏览器其他页面的存档。');
}
function save(){
 let ok=true;
 if(life){
  const current=storageText();
  if(current!==undefined&&current!==lastStored){receiveCurrent(current);return false}
  ok=put(STORAGE,life);
  if(ok)lastStored=storageText();
  if(life.ended&&!archives.some(x=>x.id===life.id)){
   const latest=readArchives();
   if(latest.some(x=>x.id===life.id))archives=latest;
   else{
    const next=[JSON.parse(JSON.stringify(life)),...latest].slice(0,35);
    if(put(ARCHIVE,next))archives=next;else ok=false;
   }
  }
 }
 storageWarning=!ok;archiveCount();return ok;
}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2500);}
const btn=(label,act,cls='btn')=>'<button class="'+cls+'" data-act="'+act+'">'+label+'</button>';
const badge=(s,red=false)=>'<span class="badge'+(red?' red':'')+'">'+h(s)+'</span>';
const kv=(label,val)=>'<div class="kv"><span>'+label+'</span><b>'+val+'</b></div>';
const panel=(title,tag,inside,extra='')=>'<section class="panel '+extra+'"><div class="panel-title"><h3>'+title+'</h3><span>'+tag+'</span></div>'+inside+'</section>';
const metric=(label,val,unit='')=>'<div class="mini-stat"><small>'+label+'</small><b>'+h(val)+' <span>'+h(unit)+'</span></b></div>';
const money=v=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:1});
const bar=(label,val,cls='')=>'<div class="attribute"><div class="line"><span>'+label+'</span><b>'+h(val)+'</b></div><div class="bar '+cls+'"><i style="width:'+E.clamp(val)+'%"></i></div></div>';
function hero(){$('lifeClock').hidden=true;homeCover();if(unreadableSave)$('gameScene').insertAdjacentHTML('afterbegin','<div class="decision-result">原有存档暂时无法读取。可先保存原文件。 '+btn('下载原存档','recover','btn btn-sm')+'</div>');}
function entries(s,majorOnly=false){let arr=s.log.filter(e=>!majorOnly||e.type==='major').slice().reverse();return arr.length?arr.map(e=>'<div class="entry '+(e.type==='major'?'major':'')+'"><div class="age-tag">'+e.age+'岁<br><small>'+h(e.year)+'</small></div><div><div class="title">'+h(e.title)+'</div><div class="text">'+h(e.text)+'</div></div></div>').join(''):'<div class="empty">此卷尚未落笔。</div>'}
function map(s,large=false){return '<div class="map '+(large?'map-lg':'')+'">'+MAP_ART+D.regions.map(g=>'<button class="map-point '+(s&&s.region===g.id?'active':'')+'" style="left:'+g.x+'%;top:'+g.y+'%" data-act="region:'+g.id+'">'+g.name+'</button>').join('')+'</div>'}
function eventCard(s){const e=s.pending;if(!e)return '';
 return '<section class="event-card" id="pendingEvent" aria-labelledby="pendingTitle"><div class="row"><span class="eyebrow">命途抉择 · CHOICE '+(s.choices+1)+'</span><span style="text-align:right">'+badge('待抉择',true)+'</span></div><h2 id="pendingTitle" tabindex="-1">'+h(e.title)+'</h2><p>'+h(e.body)+'</p>'+e.options.map((o,i)=>'<button class="choice" data-act="choice:'+i+'" '+(o.req&&s.stats.money<o.req?'disabled':'')+'><span class="choice-letter">'+String.fromCharCode(65+i)+'</span><div><b>'+h(o.label)+'</b><small>'+h(o.hint)+(o.prob!==undefined?' · 成功率 '+Math.round(o.prob*100)+'%':'')+(o.req&&s.stats.money<o.req?' · 银两不足':'')+'</small></div></button>').join('')+'<div class="note">抉择改变机率和后果，却不会令命运每次都如愿。</div></section>';}
function play(){const s=life,st=s.stats,g=E.region(s),o=E.origin(s),j=E.job(s);
 let talents=bar('根骨',s.talent.bone,'gold')+bar('悟性',s.talent.insight,'gold')+bar('心性',s.talent.will,'gold')+bar('气运',s.talent.luck,'gold');
 let attrs=bar('健康',st.health,'red')+bar('心境',st.mood)+bar('人缘',st.relation)+bar('武力',st.martial)+bar('内力',st.inner)+bar('学识',st.learn)+bar('经商',st.trade)+bar('医术',st.medicine);
 let al=W.align(s),area=W.regionStats(s);let identity=kv('故乡',h(D.regions.find(x=>x.id===s.birthRegion)?.name||g.name))+kv('出身',h(o.name))+kv('职业',h(j?.name|| (s.flags.retired?'归隐':'暂无')))+kv('门派',h(s.sect||'无'))+kv('身份',h(s.role))+kv('境界',h(E.rank(s)))+(s.sect?kv('门派贡献',st.contribution)+kv('师门好感',s.favor[s.sect]||0):'')+'<div style="margin-top:10px">'+btn(s.sect?'辞别师门':'拜访门派','sectVisit','btn btn-outline btn-sm btn-wide')+'</div>'+(s.role==='掌门'?btn('掌门议事 · 经营宗门','govern','btn btn-primary btn-sm btn-wide'):'');
 let finances=kv('上年收入',money(s.lastLedger.income)+' 两')+kv('上年支出',money(s.lastLedger.expense)+' 两')+kv('收支结余','<span style="color:'+(s.lastLedger.income-s.lastLedger.expense>=0?'#6a7663':'#a32f29')+'">'+(s.lastLedger.income-s.lastLedger.expense>=0?'+':'')+money(s.lastLedger.income-s.lastLedger.expense)+' 两</span>')+kv('资产',s.flags.property?'产业一处':'无产业')+'<div class="field"><label for="expense">生活开销</label><select id="expense"><option value="frugal" '+(s.expenses==='frugal'?'selected':'')+'>俭朴 · 低开销</option><option value="normal" '+(s.expenses==='normal'?'selected':'')+'>平常 · 平衡开销</option><option value="comfort" '+(s.expenses==='comfort'?'selected':'')+'>宽裕 · 高开销</option></select></div><div class="row">'+btn('职业','career','btn btn-outline btn-sm')+btn('产业','property','btn btn-outline btn-sm')+'</div>';
 const options=D.focus.map(f=>'<button class="focus '+(s.focus===f.id?'active':'')+'" data-act="focus:'+f.id+'" '+(!E.focusAvailable(s).includes(f.id)||s.pending?'disabled':'')+'><b>'+f.icon+' · '+f.name+'</b><small>'+f.desc+'</small></button>').join('');
 const artSelector='<div class="art-select"><label for="artFocus">武学主修 · '+h(W.art(s.artFocus).name)+'</label><select id="artFocus" '+(s.age<6||s.pending?'disabled':'')+'>'+D.arts.map(a=>'<option value="'+a.id+'" '+(s.artFocus===a.id?'selected':'')+'>'+a.group+' · '+a.name+' ('+s.arts[a.id]+')</option>').join('')+'</select><p class="note">选择「研习武学」时主修专精增长，功法和师承会加快成长；医术重心提高医药专精。</p></div>';
 const guide=s.age<6?'幼时以休养和相伴为主。年满六岁，可选择自己的修习方向。':'每年专注一事，决定长期的成长曲线。你可以随时调整下一年的生活重心。';
 const people=s.people.slice().sort((a,b)=>(b.alive-a.alive)||(b.aff-a.aff)).map(p=>'<div class="person" style="opacity:'+(p.alive?1:.55)+'"><div class="avatar">'+h(p.name[0])+'</div><div><b>'+h(p.name)+'</b><small>'+h(p.type)+' · '+(p.alive?'情谊 '+p.aff:'已辞世')+'</small></div>'+badge(p.alive?(p.aff>=75?'亲近':p.aff>=45?'相识':'疏远'):'故人',!p.alive)+'</div>').join('');
 let details='<div class="subheading">十二项专精</div>'+D.arts.map(a=>bar(a.name,s.arts[a.id],a.id===s.artFocus?'gold':'')).join('')+'<div class="subheading">已习功法</div>'+(s.manuals.length?s.manuals.map(m=>'<div class="world-item"><b>《'+h(m)+'》</b><p>'+h(W.art(D.manualArts[m])?.name||'杂学')+'专精 · 习练加速</p></div>').join(''):'<p class="unseen">尚未习得任何功法。</p>');
 let worlds='<p class="note">已知势力 '+s.discovered.length+'/24 · '+s.worldEra.wars+' 场交战</p>'+btn('打开天下势力图谱','worldFactions','btn btn-outline btn-sm btn-wide')+D.sects.filter(t=>t.region===s.region&&s.discovered.includes(t.name)).map(t=>{let w=s.world[t.name];return '<div class="world-item"><b>'+h(t.name)+' '+badge(w.status,w.status==='战事未宁')+'</b><p>'+W.cat(t.type).name+' · 势力 '+w.power+'</p><div class="bar gold"><i style="width:'+w.power+'%"></i></div>'+btn('查看门派','faction:'+t.name,'btn btn-sm')+'</div>'}).join('');
 let sideTab='<div class="tabs">'+['people','manual','sects','achieve'].map((x,i)=>'<button class="tab '+(rightTab===x?'active':'')+'" data-act="tab:'+x+'">'+['人脉','武学','门派','印记'][i]+'</button>').join('')+'</div>';
 const marks=s.achievements.length?s.achievements.map(a=>'<div class="world-item"><b>✦ '+h(a)+'</b></div>').join(''):'<p class="unseen">你的故事才刚开始，人生印记将随着经历解锁。</p>';
 const side=sideTab+({people:people||'<div class="empty">暂无人脉</div>',manual:details,sects:worlds,achieve:marks}[rightTab]);
 const worldNews=s.worldNews.slice(0,4).map(n=>'<div class="world-item"><b class="subtle">'+n.age+'岁 · '+h(n.kind||'江湖风云')+'</b><p>'+h(n.text)+'</p></div>').join('')||'<p class="unseen">江湖风平浪静，诸派各自修行。</p>';
 const utilities=btn('分享','share','btn btn-sm')+btn('保存','save','btn btn-sm')+btn('导出','export','btn btn-sm')+btn('返回首页','home','btn btn-sm');
 const playerBanner='<section class="banner player-banner" aria-label="人物概况"><div><div class="year">'+h(E.year(s))+' · '+h(g.name)+'</div><h1>'+h(s.name)+' <small>'+h(s.gender)+'</small></h1><div class="detail">'+h(o.name)+' / '+h(s.sect?s.sect+' · '+s.role:j?.name||'无业无派')+' / '+h(E.rank(s))+'</div></div><div class="controls player-tools">'+utilities+'</div></section>';
 $('gameScene').innerHTML=playerBanner+'<div class="stats-strip">'+metric('剩余银两',money(st.money),'两')+metric('健康',st.health,'/100')+metric('江湖名望',st.repute,'/100')+metric('侠义',st.justice,'善恶倾向')+metric('秩序',st.order,al.order)+'</div><div class="play-grid" data-pane="'+mobilePane+'"><aside class="stack left-stack">'+panel('人物属性','ATTRIBUTES',attrs+'<div class="subheading">先天禀赋</div>'+talents)+panel('身世档案','IDENTITY',identity)+panel('侠道与秩序','ALIGNMENT',alignment(s)+kv('仇怨',st.enmity+'/100'))+panel('营生账簿','LEDGER',finances)+'</aside><div class="stack center-stack">'+responsePanel()+eventCard(s)+panel('来年所向','YEARLY FOCUS','<p class="unseen" style="padding-top:0">'+guide+'</p><div class="focus-grid">'+options+'</div>'+artSelector)+storyPanel(s)+panel('纸上问招','三局签会','<p class="unseen">以云、松、泉三签会友。年满十四岁，每年可赴会一次。</p><button class="btn btn-sm btn-wide" data-act="spar" '+(s.age<14||s.pending||s.flags.sparAge===s.age?'disabled':'')+'>'+ (s.age<14?'十四岁开放':s.flags.sparAge===s.age?'今年已赴会':'赴问招会')+'</button>')+panel('人生编年','CHRONICLE','<div class="timeline" id="timeline">'+entries(s)+'</div>')+'</div><aside class="stack right-stack">'+panel('山河江湖图','WORLD MAP',map(s)+'<p class="note">点击城镇查看详情，成年后可主动迁居。</p><div class="world-mini">'+kv('天下局势',badge(s.worldEra.phase,s.worldEra.phase!=='承平'))+kv('本地战事',area.wars+' 场')+kv('本地谋生系数',area.income.toFixed(2)+'×')+kv('本地风险系数',area.risk.toFixed(2)+'×')+'</div>'+btn('天下势力图谱','worldFactions','btn btn-green btn-sm btn-wide')+'<div class="subheading">近日风云</div>'+worldNews)+panel('江湖册','RELATIONSHIPS',side)+'</aside></div>';
 $('artFocus').onchange=()=>{s.artFocus=$('artFocus').value;save();render();toast('武学主修已调整')};$('expense').onchange=()=>{s.expenses=$('expense').value;save();toast('生活开销已调整')};
 document.querySelector('[data-act="career"]').disabled=s.age<14||!!s.pending;
 document.querySelector('[data-act="property"]').disabled=s.age<18||!!s.pending;document.querySelector('[data-act="sectVisit"]').disabled=s.age<14||!!s.pending||(!s.sect&&s.flags.admissionAge!==undefined&&s.age-s.flags.admissionAge<3);
}
function summary(s,embedded=false){W.upgrade(s);const st=s.stats,region=D.regions.find(x=>x.id===s.birthRegion);let people=s.people.filter(p=>p.type==='子女').length;let text='<section class="end-card"><div class="end-quote"><div class="eyebrow">THE LAST CHAPTER · 浮生终卷</div><h1>'+h(s.name)+' · '+s.age+'岁</h1><p>'+h(E.epitaph(s))+'<br>'+h(region?.name)+'生人 · '+h(E.origin(s).name)+' · '+h(s.reason)+'</p></div><div class="stats-strip">'+metric('一生岁月',s.age,'年')+metric('财富峰值',money(s.peak.money),'两')+metric('武力峰值',s.peak.martial,'/100')+metric('名望峰值',s.peak.repute,'/100')+metric('人生印记',s.achievements.length,'项')+'</div>'+afterword(s)+'<h2>属于你的一生</h2><p style="line-height:1.8;margin:12px 0;color:var(--muted)">这一生游历 '+s.travelled.length+' 方山河，做出 '+s.choices+' 次抉择，结识 '+s.people.length+' 位重要的人，育有 '+people+' 名子女。'+(s.manuals.length?'习得 '+s.manuals.length+' 部武学。':'')+'</p><div class="summary-alignment">'+alignment(s)+kv('一生师承',h(s.factionHistory.join(' · ')||s.sect||'独行散修'))+kv('最高专精',h(D.arts.slice().sort((a,b)=>s.arts[b.id]-s.arts[a.id])[0].name)+' '+Math.max(...Object.values(s.arts)))+'</div><div class="achievement-list">'+(s.achievements.length?s.achievements.map(a=>badge('✦ '+a)).join(''):badge('平凡亦有其光'))+'</div><div class="panel" style="text-align:left;margin-top:20px"><div class="panel-title"><h3>人生大事记</h3><span>MEMORIES</span></div><div class="timeline">'+entries(s,true)+'</div></div><p class="note">无论壮阔还是平凡，这都是独一无二的故事。</p>'+(embedded?'':'<div class="controls">'+btn('隔世传灯','sendoff','btn btn-primary')+btn('分享小传','share','btn')+btn('另起一卷','home','btn')+btn('导出此生','export','btn')+btn('往世录','archives','btn')+'</div>')+'</section>';return text}
function render(screen,persist=true){
 if(screen==='home'||!life){hero();return}
 $('lifeClock').hidden=life.ended;
 if(life.ended){stop();$('gameScene').innerHTML=summary(life)}
 else {play();syncClock();}
 if(persist)save();
 if(storageWarning)$('gameScene').insertAdjacentHTML('afterbegin','<div class="decision-result">浏览器未能保存本次进度。 '+btn('立即导出','export','btn btn-sm')+'</div>');
}
function stop(){
 if(timer){clearInterval(timer);timer=null}
 updatePlaybackButtons();
}
function advance(){
 if(!life||life.ended){stop();return}
 if(life.pending){
  if(!auto){stop();render();revealDecision();return}
  const i=E.autoChoice(life);
  if(i<0){stop();render();return}
  resolveChoice(i);
 }else{lastResponse=null;E.next(life)}
 const needsChoice=!!life.pending&&!auto;
 if(life.ended||needsChoice)stop();
 render();
 if(life?.ended)window.scrollTo({top:0,behavior:'instant'});
 else if(needsChoice)revealDecision();
}
function restartTimer(){
 if(timer)clearInterval(timer);
 timer=setInterval(advance,1000/speed);
 updatePlaybackButtons();
}
function popup(title,content){
 stop();if($('modal').hidden)modalOpener=document.activeElement;
 $('modalTitle').textContent=title;$('modalBody').innerHTML=content;$('modal').hidden=false;document.body.classList.add('dialog-open');
 $('modal').querySelector('.modal-box').scrollTop=0;$('closeModal').focus({preventScroll:true});
}
function closePopup(){
 $('modal').hidden=true;document.body.classList.remove('dialog-open');
 if(modalOpener?.isConnected)modalOpener.focus({preventScroll:true});else $('app').focus({preventScroll:true});modalOpener=null;
}
function archivesPopup(){popup('往世录 · 浮生旧卷',archives.length?'<p>共留存 '+archives.length+' 段人生（当前浏览器最多保存35卷）。</p>'+archives.map((a,i)=>'<div class="archive"><div><h3>'+h(a.name)+' · '+a.age+'岁</h3><p>'+h(E.epitaph(a))+' · '+h(E.origin(a).name)+' · '+h(a.reason)+'</p></div><div class="row">'+btn('回顾','archive:'+i,'btn btn-sm')+btn('分享','shareArchive:'+i,'btn btn-sm')+btn('导出','exportArchive:'+i,'btn btn-sm')+'</div></div>').join(''):'<div class="empty">尚无完整人生记录。开启你人生的第一卷。</div>');}
function helpPopup(){popup('游历指南 · 如何度过此生','<p>从「开启此生」入世。顶部的「下一事件」会走到下一次抉择并停下，想细看每一年，可点「过一年」。新生通常在四岁、十二岁、二十二岁收到三段相连的江湖旧事。</p><h3>一、从出生开始</h3><p>天命随机抽取地域和家境；自择可以自定义出生；逆命从流离孤儿开始。出生后拥有不同初始资源与先天禀赋。</p><h3>二、年度推进与关键抉择</h3><p>选择生活重心后，点顶部「过一年」。想连续游历，可开启「自动推进」，点击「倍速」在 1×、2×、4×、8× 间轮换。自动推进遇到抉择会暂停。勾选「旁观模式」后，系统会在自动推进时替你选择。事件的成功率由武学、属性、天赋与环境决定。选择失败时可能损失财物或健康。</p><h3>三、不同的人生路线</h3><table><tr><th>路线</th><th>关键成长方式</th><th>长期成就</th></tr><tr><td>武道</td><td>研习武学、拜师、比武、功法</td><td>境界、宗师、门派长老与掌门</td></tr><tr><td>经商</td><td>经营谋生、商路交易、置业</td><td>商路有成、富甲一方</td></tr><tr><td>书道</td><td>读书求学、高学识职业</td><td>教书先生、幕僚、学贯古今</td></tr><tr><td>医道</td><td>修习医术、加入青囊谷</td><td>医师、杏林妙手</td></tr><tr><td>人间</td><td>人脉、家庭、行善与休养</td><td>相守之约、薪火相传、白首安然</td></tr></table><h3>四、世界与经济</h3><p>收入取决于所处地域、健康、职业及相关技能；每年承担生活支出，置业可产生固定收益。主动迁居会消耗银两。门派会独立演变、结盟、交战，战事与经济影响区域收入和风险。江湖志可浏览二十四个势力，查看外交与具体门派。</p><h3>五、武学与侠道</h3><p>十二种专精独立成长；武力为综合战力。对应功法与师承使专精成长更快。侠义与秩序互不绑定：自由的仁义侠客、守序的利己官员都可以存在。掌门每年可主动执行一次议事，影响组织或外交。</p><h3>六、结局与存档</h3><p>健康、年龄、地域风险等共同影响寿命，不保证活到最高年龄。每次行动自动存档于本浏览器；可导出 JSON 备份并导入。当前版本无需联网调用AI，剧情由原创事件库和概率引擎生成。</p><h3>七、概率口径</h3><p>出生权重、成功率、死亡风险与属性增长均为游戏规则，不是实际历史、命理或医学预测。世界中不设唯一获胜条件。</p><h3>山河有信 · 新玩法</h3><p>十四岁可赴纸上问招，每年一次。每卷终章能将一项遗泽传给后来者，延续当时的江湖。今日同命按北京时间零点换卷，分享中的同命帖可让朋友重走同一个开局。</p>');}
function download(s){const blob=new Blob([JSON.stringify(s,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='江湖浮生录-'+s.name.replace(/[\\/:*?"<>|]/g,'_')+'-'+s.age+'岁.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('人生存档已导出');}
function enter(s){
 stop();life=s;unreadableSave=false;mobilePane='journey';lastResponse=null;auto=false;rightTab='people';
 if(!$('modal').hidden)closePopup();render();window.scrollTo(0,0);$('app').focus({preventScroll:true});
}
function canReplace(){
 if(life&&!life.ended)return window.confirm('这会替换正在进行的「'+life.name+'」一卷。需要保留它时，请先导出存档。现在开始？');
 return !unreadableSave||window.confirm('当前有一份无法读取的旧档。若需保留，请先下载原存档。继续替换？');
}
function importFile(){
 const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
 input.onchange=async()=>{
  const file=input.files?.[0];if(!file)return;
  try{
   if(file.size>2*1024*1024)throw Error('size');
   const candidate=SaveFormat.read(JSON.parse(await file.text()));if(!candidate)throw Error('invalid');
   if(!canReplace())return;enter(candidate);toast('已接续 '+life.name+' 的人生');
  }catch(e){toast(e.message==='size'?'文件超过 2 MB，请选择单卷 JSON 存档。':'无法读取这份存档，请选择从游戏导出的 JSON 文件。')}
 };input.click();
}
function start(mode=coverMode,invited=false){
 if(!canReplace())return;
 let config;
 if(invited&&invitation)config={...invitation};
 else if(mode==='daily')config={mode:'random',seed:Chronicle.dailySeed()};
 else if(mode==='custom')config={mode,name:$('playerName').value,gender:$('gender').value,origin:$('origin').value,region:$('region').value};
 else config={mode};
 const s=E.newLife(config);if(mode==='daily'&&!invited)s.daily=true;
 enter(s);toast('初临人世 · '+life.name);
}
function careerPopup(){if(!life||life.age<14||life.pending)return;const opts=D.jobs.map(j=>'<div class="archive"><div><h3>'+j.name+'</h3><p>'+j.desc+' · 需要 '+D.keys[j.skill]+' '+j.need+' · 基础收入 '+j.base+' 两</p></div><button class="btn btn-sm" data-act="job:'+j.id+'" '+(life.stats[j.skill]<j.need||life.job===j.id?'disabled':'')+'>'+(life.job===j.id?'当前':'择业')+'</button></div>').join('');popup('择业 · 自食其力','<p>选择合适的职业。成年后的职业变化可主动决定。</p>'+opts)}
function propertyPopup(){if(!life)return;popup('产业 · 安身立命','<p>拥有一处产业，每年增加 8 两收入。置办成本 180 两，适合拥有长期盈余时购置。</p>'+kv('现在银两',money(life.stats.money)+' 两')+kv('产业',life.flags.property?'已置办':'尚无')+'<button class="btn btn-primary btn-wide" data-act="buyProperty" '+(life.flags.property||life.stats.money<180||life.pending||life.age<18?'disabled':'')+'>置办产业 · 180 两</button>');}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-act]');if(!el||el.disabled)return;let [act,arg]=el.dataset.act.split(':');
 switch(act){
 case 'configure':configure();break;case 'quickStart':start('random');break;case 'acceptInvite':start('random',true);break;
 case 'daily':configure('daily');break;case 'teaser':routePreview(arg);break;case 'letters':if(life)showLetters(life);break;
 case 'share':sharePopup();break;case 'shareArchive':if(archives[+arg])sharePopup(archives[+arg]);break;case 'copyBio':copyField('bioText');break;case 'copyInvite':copyField('inviteText');break;
 case 'storageInfo':storageInfo();break;case 'dismiss':closePopup();break;case 'until':untilDecision();break;
 case 'sendoff':sendoff();break;case 'inherit':{const next=E.successor(life,arg);if(next)enter(next);break;}
 case 'spar':if(E.beginSpar(life)){stop();lastResponse=null;mobilePane='journey';render();revealDecision()}break;
 case 'pane':setGamePane(arg,true);break;
 case 'recover':{try{const raw=localStorage.getItem(STORAGE);if(raw){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.href=url;a.download='江湖浮生录-原存档.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}}catch{toast('目前无法访问浏览器存储。')}break;}
 case 'start':start();break;case 'continue':render();break;case 'home':stop();render('home');window.scrollTo(0,0);break;case 'help':helpPopup();break;case 'world':worldPopup();break;case 'worldFactions':worldPopup('factions');break;case 'worldEvents':worldPopup('events');break;case 'worldMap':worldPopup('map');break;case 'faction':factionPopup(arg);break;case 'admit':if(life&&!life.ended&&!life.pending&&!life.sect&&life.age>=14&&(life.flags.admissionAge===undefined||life.age-life.flags.admissionAge>=3)){let e=E.admission(life,arg);if(e){life.pending=e;closePopup();render();revealDecision()}}break;case 'govern':governPopup();break;case 'policy':{let target=$('diplomacyTarget')?.value;let res=W.govern(life,arg,target);toast(res.message);if(res.ok){E.mark(life,'掌门议事',res.message,'major');save();render();governPopup()};break;}case 'archives':archivesPopup();break;case 'archive':{let a=archives[+arg];if(a)popup('往世 · '+a.name,summary(a,true));break}case 'exportArchive':if(archives[+arg])download(archives[+arg]);break;
 case 'save':if(save())toast('此生已保存');break;case 'export':if(life)download(life);break;case 'import':importFile();break;
 case 'next':
  if(life&&!life.ended&&!life.pending){stop();advance();if(life.pending&&auto)revealDecision()}
  break;
 case 'auto':
  if(timer)stop();else if(life&&!life.ended&&(!life.pending||auto))restartTimer();
  break;
 case 'speed':
  speed=speed===8?1:speed*2;
  try{localStorage.setItem(speedKey,JSON.stringify(speed))}catch{}
  if(timer)restartTimer();else updatePlaybackButtons();
  break;
 case 'focus':if(life&&!life.pending&&E.focusAvailable(life).includes(arg)){life.focus=arg;save();render()}break;
 case 'choice':
  if(resolveChoice(+arg)){
   render();
   if(life.ended)window.scrollTo({top:0,behavior:'instant'});
   else{revealDecision();if(!life.pending)$('clockNext').focus({preventScroll:true})}
  }
  break;
 case 'tab':rightTab=arg;render();break;case 'region':regionPopup(arg);break;case 'travel':if(life&&!life.pending&&life.region!==arg&&life.age>=16&&life.stats.money>=12){E.stat(life,'money',-12);E.action(life,'travel',arg);E.milestones(life);closePopup();render();toast('已启程迁居')}break;
 case 'sectVisit':if(life&&!life.pending&&life.age>=14){stop();if(life.sect){popup('辞别师门','<p>离开门派将清空门派贡献、损失5点名望。已经习得的功法不受影响；3年后可以再拜访门派。</p>'+btn('确认离开','leaveSect','btn btn-primary btn-wide'))}else if(life.flags.admissionAge===undefined||life.age-life.flags.admissionAge>=3){life.pending=E.admission(life);render();revealDecision()}}break;case 'leaveSect':if(life?.sect&&!life.pending){E.action(life,'leaveSect');closePopup();render()}break;case 'career':careerPopup();break;case 'job':{let j=D.jobs.find(x=>x.id===arg);if(life&&!life.pending&&life.age>=14&&j&&life.stats[j.skill]>=j.need){E.action(life,'job',arg);closePopup();render();toast('职业已改变')}break}
 case 'property':propertyPopup();break;case 'buyProperty':if(life&&!life.pending&&!life.flags.property&&life.age>=18&&life.stats.money>=180){E.stat(life,'money',-180);E.action(life,'property');closePopup();render();toast('置办产业成功')}break;
 }
});
$('navWorld').onclick=()=>worldPopup('map');$('navArchives').onclick=archivesPopup;$('navHelp').onclick=helpPopup;$('closeModal').onclick=closePopup;$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closePopup()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').hidden)closePopup();});
function toggleSound(){if(music){clearInterval(music.timer);music.ctx.close();music=null;$('sound').style.color='';toast('环境音已关闭');return}try{const ctx=new(window.AudioContext||window.webkitAudioContext)();let notes=[196,220,261.63,293.66,329.63,392,440];let n=0;const playNote=()=>{let o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=notes[[0,2,4,3,2,5,4,1][n++%8]];g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(.045,ctx.currentTime+.05);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+1.6);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+1.7)};playNote();music={ctx,timer:setInterval(playNote,1900)};$('sound').style.color='#e5b86e';toast('原创五声音阶环境音已开启')}catch{toast('当前浏览器不支持环境音')}}
$('autoChoice').onchange=()=>{
 auto=$('autoChoice').checked;
 if(!auto&&life?.pending){stop();revealDecision()}
 updatePlaybackButtons();toast(auto?'旁观已开启，自动推进时会代为选择。':'旁观已关闭，由你决定。');
};
$('sound').onclick=()=>{toggleSound();$('sound').setAttribute('aria-pressed',String(!!music))};
window.addEventListener('storage',e=>{
 if(e.key===STORAGE||e.key===null){const raw=storageText();if(raw!==undefined&&raw!==lastStored)receiveCurrent(raw)}
 if(e.key===ARCHIVE||e.key===null){archives=readArchives();archiveCount()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){stop();render()}});
document.addEventListener('keydown',e=>{
 if(e.key!=='Tab'||$('modal').hidden)return;
 const nodes=[...$('modal').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')].filter(el=>el.getClientRects().length);
 const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
});
window.addEventListener('hashchange',()=>{const next=Chronicle.readInvite(location.hash,D);if(next){invitation=next;stop();hero();configure()}});
$('archiveCount').textContent=archives.length?' · '+archives.length:'';hero();
