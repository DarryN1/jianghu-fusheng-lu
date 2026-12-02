/* Pure deterministic simulation. No external service or player data transmission. */
const Engine=(()=>{
 const D=typeof DATA!=='undefined'?DATA:require('./data.js');
 const W=typeof World!=='undefined'?World:require('./world.js');
 const C=typeof Chronicle!=='undefined'?Chronicle:require('./chronicle.js');
 const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,v))||0;
 const r=(s)=>{s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296};
 const rand=(s,min,max)=>Math.floor(r(s)*(max-min+1))+min;
 const pick=(s,a)=>a[Math.floor(r(s)*a.length)];
 const weighted=(s,a)=>{let p=r(s)*a.reduce((t,i)=>t+i.weight,0);return a.find(x=>(p-=x.weight)<0)||a[a.length-1]};
 const chance=(s,p)=>r(s)<clamp(p,0,1);
 const region=s=>D.regions.find(x=>x.id===s.region);
 const origin=s=>D.origins.find(x=>x.id===s.origin);
 const job=s=>D.jobs.find(x=>x.id===s.job);
 const sect=s=>D.sects.find(x=>x.name===s.sect);
 const rank=s=>D.ranks.filter(x=>s.stats.martial>=x[0]).at(-1)[1];
 const name=(s,surname)=>{let n;for(let i=0;i<12;i++){n=(surname||pick(s,D.names))+pick(s,D.given);if(n!==s.name&&!(s.people||[]).some(p=>p.name===n)&&!Object.values(s.world||{}).some(w=>w.leader===n||(w.people||[]).some(p=>p.name===n)))return n;}return n+'之';};
 const year=s=> (s.worldEra?.reign||'景和')+(s.worldEra?.reignStart==null?s.birthYear+s.age:s.age-s.worldEra.reignStart+1)+'年';
 const mark=(s,title,text,type='normal')=>{s.log.push({age:s.age,year:year(s),title,text,type});s.log=s.log.slice(-500)};
 const stat=(s,k,v)=>{if(k==='money'){s.stats.money=Math.round((s.stats.money+v)*10)/10;return}
 if(k==='justice'||k==='order'){s.stats[k]=clamp(Math.round(s.stats[k]+v),-100,100);return}
 s.stats[k]=clamp(Math.round((s.stats[k]||0)+v),0,k==='contribution'?999:100)};
 const apply=(s,obj)=>{Object.entries(obj||{}).forEach(([k,v])=>stat(s,k,v));};
 const rel=(s,type,n,aff=60)=>{const p={id:'p'+(++s.counter),type,name:n||name(s),aff,alive:true,met:s.age};s.people.push(p);return p;};
 const person=(s,type)=>s.people.find(p=>p.type===type&&p.alive);
 const living=(s,t)=>s.people.filter(p=>p.type===t&&p.alive);
 const addManual=(s,m)=>{if(!s.manuals.includes(m)){s.manuals.push(m);W.learned(s,m);mark(s,'得授武学','习得《'+m+'》。','major');}};
 const achieve=(s,a)=>{if(!s.achievements.includes(a)){s.achievements.push(a);mark(s,'人生印记',a,'major')}};
 function newLife(config={}){
  const seed = Number.isInteger(config.seed) ? config.seed >>> 0 : Math.floor(Math.random() * 4294967296);
  const s={version:1,seed,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),age:0,birthYear:12,mode:config.mode||'random',birthRegion:'',region:'',origin:'',gender:'',name:'',stats:{},talent:{},people:[],counter:0,manuals:[],log:[],achievements:[],sect:null,job:null,role:'无门无派',focus:'health',flags:{},world:{},worldNews:[],pending:null,ended:false,reason:'',expenses:'normal',lastLedger:{income:0,expense:0},peak:{money:0,martial:0,repute:0},travelled:[],note:'',choices:0};
  let o=config.mode==='custom'?(D.origins.find(x=>x.id===config.origin)||weighted(s,D.origins)):config.mode==='hard'?D.origins.find(x=>x.id==='orphan'):weighted(s,D.origins);
  let g=config.mode==='custom'?(D.regions.find(x=>x.id===config.region)||weighted(s,D.regions)):weighted(s,D.regions);
  s.origin=o.id;s.region=s.birthRegion=g.id;s.travelled=[g.id];s.gender=config.gender&&config.mode==='custom'?config.gender:pick(s,['男','女']);s.name=(config.name&&config.mode==='custom'?String(config.name).trim().slice(0,12):'')||name(s);
  s.talent={bone:rand(s,28,94),insight:rand(s,25,95),will:rand(s,25,92),luck:rand(s,18,96)};s.stats={health:o.health,mood:rand(s,53,77),martial:o.martial,inner:Math.round(o.martial/2),learn:o.learn,trade:o.trade,medicine:0,relation:38,repute:0,justice:0,enmity:0,contribution:0,money:Math.round(o.money*g.wealth)};
  s.peak={money:s.stats.money,martial:s.stats.martial,repute:0}; 
  D.sects.forEach(t=>s.world[t.name]={power:rand(s,40,85),leader:name(s),age:rand(s,38,62),status:'安定'});
  if(o.id==='martial')s.manuals.push('归元吐纳诀');if(o.id==='orphan')rel(s,'养育人',name(s),65);else{rel(s,'父亲',name(s,s.name[0]),75);rel(s,'母亲',name(s),80)}
  mark(s,'初临人世','你出生于'+g.name+' · '+o.name+'。'+o.desc,'major');
  s.edition=3;
  s.birth={seed, mode:config.mode==='hard'?'hard':config.mode==='custom'?'custom':'random'};
  if (s.birth.mode==='custom') Object.assign(s.birth,{origin:o.id, region:g.id, gender:s.gender, name:(config.name || '').trim().slice(0,12)});
  C.ensure(s);
  return W.upgrade(s);
 }
 function event(id,title,body,options){return {id,title,body,options}}
 // Choices are serialized plain data, so a saved decision survives reload.
 function opt(label,hint,effect={},config={}){return {label,hint,effect,...config}}
 const focusAvailable=s=>s.age<6?['health','social']:s.age<12?['health','social','learn','martial','medicine','trade']:D.focus.map(x=>x.id);
 const focusGrowth=s=>{
  const a=s.age,st=s.stats,t=s.talent,g=region(s),focus=focusAvailable(s).includes(s.focus)?s.focus:'health';
  let out={},growth=(tal)=>Math.max(1,Math.round((2+tal/36)*(a<12?.55:a>65?.65:1)));
  switch(focus){
   case 'martial': {let boost=1+(s.sect?.30:0)+Math.min(s.manuals.length*.1,.4);out={martial:Math.max(1,Math.round(growth(t.bone)*boost*(1-st.martial/125))),inner:Math.max(1,Math.round(growth(t.insight)*boost*(1-st.inner/135))),health:-1,mood:1};if(a>=15&&chance(s,.035+st.martial/1500)) {out.health=-9;mark(s,'行功不慎','修炼太急，伤了经络。','major')}if(s.sect){out.contribution=5;if(st.martial>=40)out.repute=1;}break;}
   case 'learn':out={learn:growth(t.insight),mood:1};break;
   case 'trade':out={trade:growth(t.insight),money:a>=14?Math.round((3+st.trade/10)*g.trade):0,mood:-1};break;
   case 'medicine':out={medicine:growth(t.insight),health:2};break;
   case 'social':out={relation:4,mood:4};s.people.filter(p=>p.alive).forEach(p=>p.aff=clamp(p.aff+2));break;
   default:out={health:5,mood:3};
  }
  if(s.sect&&['learn','medicine','social','trade'].includes(focus)){out.contribution=3;let specialty={learn:'learn',medicine:'medicine',social:'relation',trade:'trade'}[focus];if(sect(s)?.skill===specialty){out.contribution=5;if(st[specialty]>=40)out.repute=1;}}if(a<6){out.martial=0;out.inner=0;out.learn=1;out.trade=0;out.medicine=0;}
  apply(s,out);if(a>=6){let extra=W.training(s,focus);apply(s,extra)}
 };
 function updateWorld(s){
  W.update(s);const g=region(s);
  if(chance(s,.19)){let t=pick(s,['商路开通，往来商旅增多。','邻郡水患，灾民渐多。','各方议定商约，市井渐趋安稳。','新任地方官减轻税负。','粮价波动，各家开始储粮。','边关告急，镖路行旅戒备。']);W.news(s,g.name+'：'+t,'民生');s.flags.worldShock=t;s.flags.shockUntil=s.age+2;}
 }
 function news(s,t){W.news(s,t)}
 function economy(s){
  let a=s.age,st=s.stats,g=region(s),j=job(s),income=0,expense=0;
  if(a<14){income=rand(s,2,5);expense=rand(s,2,5)}
  else{
   if(!j&&a<65)income=Math.round(6+st.trade*.10);else if(j&&a<70)income=Math.round((j.base+st[j.skill]*.25)*g.wealth*(j.id==='merchant'?g.trade:1)*(st.health<35?.55:1)*(a>=60?.75:1));
   else income=Math.round(Math.max(1,st.money*.008));
   if(s.flags.property)income+=8;
   if(s.sect&&a<66){let w=s.world[s.sect];income+=Math.round(Math.min(14,Math.floor(st.contribution/15)+2)*(w.economy/70+.25));}
   const area=W.regionStats(s);income=Math.round(income*area.income);
   if(s.flags.worldShock&&s.flags.shockUntil>=a){if(s.flags.worldShock.includes('水患')||s.flags.worldShock.includes('告急'))income=Math.round(income*.75);if(s.flags.worldShock.includes('商路')&&j?.id==='merchant')income=Math.round(income*1.15);}
   const family=living(s,'子女').filter(x=>a-x.met<16).length+(person(s,'伴侣')?1:0);
   const cost=s.expenses==='frugal'?7:s.expenses==='comfort'?19:11;
   expense=Math.round((cost+family*3)*(g.wealth*.6+.4)+(s.focus==='martial'?3:0)+(st.health<30?5:0));
   if(s.expenses==='frugal')stat(s,'mood',-1);
   if(s.expenses==='comfort'){stat(s,'mood',3);stat(s,'health',1);}
  }
  s.lastLedger={income,expense};stat(s,'money',income-expense);
  if(st.money<0){stat(s,'health',-1);stat(s,'mood',-3);if(st.money<-120){st.money=-120;mark(s,'债务沉重','债务累及生计，暂以劳作偿还部分欠款。');}}
 }
 function ageRelations(s){
  for(const p of s.people){if(!p.alive)continue;
   if(p.type==='父亲'||p.type==='母亲'||p.type==='养育人'){
    if(s.age>33&&chance(s,Math.min(.20,(s.age-32)*.0045))){p.alive=false;mark(s,'亲人辞世',p.name+'离开了人世。那些年相伴的记忆仍在。','major');stat(s,'mood',-Math.round(11-s.talent.will*.05));continue}
   }
   if(p.type==='伴侣'&&s.age>57&&chance(s,(s.age-55)*.004)){p.alive=false;mark(s,'相伴多年',p.name+'先你而去。','major');stat(s,'mood',-Math.round(17-s.talent.will*.06));}
   if(p.type==='友人'&&s.age>64&&chance(s,.02)){p.alive=false;mark(s,'故友远去',p.name+'辞世。');stat(s,'mood',-4);}
   if(s.focus==='social')p.aff=clamp(p.aff+1);else if(chance(s,.20))p.aff=clamp(p.aff-1);
  }
 }
 function next(s){
  if(s.ended||s.pending)return false;
  W.upgrade(s);s.age++;focusGrowth(s);updateWorld(s);economy(s);ageRelations(s);
  if(s.age>40)stat(s,'health',-Math.max(1,Math.floor((s.age-35)/15)));
  if(s.stats.mood<25)stat(s,'health',-1);
  if(s.age>=14&&s.job&&job(s)?.id==='escort'&&chance(s,.065*region(s).danger*W.regionStats(s).risk)){stat(s,'health',-rand(s,3,12));mark(s,'镖途受伤','路遇强人，护下货物，自己亦受了伤。','major');}
  if(s.age>=16&&s.job==='soldier'&&chance(s,.025+W.regionStats(s).pressure/650)){stat(s,'health',-Math.max(2,rand(s,4,13)-Math.floor(s.arts.body/20)));mark(s,'边军征调','军情紧迫，守关时负伤。','major');stat(s,'order',3)}
  if(s.age>=14&&s.job==='doctor'&&chance(s,.5))stat(s,'repute',1);
  if(s.age>=14&&s.job==='hero')stat(s,'repute',1);
  if(s.age>20&&chance(s,.045*region(s).danger)){stat(s,'health',-rand(s,3,12));mark(s,'偶染疾病','调养之后仍觉身子疲乏。');}
  if(s.age>=12&&rank(s)!==s.flags.lastRank){s.flags.lastRank=rank(s);if(s.stats.martial>=10)mark(s,'武学进境','武学达到「'+rank(s)+'」。','major');}
  const mortality=(s.age<5?.0018:s.age<35?.001:s.age<55?.003:s.age<70?.012:s.age<85?.045:s.age<96?.13:.27)*region(s).danger*W.regionStats(s).risk*(s.stats.health<20?4:s.stats.health<40?1.9:s.stats.health>80?.65:1);
  if(s.stats.health<=0||s.age>=105||chance(s,mortality)){finish(s,s.stats.health<=0?'积伤沉疴':s.age<40?'命途无常':s.age<62?'病中长眠':'寿终正寝');return true;}
  const e=selectEvent(s);if(e){s.pending=e;}else{let p=pick(s,D.smallEvents);mark(s,p[0],p[1]);}
  if(s.age===6||s.age===18||s.age===40||s.age===60||s.age===80)mark(s,'岁月为记','已走过'+s.age+'个春秋。','major');
  milestones(s);return true;
 }
 function milestones(s){
  let st=s.stats;
  for(const a of D.arts){if(s.arts[a.id]>=85)achieve(s,a.name+'大家');}
  if(st.order>=65&&st.justice>=35)achieve(s,'济世守道');if(st.order<=-65&&st.justice>=35)achieve(s,'逍遥侠影');if(s.discovered.length===D.sects.length)achieve(s,'遍访隐门');
  s.peak.money=Math.max(s.peak.money,st.money);s.peak.martial=Math.max(s.peak.martial,st.martial);s.peak.repute=Math.max(s.peak.repute,st.repute);
  if(st.martial>=70)achieve(s,'武林高手');if(st.martial>=92)achieve(s,'一代宗师');if(st.learn>=80)achieve(s,'学贯古今');if(st.trade>=75&&st.money>=250)achieve(s,'商路有成');if(st.money>=1000)achieve(s,'富甲一方');if(st.medicine>=70)achieve(s,'杏林妙手');if(st.justice>=50)achieve(s,'侠义远扬');if(st.repute>=80)achieve(s,'名满天下');if(s.travelled.length===D.regions.length)achieve(s,'踏遍山河');if(s.age>=85)achieve(s,'寿逾耄耋');if(s.people.some(p=>p.type==='子女')&&s.age>=60)achieve(s,'薪火相传');
  if(s.sect){if(st.contribution>=95&&Math.max(st.martial,st.learn,st.medicine,st.trade,st.relation)>=52&&s.role!=='掌门'&&s.role!=='长老'){s.role='长老';mark(s,'门中晋升','你获推举为'+s.sect+'长老。','major');}
  else if(st.contribution>=35&&s.role==='外门弟子'){s.role='内门弟子';mark(s,'门中晋升','你获准成为内门弟子。','major');}}
 }
 function selectEvent(s){
  const a=s.age,st=s.stats,g=region(s),f=s.flags;
  if(a===6)return event('school','初识世事','村中先生开设蒙学，亲人问你想学些什么。',[
    opt('随先生读书','学识 +9 · 学费 3 两',{learn:9,money:-3,mood:2}),
    opt('随长辈习武','武力 +6 · 健康 +3',{martial:6,health:3,inner:2}),
    opt('学习手艺','经商 +8 · 获得零用',{trade:8,money:3}),
    opt('采药识草木','医术 +8 · 健康 +2',{medicine:8,health:2})]);
  if(a===9)return event('injured','林间陌客','山径一侧，一名受伤的旅人倚在树旁。你该如何是好？',[
   opt('将旅人扶回家中','侠义 +8；可能获得一段师徒缘',{justice:8,mood:2,money:-2},{action:'saveTraveler'}),
   opt('去村里求援','侠义 +5 · 行事稳妥',{justice:5,relation:3}),
   opt('远远绕行','避免风险，没有额外收益',{mood:0})]);
  if(a===13)return event('youth','少年志向','你不再是懵懂孩童，往后的岁月该如何渡过？',[
   opt('习武行侠','武力 +5 · 从此专注武学',{martial:5},{action:'focus',arg:'martial'}),
   opt('读书明理','学识 +5 · 从此专注读书',{learn:5},{action:'focus',arg:'learn'}),
   opt('谋生济家','经商 +5 · 从此专注经营',{trade:5},{action:'focus',arg:'trade'}),
   opt('修医济世','医术 +5 · 从此专注医术',{medicine:5},{action:'focus',arg:'medicine'})]);
  if(a===16||a===24&&!s.job||a===30&&!s.job)return occupation(s);
  if((a===18||a===27||a===38)&&!s.sect&&(f.admissionAge===undefined||a-f.admissionAge>=3))return admission(s);
  const letter=C.eventFor(s,D);if(letter)return letter;
  if(f.traveler&&a>=24&&!f.travelerReturned){return event('return','故人叩门','年少时救助的旅人竟来寻你。他'+(f.travelerMentor?'仍记得你曾相救，愿赠你旧日修行心得。':'托人带来谢礼，愿为你引荐一位朋友。'),[
    opt('坦然接下谢意','名望 +7 · 得武学或银两',{repute:7},{action:'travelerReturn'}),
    opt('请他帮助乡亲','侠义 +12 · 人缘 +4',{justice:12,relation:4},{action:'travelerDecline'})]);}
  if(a>=21&&a<=48&&!person(s,'伴侣')&&(a===23||chance(s,.11))){let n=name(s);return event('marriage','月下相逢','你与'+n+'数次相逢，颇为投缘。若愿意，你们可以结为伴侣。',[
   opt('携手同行','可能缔结姻缘 · 银两 -8 · 心境 +6',{money:-8,mood:6},{action:'marry',arg:n,prob:clamp(.40+st.relation*.005,.40,.95),fail:{mood:-3}}),
   opt('以友相待','人缘 +5 · 保持自由',{relation:5},{action:'friend',arg:n}),
   opt('婉言相拒','不改变生活方向',{})]);}
  if(a>=24&&a<=43&&person(s,'伴侣')&&living(s,'子女').length<3&&chance(s,.16))return event('child','家中添丁','伴侣与你商量，希望家中迎来新的生命。',[
   opt('悉心养育新的家人','家庭增添子女 · 开支增加',{money:-9,mood:7,relation:3},{action:'child'}),
   opt('暂缓计划','保留当下的生活',{mood:1})]);
  if(a>=30&&a<=65&&s.sect&&s.role==='长老'&&st.contribution>=145&&st.repute>=30&&!f.leaderOffer){
   return event('lead','执掌门庭','门中诸人欲推举你执掌门庭。此后不仅是武学，更须承担众人的生计。',[
    opt('接受掌门之位','名望 +12 · 门派影响提升',{repute:12},{action:'leader'}),
    opt('专注于自身修行','心境 +6',{mood:6},{action:'leaderDecline'})]);
  }
  if(a>=35&&a<=70&&st.money>=180&&!f.property&&chance(s,.22))return event('house','置办产业','云游商人介绍一处可出租的产业。需投入一百八十两，每年可获八两收入。',[
   opt('买下产业','银两 -180 · 每年固定收益',{money:-180},{action:'property',req:180}),opt('保留储蓄','不承担投资支出',{})]);
  if(a>=58&&st.martial+st.learn+st.trade+st.medicine>=100&&!f.disciple&&chance(s,.22))return event('disciple','传灯授业','年轻人慕名来访，愿承你一技之长。不论你走的是武道、书道还是商道，都能传下心得。',[
   opt('收为弟子','名望 +7 · 获得人生印记',{repute:7,mood:4},{action:'disciple'}),opt('赠书相别','侠义 +5',{justice:5})]);
  if(a===65&&!f.retired)return event('retire','归隐与否','鬓角已白。你仍可以继续谋生行走，或将往后的日子留给自己。',[
   opt('归隐田园','停止职业收入 · 健康 +5',{health:5,mood:8},{action:'retire'}),opt('继续行走','依然在江湖中度过余生',{mood:2})]);
  if(a>=15&&f.enemy&&!f.enemyResolved&&a>=f.enemyAge+6&&chance(s,.22))return event('vendetta','旧怨重来','数年前与你结怨的旧人再次现身。',[
   opt('坦诚道歉并和解','破财消怨 · 侠义 +4',{money:-8,enmity:-15,justice:4},{action:'resolveEnemy'}),
   opt('正面应战','胜则名望增长，败则受伤',{repute:10,enmity:-8},{action:'resolveEnemy',prob:combat(s,35),fail:{health:-15,enmity:5}}),
   opt('避其锋芒','仇怨 -3 · 暂不纠缠',{enmity:-3,mood:-2})]);
  if(a>=17&&s.investigation&&a>=s.investigation.age+2)return expanded(s,'caseReturn');
  if(a>=16&&a<=72&&s.sect&&a-(f.lastFactionDuty||0)>=4&&chance(s,.18))return expanded(s,'factionDuty');
  if(a>=17&&a<=65&&W.regionStats(s).pressure>=35&&chance(s,.15))return expanded(s,'warVillage');
  if(a>=4&&chance(s,a<14?.30:.58)){
   let pool=[];
   if(a<14)pool.push('festival','skill','illness','friend','book','lost');
   else pool.push('festival','skill','illness','friend','book','lost','robber','trade','aid','duel','travel','career','household','rumor','treat','mentor','crisis','law','vow','npc','research','grain','debate','tournament','customs','clan','hiddenRumor','spirit');
   if(a>=17&&!s.investigation)pool.push('caseStart','caseStart');if(s.sect)pool.push('factionDuty','factionDiplomacy');if(st.learn>=30)pool.push('caseStart','debate');
   if(s.sect&&a<65)pool.push('sectTask','sectTask');
   if(person(s,'伴侣'))pool.push('family','family');
   if(st.martial>=25)pool.push('manual','duel','manual');
   if(st.money<15)pool.push('poverty','poverty');
   if(a>=55)pool.push('memory','treat');
   let id=pick(s,pool);return expanded(s,id)||generic(s,id);
  }return null;
 }
 const combat=(s,d)=>clamp(.40+(s.stats.martial*.88+s.stats.inner*.29+s.talent.bone*.12+s.stats.health*.12+W.bonus(s)-d*1.35)/100,.08,.94);
 function occupation(s){
  const opts=D.jobs.filter(j=>s.stats[j.skill]>=j.need).map(j=>opt(j.name,j.desc+' · 基础年收入 '+j.base+' 两',{}, {action:'job',arg:j.id}));
  return event('career','择一营生','世事渐近，你可以选择适合当下能力的职业。资格越高，所得与风险皆不同。',[...opts,opt('暂不定业','以短工与零散收入度日',{})]);
 }
 function admission(s,target){
  W.upgrade(s);
  let t=target?W.faction(target):null;
  if(t&&(!s.discovered.includes(t.name)||t.region!==s.region))return null;
  const candidates=(t?[t]:W.local(s)).filter(x=>s.discovered.includes(x.name));
  const opts=candidates.map(x=>{let info=W.admissionInfo(s,x);return opt('拜入'+x.name,x.style+' · '+W.cat(x.type).name+' · 预期 '+D.keys[x.skill]+' '+x.need+'（当前 '+info.value+'） · 需 5 两',{money:-5},{action:'join',arg:x.name,prob:info.p,fail:{money:-2,mood:-4},req:5})});
  return event('admission',t?t.name+' · 投帖拜师':'江湖招徒 · 择一师门',t?t.desc+' 通过考核可学本门专精。':'各方势力在'+region(s).name+'开门迎客。不同门派看重的能力、理念与资源各不相同。',[...opts,opt('独自修行','继续散修，心境 +3',{mood:3,order:-3}),opt('留在当地谋生','经商 +4 · 银两 +5',{trade:4,money:5})]);
 }
 function gdesc(t){return t.name+'以'+t.style+'闻名，讲究'+t.value+'。'}
 function expanded(s,id){
  const a=s.age,st=s.stats,g=region(s),f=s.flags,local=W.local(s).filter(t=>s.discovered.includes(t.name));
  switch(id){
   case 'law':return event(id,'街巷断是非','一桩交易争执到了公堂。律法与人情未必一致，有人求你作证。',[opt('如实作证','秩序 +12 · 侠义 +6 · 名望 +2',{order:12,justice:6,repute:2}),opt('私下调停','自由 +5 · 人缘 +7',{order:-5,relation:7,justice:3}),opt('明哲保身','保持沉默 · 心境 -1',{mood:-1})]);
   case 'vow':return event(id,'门规与本心','故人有难，而昔日承诺要求你袖手旁观。如何取舍？',[opt('履行承诺，另寻帮助','秩序 +10 · 侠义 +4',{order:10,justice:4,relation:2}),opt('打破旧约，亲自援手','自由 +12 · 侠义 +8 · 仇怨 +3',{order:-12,justice:8,enmity:3}),opt('置身事外','保全自身 · 侠义 -3',{justice:-3,mood:-1})]);
   case 'npc':{let t=pick(s,local),p=pick(s,s.world[t.name].people);return event(id,'江湖照面',t.name+'的'+p.role+p.name+'正在'+g.name+'游历，一场偶遇或许会成为漫长因缘。',[opt('以礼相交','人缘 +6 · 势力好感 +10',{relation:6},{action:'npcMeet',arg:t.name+'|'+p.name}),opt('请教'+t.style,'学识 +3 · '+t.style+'专精增长',{learn:3},{action:'artLearn',arg:t.art}),opt('各走各路','不添新关系',{})]);}
   case 'research':{let a=W.art(s.artFocus)||D.arts[0];return event(id,'武谱异同','一位前辈指出你精研的'+a.name+'已有独到之处，但兼修过多也会分散心力。',[opt('潜心钻研本路','本门专精 +7 · 内力 +2',{inner:2},{action:'artLearn',arg:a.id}),opt('研习异路','随机武学专精 +5 · 学识 +4',{learn:4},{action:'artLearn',arg:pick(s,D.arts.filter(x=>x.id!==a.id)).id}),opt('搁置残卷，调养自身','健康 +6 · 心境 +4',{health:6,mood:4})]);}
   case 'grain':return event(id,'谷价风波','连年丰歉不同，粮商商议囤粮。你的选择会影响生活，也影响乡里的名声。',[opt('平价出粮','银两 -10 · 侠义 +9 · 名望 +4',{money:-10,justice:9,repute:4},{req:10}),opt('随行情行商','成功获利，失手赔钱',{money:18,trade:4},{prob:clamp(.30+st.trade*.006,.3,.89),req:12,fail:{money:-12}}),opt('囤积牟利','银两 +24 · 侠义 -12 · 仇怨 +4',{money:24,justice:-12,enmity:4})]);
   case 'debate':return event(id,'坐论天下','书院中有人争辩：侠应服从律法，还是应追随自己的本心？',[opt('守法方可安民','秩序 +12 · 学识 +5',{order:12,learn:5}),opt('侠在自由，不拘一格','自由 +12 · 学识 +5',{order:-12,learn:5}),opt('先明辨善恶，再问规矩','侠义 +7 · 心境 +4',{justice:7,mood:4})]);
   case 'tournament':{let t=pick(s,local);let p=pick(s,s.world[t.name].people);return event(id,'诸派论武',t.name+'设下公开擂台。'+p.name+'愿以武会友。',[opt('堂堂正正赴约','武力、专精、名望；失利受伤',{martial:3,repute:10,order:3},{prob:combat(s,p.skill),action:'artLearn',arg:s.artFocus,fail:{health:-Math.max(4,12-Math.floor(s.arts.body/15)),martial:1,mood:-2}}),opt('观战与评议','学识 +4 · 武力 +1',{learn:4,martial:1}),opt('探问武林局势','人缘 +5',{relation:5},{action:'npcMeet',arg:t.name+'|'+p.name})]);}
   case 'customs':return event(id,'关隘盘查','远地来客经过关隘，守关者索要手续，有人邀你绕道逃避检查。',[opt('依规补办文牒','秩序 +8 · 银两 -4',{order:8,money:-4}),opt('按自己的路走','自由 +8，轻功影响脱险',{order:-8,mood:3},{prob:clamp(.48+s.arts.light*.005,.48,.93),fail:{health:-6,money:-6,order:-4}}),opt('劝守关者通融','人缘影响结果',{relation:3,justice:3},{prob:clamp(.35+st.relation*.006,.35,.92),fail:{mood:-3}})]);
   case 'clan':return event(id,'家门长短','族中商议田产分配。你可以照顾弱亲，也可以维护旧规或独立谋生。',[opt('照顾困难族亲','侠义 +8 · 银两 -6 · 人缘 +4',{justice:8,money:-6,relation:4}),opt('遵循族规','秩序 +8 · 家族人缘 +4',{order:8,relation:4}),opt('不参与家门争夺','自由 +7 · 心境 +3',{order:-7,mood:3})]);
   case 'hiddenRumor':{let ts=D.sects.filter(t=>t.hidden&&!s.discovered.includes(t.name));if(!ts.length)return generic(s,'rumor');let t=pick(s,ts);return event(id,'深山旧闻','江湖传闻，'+D.regions.find(r=>r.id===t.region).name+'另有隐世宗门。可借一幅残图寻得线索。',[opt('追索线索','成功发现隐门；失败损失银两',{learn:3},{action:'discover',arg:t.name,prob:clamp(.28+s.talent.luck*.005+s.stats.learn*.001,.28,.88),fail:{money:-5,mood:-2}}),opt('吟诗静听','心境 +4',{mood:4})]);}
   case 'spirit':return event(id,'静夜悟道','夜深风雨止息，内观自身，才懂武学未必在于争胜。',[opt('调息悟心','心法专精提升 · 内力 +3',{inner:3,mood:3},{action:'artLearn',arg:'spirit'}),opt('以技证道','内功专精提升 · 武力 +2',{martial:2},{action:'artLearn',arg:'inner'}),opt('卸下争胜之念','健康 +5 · 心境 +6',{health:5,mood:6})]);
   case 'caseStart':{if(s.investigation)return generic(s,'book');let t=pick(s,local);return event(id,'失踪的书信','有人发现一封无主书信，牵涉'+t.name+'一桩旧日不明的账目。是否追查？',[opt('调查书信来历','两年后可能揭开真相 · 学识 +3',{learn:3},{action:'investigate',arg:t.name}),opt('将线索交给公门','秩序 +7 · 侠义 +3',{order:7,justice:3}),opt('给送信人指条路','人缘 +3',{relation:3})]);}
   case 'caseReturn':{let t=s.investigation.faction;return event(id,'旧信终有回声','两年前调查的书信有了眉目。有人想掩盖账目，有人盼你主持公道。',[opt('公开查明的证据','名望 +13，成功获尊重；失败惹来仇怨',{repute:13,justice:9,order:5},{prob:clamp(.32+st.learn*.005+s.arts.secret*.002,.32,.94),action:'caseResolve',arg:'truth',fail:{enmity:8,mood:-5},onFail:'caseClose'}),opt('促双方私下和解','势力好感提升 · 人缘 +8',{relation:8,order:-4},{action:'caseResolve',arg:'peace'}),opt('收下谢礼，不再追究','银两 +22 · 侠义 -8',{money:22,justice:-8},{action:'caseResolve',arg:'profit'})]);}
   case 'factionDuty':{if(!s.sect)return generic(s,'mentor');let t=W.faction(s.sect),w=s.world[s.sect];return event(id,'门中议事 · '+s.sect,'门庭'+w.status+'。师长请众人分担事务，选择将影响个人与组织。',[opt('整训同门','贡献 +15 · 门派武学 +5',{contribution:15,repute:3},{action:'factionWork',arg:'martial'}),opt('筹办商路','贡献 +12 · 门派经济 +6',{contribution:12,trade:3},{action:'factionWork',arg:'economy'}),opt('调和内部纷争','贡献 +10 · 稳定 +7 · 侠义 +4',{contribution:10,justice:4,relation:3},{action:'factionWork',arg:'stability'}),opt('专注自身事务','拒绝差遣 · 贡献 -3',{contribution:-3,order:-4},{action:'dutyDone'})]);}
   case 'factionDiplomacy':{if(!s.sect)return generic(s,'trade');let t=pick(s,D.sects.filter(t=>t.name!==s.sect&&s.discovered.includes(t.name)));let status=W.relationship(s,s.sect,t.name);return event(id,'两派交涉',s.sect+'与'+t.name+'目前为「'+status+'」。师门希望你出面。',[opt('从中斡旋','双方关系 +14 · 侠义 +5',{justice:5,relation:4,contribution:7},{action:'diplomacy',arg:t.name}),opt('严守本门立场','双方关系 -8 · 贡献 +9',{order:5,contribution:9},{action:'diplomacyHard',arg:t.name}),opt('不涉纷争','保持现状 · 自由 +3',{order:-3})]);}
   case 'warVillage':return event(id,'乡野烽烟',g.name+'因江湖争端人心惶惶，粮价上涨，商旅减少。一群流民来到近郊。',[opt('组织救济','侠义 +12 · 名望 +5 · 银两 -8',{justice:12,repute:5,money:-8},{req:8}),opt('护送商旅避险','成功获酬，失败负伤',{money:16,repute:4},{prob:combat(s,40),fail:{health:-10,money:-5}}),opt('暂居安全处','健康 +3 · 心境 +1',{health:3,mood:1})]);
  }return null;
 }
 function generic(s,id){
  let st=s.stats,g=region(s),a=s.age;
  switch(id){
   case 'festival':return event(id,'灯市长街','灯会人潮涌动。有人邀你同行，你愿如何度过今夜？',[opt('与亲友共赏灯会','人缘 +6 · 心境 +5',{relation:6,mood:5,money:-2}),opt('在家读书习艺','学识 +4',{learn:4}),opt('支个小摊','可能小赚一笔',{money:7,trade:3},{prob:.7,fail:{money:-2}})]);
   case 'skill':return event(id,'静中有得','一位老者道，你近日所学尚有可进之处。',[opt('潜心请教武艺','武力 +4 · 内力 +3',{martial:4,inner:3}),opt('问询世间学问','学识 +6',{learn:6}),opt('求识草木药性','医术 +6',{medicine:6})]);
   case 'illness':return event(id,'风寒来袭','连日阴雨，你感到身子乏力，须作打算。',[opt('请大夫诊治','支付 5 两，健康 +8',{money:-5,health:8},{req:5}),opt('在家安静休养','健康 +4 · 心境 +2',{health:4,mood:2}),opt('继续忙碌','可能使病情加重',{money:3},{prob:.55,fail:{health:-9}})]);
   case 'friend':{let n=name(s);return event(id,'萍水相逢','新认识的'+n+'与你聊得投机。',[opt('结为知己','新增一位友人 · 人缘 +5',{relation:5},{action:'friend',arg:n}),opt('礼貌辞别','无进一步关系',{})]);}
   case 'book':return event(id,'旧卷藏于坊间','书摊有一本旧书，边角泛黄，内容却颇为不凡。',[opt('买下研读','银两 -4 · 学识 +7',{money:-4,learn:7},{req:4}),opt('与摊主讨教','学识 +3 · 人缘 +2',{learn:3,relation:2}),opt('不作停留','不消耗银两',{})]);
   case 'lost':return event(id,'失物与拾得','你拾到一小袋银两，旁边似有失主寻觅。',[opt('物归原主','侠义 +8 · 名望 +2',{justice:8,repute:2}),opt('留下半数','银两 +5 · 侠义 -4',{money:5,justice:-4}),opt('据为己有','银两 +10 · 仇怨可能增加',{money:10,justice:-8,enmity:4},{action:'enemy'})]);
   case 'robber':return event(id,'狭路相逢','山道上几人拦路索财。',[opt('凭本事脱身','可能胜出，败则受伤',{repute:5,money:4},{prob:combat(s,36),fail:{health:-12,money:-8,enmity:4}}),opt('破财避祸','银两 -7 · 安全离开',{money:-7}),opt('借地势绕道','走险路，成功安全脱身',{mood:2},{prob:.75,fail:{health:-5}})]);
   case 'trade':return event(id,'货行机会','有人提出一桩生意：收购本地货品，转卖外地。',[opt('投入二十两','赚取 18 两，失败损失 20 两',{money:18,trade:3},{req:20,prob:clamp(.36+st.trade*.006,.35,.87),fail:{money:-20,trade:2}}),opt('小本试做','赚取 5 两，失败损失 3 两',{money:5,trade:2},{req:3,prob:.72,fail:{money:-3}}),opt('不参与','不承担商业风险',{})]);
   case 'aid':return event(id,'乡里有难','邻家失去生计，请你出手相助。',[opt('资助十两','侠义 +12 · 人缘 +6',{money:-10,justice:12,relation:6},{req:10}),opt('帮忙做工','侠义 +7 · 健康 -2',{justice:7,health:-2}),opt('婉拒','保存自身资源',{justice:-2})]);
   case 'duel':return event(id,'切磋武艺','一名武者邀你较量，以武会友。',[opt('欣然赴约','胜则武艺与名望提升，败则受伤',{martial:4,repute:9,inner:2},{prob:combat(s,rand(s,26,58)),fail:{martial:1,health:-7,mood:-2}}),opt('请对方指点','武艺 +2 · 人缘 +3',{martial:2,relation:3}),opt('礼貌推辞','避免争斗',{mood:1})]);
   case 'travel':{let target=pick(s,D.regions.filter(x=>x.id!==s.region));return event(id,'远行之邀','商队将赴'+target.name+'。'+target.desc,[opt('随队迁居','花费 8 两 · 改变地域环境',{money:-8},{action:'travel',arg:target.id,req:8}),opt('留在此地','维持既有生活',{mood:1})]);}
   case 'career':return occupation(s);
   case 'household':return event(id,'家中旧物','家中一件旧物损坏，修或换只有你能拿主意。',[opt('修缮旧物','银两 -3 · 经商 +2',{money:-3,trade:2}),opt('换一件新的','银两 -8 · 心境 +5',{money:-8,mood:5},{req:8}),opt('将就使用','节省开支 · 心境 -2',{mood:-2})]);
   case 'rumor':return event(id,'江湖传闻','茶客谈起传言，称某地有失落的武学手札。真假难辨。',[opt('前去寻访','有机会得功法，失败损耗银两',{money:-4},{action:'manual',prob:clamp(.18+s.talent.luck*.005,.20,.75),fail:{money:-6,health:-3}}),opt('听过便罢','学识 +1',{learn:1})]);
   case 'treat':return event(id,'山中药师','药师愿为你诊脉调养，也肯讲解药理。',[opt('支付诊金调养','银两 -8 · 健康 +14',{money:-8,health:14},{req:8}),opt('交换行医经验','医术 +5 · 健康 +3',{medicine:5,health:3}),opt('辞别药师','保持原状',{})]);
   case 'mentor':return event(id,'前辈一席话','江湖前辈见你诚心求学，愿指点一二。',[opt('拜请指教','获得师承 · 学识与武力提升',{martial:5,learn:3,inner:3},{action:'mentor'}),opt('询问游历见闻','学识 +6 · 人缘 +4',{learn:6,relation:4})]);
   case 'crisis':return event(id,'风雨生变','地方灾情波及商贸，街坊纷纷准备度过难关。',[opt('组织乡邻互助','侠义 +10 · 人缘 +5',{justice:10,relation:5,money:-3}),opt('储粮自保','银两 -6 · 健康 +3',{money:-6,health:3}),opt('继续照常经营','或有收入，或有损失',{money:12},{prob:.42,fail:{money:-8,mood:-3}})]);
   case 'sectTask':return event(id,'师门差遣',s.sect+'交付一件门中事务。',[opt('负责巡守','贡献 +14 · 名望 +5，失手可能受伤',{contribution:14,repute:5},{prob:combat(s,24),fail:{health:-7,contribution:3}}),opt('打理门中账目','贡献 +9 · 经商 +4',{contribution:9,trade:4}),opt('援助同门','贡献 +8 · 人缘 +5',{contribution:8,relation:5})]);
   case 'family':return event(id,'一家灯火','家人希望有更多相伴时光。',[opt('陪家人过几日','心境 +8 · 家人关系提升',{mood:8,relation:3},{action:'family'}),opt('继续忙于事务','银两 +5 · 家人关系下降',{money:5,mood:-2},{action:'neglect'}),opt('带家人出游','银两 -6 · 心境 +9',{money:-6,mood:9},{req:6,action:'family'})]);
   case 'manual':return event(id,'武学残篇','机缘之下，一位藏书人让你看见一本稀少武谱。',[opt('借阅参悟','可能掌握新功法',{inner:4,martial:3},{action:'manual',prob:clamp(.28+s.talent.insight*.007,.3,.94),fail:{learn:2,mood:-2}}),opt('以银换书','银两 -18 · 得一本功法',{money:-18},{req:18,action:'manual'}),opt('婉拒','不承担风险',{})]);
   case 'poverty':return event(id,'生计艰难','家中余钱不多，未来数月的日子需筹划。',[opt('勤做零工','银两 +10 · 健康 -3',{money:10,health:-3,trade:2}),opt('向朋友求助','可能得 15 两借助',{money:15,relation:-3},{prob:clamp(.25+st.relation*.006,.25,.85),fail:{mood:-3}}),opt('缩减开支','心境 -2 · 设为俭朴开销',{mood:-2},{action:'frugal'})]);
   case 'memory':return event(id,'旧景犹在','重走当年的小路，曾经的人与事涌上心头。',[opt('写下往事','心境 +6 · 学识 +3',{mood:6,learn:3}),opt('探访故友','人缘 +6 · 心境 +4',{relation:6,mood:4},{action:'family'}),opt('静坐片刻','健康 +4',{health:4})]);
  }
 }
 function choose(s,index){
  if(!s.pending||s.ended)return false;W.upgrade(s);
  const e=s.pending,o=e.options[index];if(!o||o.req&&s.stats.money<o.req)return false;
  if(e.id==='spar')return playSparRound(s,index);
  if(e.id==='admission')s.flags.admissionAge=s.age;const success=o.prob===undefined||chance(s,o.prob);
  const effects=success?o.effect:o.fail;
  s.pending=null;s.choices++;
  apply(s,effects);
  let result=success?'你选择了「'+o.label+'」。':'你选择了「'+o.label+'」，但结果未如所愿。';
  let changes=Object.entries(effects||{}).filter(x=>x[1]).map(([k,v])=>(D.keys[k]||k)+(v>0?' +':' ')+v).join(' · ');
  mark(s,e.title,result+(changes?' '+changes:''),'major');
  if(success)action(s,o.action,o.arg);else if(o.onFail)action(s,o.onFail,o.arg);
  if(e.id==='letters'&&s.journal.record.length){
   const entry=s.journal.record.at(-1);mark(s,entry.title,entry.text,'major');
  }
  if(e.id==='factionDuty')s.flags.lastFactionDuty=s.age;
  milestones(s);
  if(s.stats.health<=0)finish(s,'积伤沉疴');
  return true;
 }
 function action(s,id,arg){
  let f=s.flags,st=s.stats;
  switch(id){
   case 'letter':C.resolve(s,arg);break;
   case 'focus':s.focus=arg;break;
   case 'saveTraveler':f.traveler=true;f.travelerMentor=chance(s,.48+s.talent.luck/300);if(f.travelerMentor){rel(s,'师父',name(s),78);addManual(s,'归元吐纳诀');stat(s,'martial',3);}break;
   case 'travelerReturn':f.travelerReturned=true;if(f.travelerMentor)addManual(s,'流云步');else{stat(s,'money',25);rel(s,'友人',name(s));}break;
   case 'travelerDecline':f.travelerReturned=true;break;
   case 'job':s.job=arg;s.flags.retired=false;mark(s,'新营生','成为'+job(s).name+'。','major');break;
   case 'join':if(!W.faction(arg)||s.sect)break;s.sect=arg;s.role='外门弟子';st.contribution=0;s.artFocus=sect(s).art;W.adjustFavor(s,arg,12);if(!s.factionHistory.includes(arg))s.factionHistory.push(arg);addManual(s,sect(s).manual);rel(s,'师父',s.world[arg].leader,65);mark(s,'初入师门','拜入'+arg+'，主修'+W.art(s.artFocus).name+'。','major');break;
   case 'friend':rel(s,'友人',arg||undefined);break;
   case 'marry':rel(s,'伴侣',arg||name(s),77);achieve(s,'相守之约');break;
   case 'child':rel(s,'子女',name(s,s.name[0]),83);break;
   case 'leader':s.role='掌门';f.leaderOffer=true;s.world[s.sect].leader=s.name;s.world[s.sect].age=s.age;s.world[s.sect].power=clamp(s.world[s.sect].power+10);achieve(s,'执掌一方');break;
   case 'leaderDecline':f.leaderOffer=true;break;
   case 'leaveSect':W.adjustFavor(s,s.sect,-10);stat(s,'order',-3);if(s.role==='掌门'){let w=s.world[s.sect];w.leader=name(s);w.age=rand(s,35,55);w.status='新任掌门';}mark(s,'辞别师门','离开'+s.sect+'，从此自行游历。','major');s.sect=null;s.role='无门无派';st.contribution=0;st.repute=clamp(st.repute-5);f.leaderOffer=false;f.admissionAge=s.age;break;
   case 'property':f.property=true;achieve(s,'置业安家');break;
   case 'disciple':f.disciple=true;rel(s,'弟子');achieve(s,'传薪授业');break;
   case 'retire':s.job=null;f.retired=true;s.focus='health';break;
   case 'enemy':f.enemy=true;f.enemyAge=s.age;f.enemyResolved=false;rel(s,'仇家',name(s),10);break;
   case 'resolveEnemy':f.enemyResolved=true;living(s,'仇家').forEach(p=>p.aff=clamp(p.aff+25));break;
   case 'travel':s.region=arg;if(!s.travelled.includes(arg))s.travelled.push(arg);mark(s,'迁居', '你来到'+region(s).name+'。','major');break;
   case 'manual':{let available=D.manuals.filter(m=>!s.manuals.includes(m));if(available.length)addManual(s,pick(s,available));else{stat(s,'inner',3);mark(s,'温故知新','再读旧谱，对内功有了新的领悟。');}break;}
   case 'mentor':rel(s,'师父');break;
   case 'family':s.people.filter(p=>p.alive&&p.type!=='仇家').forEach(p=>p.aff=clamp(p.aff+6));break;
   case 'neglect':s.people.filter(p=>p.alive&&['伴侣','子女','父亲','母亲'].includes(p.type)).forEach(p=>p.aff=clamp(p.aff-8));break;
   case 'npcMeet':{let [t,n]=arg.split('|');if(!s.people.some(p=>p.name===n&&p.alive))rel(s,'江湖知交',n,68);else s.people.find(p=>p.name===n&&p.alive).aff=clamp(s.people.find(p=>p.name===n&&p.alive).aff+6);W.adjustFavor(s,t,10);break;}
   case 'artLearn':W.level(s,arg,7);mark(s,'武学心得',W.art(arg).name+'精进。');break;
   case 'discover':if(!s.discovered.includes(arg)){s.discovered.push(arg);W.news(s,'你寻访到'+arg+'的线索。','奇遇');mark(s,'隐门初现','你得知'+arg+'所在。','major')}break;
   case 'investigate':s.investigation={age:s.age,faction:arg};mark(s,'悬案未明','你将继续追查旧信。','major');break;
   case 'caseResolve':if(s.investigation){let t=s.investigation.faction;W.adjustFavor(s,t,arg==='profit'? -4:12);if(arg==='truth')achieve(s,'明辨疑案');s.investigation=null;}break;
   case 'caseClose':s.investigation=null;break;
   case 'factionWork':if(s.sect){let w=s.world[s.sect];w[arg]=clamp(w[arg]+(arg==='stability'?7:arg==='economy'?6:5));w.power=W.score(w);W.adjustFavor(s,s.sect,5);W.news(s,s.name+'为'+s.sect+'办理门中事务。','宗门')}break;
   case 'dutyDone':break;
   case 'diplomacy':if(s.sect)W.changeRelation(s,s.sect,arg,14);break;
   case 'diplomacyHard':if(s.sect)W.changeRelation(s,s.sect,arg,-8);break;
   case 'frugal':s.expenses='frugal';break;
  }
 }
 // A paper tournament uses abstract counters, with progress serialized in the event.
 const signs=['云','松','泉'];
 const beats=[1,2,0];
 function sparRound(s, card){
  const opponent=rand(s,0,2), other=(opponent+rand(s,1,2))%3;
  const shown=chance(s,.5)?[opponent,other]:[other,opponent];
  return {...event('spar','纸上问招 · 第'+(card.round+1)+'局',
   (card.last?card.last+' ':'')+'对方捻着「'+signs[shown[0]]+'」与「'+signs[shown[1]]+'」两枚签，暗中选定了一枚。云胜松，松胜泉，泉胜云。三局合计，胜局较多者赢。',
   signs.map(x=>opt('出「'+x+'」签','与对方同签算和局',{}))),
   match:{...card,opponent}};
 }
 function beginSpar(s){
  if(!s||s.ended||s.pending||s.age<14||s.flags.sparAge===s.age)return false;
  s.flags.sparAge=s.age;s.pending=sparRound(s,{round:0,win:0,lose:0,last:''});return true;
 }
 function playSparRound(s,index){
  const m=s.pending.match;
  if(!m||!Number.isInteger(index)||index<0||index>2)return false;
  const tied=index===m.opponent, won=beats[index]===m.opponent;
  const card={round:m.round+1,win:m.win+(won?1:0),lose:m.lose+(!won&&!tied?1:0),last:'你出'+signs[index]+'，对方出'+signs[m.opponent]+'，此局'+(tied?'和':won?'胜':'负')+'。'};
  s.choices++;
  if(card.round<3){s.pending=sparRound(s,card);return true}
  s.pending=null;
  const result=card.win>card.lose?'胜':card.win===card.lose?'和':'负';
  apply(s,result==='胜'?{repute:3,martial:2}:result==='和'?{mood:2,martial:1}:{martial:1});
  mark(s,'纸上问招 · '+result,card.last+' 共 '+card.win+' 胜、'+card.lose+' 负、'+(3-card.win-card.lose)+' 和。'+(result==='胜'?'名望 +3，武力 +2。':result==='和'?'心境 +2，武力 +1。':'武力 +1。'),'major');
  milestones(s);return true;
 }
 function successor(previous,gift,seed){
  if(!previous?.ended)return null;
  const token=C.gifts(previous).find(g=>g.id===gift&&g.enabled);
  if(!token)return null;
  const s=newLife({mode:'custom',region:previous.region,seed});
  s.mode='inherit';s.birth=null;
  s.birthYear=previous.worldEra.reignStart==null?previous.birthYear+previous.age:previous.age-previous.worldEra.reignStart+1;
  s.world=JSON.parse(JSON.stringify(previous.world));
  s.diplomacy=JSON.parse(JSON.stringify(previous.diplomacy));
  s.worldEra={...previous.worldEra,reignStart:null,history:[]};
  if(previous.sect&&previous.role==='掌门'&&s.world[previous.sect].leader===previous.name){
   const w=s.world[previous.sect],next=w.people.slice().sort((a,b)=>b.skill-a.skill)[0];
   w.leader=next.name;w.age=next.age;w.people=w.people.filter(p=>p.name!==next.name);
   w.people.push({name:name(s),role:'后起弟子',age:18,skill:35,loyalty:68,moral:0,order:0});w.status='新任掌门';
  }
  const gen=(previous.legacy?.generation||1)+1;
  s.legacy={generation:gen,ancestors:[...(previous.legacy?.ancestors||[]),{name:previous.name,age:previous.age,gift:token.name}].slice(-12)};
  s.log=[];s.worldNews=[];
  mark(s,'初临人世','你出生于'+region(s).name+' · '+origin(s).name+'。'+origin(s).desc,'major');
  if(gift==='book')addManual(s,previous.manuals[0]);
  else apply(s,gift==='word'?{relation:5}:{money:20});
  mark(s,'隔世传灯',previous.name+'的故事传到家中，留下'+token.name+'。这是传灯谱中的第'+gen+'卷。','major');
  W.news(s,'旧世的盟约与纷争延续至今，'+previous.name+'的故事已传到下一代。','传承');
  milestones(s);return s;
 }
 function finish(s,reason){s.ended=true;s.reason=reason;s.pending=null;mark(s,'浮生终章','享年 '+s.age+' 岁，'+reason+'。','major');if(s.age>=80)achieve(s,'白首安然');}
 function epitaph(s){const t=s.stats;if(s.age<15)return '未及展开的篇章';if(s.role==='掌门')return '一方门庭的守护者';if(s.peak.martial>=82)return '纵马长歌的武道宗师';if(s.peak.money>=500)return '开辟商路的行商';if(t.medicine>=60)return '救人于困的杏林客';if(t.learn>=65)return '腹藏诗书的问道者';if(t.justice>=45)return '心存侠义的江湖人';if(t.justice<=-35)return '独行风雨的孤客';if(living(s,'子女').length||person(s,'伴侣'))return '烟火人间的守望者';return '山河之间的寻常人';}
 function autoChoice(s){let opts=s.pending?.options||[];let viable=opts.map((o,i)=>({o,i})).filter(({o})=>!o.req||s.stats.money>=o.req);if(!viable.length)return -1;return pick(s,viable).i;}
 return {upgrade:W.upgrade,newLife,next,beginSpar,successor,choose,focusAvailable,rank,region,origin,job,sect,year,epitaph,mark,autoChoice,occupation,admission,stat,apply,action,milestones,combat,finish,clamp};
})();
if(typeof module!=='undefined')module.exports=Engine;
