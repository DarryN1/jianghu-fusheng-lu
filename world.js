/* V2 world engine. Deterministic, serializable and independent of UI. */
const World=(()=>{
 const D=typeof DATA!=='undefined'?DATA:require('./data.js');
 const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x))||0;
 const random=s=>{s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296};
 const n=(s,a,b)=>Math.floor(random(s)*(b-a+1))+a;
 const pick=(s,a)=>a[Math.floor(random(s)*a.length)];
 const faction=name=>D.sects.find(x=>x.name===name);
 const cat=id=>D.categories.find(x=>x.id===id);
 const art=id=>D.arts.find(x=>x.id===id);
 const pair=(a,b)=>[a,b].sort().join('|');
 function npcName(s){const used=new Set([s.name,...(s.people||[]).map(p=>p.name),...Object.values(s.world||{}).flatMap(w=>[w.leader,...(w.people||[]).map(p=>p.name)])]);for(let i=0;i<20;i++){let x=pick(s,D.names)+pick(s,D.given);if(!used.has(x))return x}return pick(s,D.names)+pick(s,D.given)+"之"}
 const news=(s,text,kind='江湖')=>{for(const t of D.sects.filter(t=>t.hidden&&!s.discovered?.includes(t.name)))text=text.replaceAll(t.name,'某隐世宗门');s.worldNews.unshift({age:s.age,text,kind});s.worldNews=s.worldNews.slice(0,48)};
 const local=s=>D.sects.filter(t=>t.region===s.region);
 function initNpc(s,t,role,age){
  return {name:npcName(s),role,age:age||n(s,23,55),skill:n(s,35,78),loyalty:n(s,55,90),moral:clamp(t.ethic+n(s,-24,24),-100,100),order:clamp(t.order+n(s,-17,17),-100,100)}
 }
 function score(w){return Math.round(w.martial*.30+w.economy*.22+w.scale*.15+w.influence*.21+w.stability*.12)}
 function upgrade(s){
  if(!s||s.version===2&&s.arts&&s.diplomacy&&s.worldEra)return s;
  s.version=2;s.stats.order=Number.isFinite(s.stats.order)?s.stats.order:0;
  // Older saves retain seed, event and history intact; initialization uses a separate deterministic stream.
  const seed=s.seed;let init={seed:(seed^0x91adf63b)>>>0,world:s.world, name:s.name, people:s.people};
  s.arts=s.arts||Object.fromEntries(D.arts.map(x=>[x.id,0]));
  if(!s.artFocus||!art(s.artFocus))s.artFocus=(faction(s.sect)?.art||'sword');
  if(Object.values(s.arts).every(x=>x===0)){
   for(const m of s.manuals||[]){let id=D.manualArts[m];if(id)s.arts[id]=Math.max(s.arts[id],Math.floor(s.stats.martial*.50),8)}
   s.arts[s.artFocus]=Math.max(s.arts[s.artFocus],Math.floor(s.stats.martial*.65));
   s.arts.inner=Math.max(s.arts.inner,Math.round(s.stats.inner*.55));s.arts.medical=Math.min(100,Math.max(s.arts.medical,s.stats.medicine||0));
  }
  s.discovered=Array.isArray(s.discovered)?s.discovered:D.sects.filter(t=>!t.hidden||t.name===s.sect).map(t=>t.name);
  s.worldNews=s.worldNews||[];s.world=s.world||{};
  for(const t of D.sects){
   let old=s.world[t.name]||{};let base=Number.isFinite(old.power)?old.power:n(init,35,78);
   let w={power:base,leader:old.leader||npcName(init),age:old.age||n(init,38,61),status:old.status||'安定',martial:clamp(base+n(init,-16,16)),economy:clamp(base+n(init,-20,20)),scale:clamp(base+n(init,-15,15)),influence:clamp(base+n(init,-13,13)),stability:clamp(base+n(init,-6,23),25,95),court:clamp(t.order+n(init,-18,18),-100,100),heritage:n(init,35,91),ideology:t.ethic,tributary:null,people:[initNpc(init,t,'传功长老'),initNpc(init,t,'后起弟子',n(init,17,30))],...old};
   if(w.leader===s.name&&s.sect===t.name&&s.role==='掌门'){w.age=s.age}
   s.world[t.name]=w;
  }
  s.diplomacy=s.diplomacy||{};for(let i=0;i<D.sects.length;i++)for(let j=i+1;j<D.sects.length;j++){
   let a=D.sects[i],b=D.sects[j],id=pair(a.name,b.name);if(!s.diplomacy[id]){
    let delta=Math.abs(a.order-b.order),v=clamp(Math.round(25-delta*.40+n(init,-32,32)+(a.type===b.type?20:0)-(a.region===b.region?7:0)), -78,72);
    s.diplomacy[id]={score:v,war:v<=-60&&random(init)<.12?n(init,1,3):0,alliance:v>=48};
   }
  }
  s.worldEra=s.worldEra||{phase:'承平',tension:24,year:0,history:[],wars:0,alliances:0,reign:'景和',reignStart:null};
  s.worldEra.reign=s.worldEra.reign||'景和';s.worldEra.wars=Object.values(s.diplomacy).filter(x=>x.war>0).length;s.worldEra.alliances=Object.values(s.diplomacy).filter(x=>x.alliance).length;
  s.favor=s.favor||{};s.factionHistory=s.factionHistory||(s.sect?[s.sect]:[]);s.investigation=s.investigation||null;
  s.seed=seed;
  return s;
 }
 function relation(s,a,b){if(a===b)return {score:100,war:0,alliance:true};return s.diplomacy[pair(a,b)]||{score:0,war:0,alliance:false}}
 function relationship(s,a,b){let d=relation(s,a,b);return d.war>0?'交战':d.alliance?'结盟':d.score<=-40?'敌对':d.score>=25?'友好':'中立'}
 function changeRelation(s,a,b,amount,force){if(!s.world[a]||!s.world[b]||a===b)return false;let d=s.diplomacy[pair(a,b)];d.score=clamp(d.score+amount,-100,100);
  if(force==='war'){d.war=3;d.alliance=false;d.score=Math.min(d.score,-58)}
  if(force==='peace'){d.war=0;d.score=Math.max(d.score,-12)}
  if(force==='ally'){d.war=0;d.alliance=true;d.score=Math.max(d.score,62)}
  if(d.score<18)d.alliance=false;return true}
 function regionStats(s,id=s.region){
  let ts=D.sects.filter(t=>t.region===id),ws=ts.map(t=>s.world[t.name]);
  let warSet=new Set(),alliedSet=new Set();for(const t of ts){for(const q of D.sects){if(t.name===q.name)continue;const d=relation(s,t.name,q.name),key=pair(t.name,q.name);if(d.war>0)warSet.add(key);if(d.alliance)alliedSet.add(key);}}let wars=warSet.size,alliances=alliedSet.size;
  let economic=ws.reduce((a,x)=>a+x.economy,0)/ws.length,stable=ws.reduce((a,x)=>a+x.stability,0)/ws.length;
  const pressure=clamp(Math.round(wars*7+(55-stable)*.7+s.worldEra.tension*.30),0,95);
  return {pressure,wars,alliances,economic:Math.round(economic),stable:Math.round(stable),
   income:clamp(.86+economic/280-pressure/220,.50,1.30),risk:clamp(.80+pressure/105,.78,1.65)};
 }
 function update(s){
  upgrade(s);
  let totalWars=0,totalAllied=0;const relations=Object.entries(s.diplomacy);
  for(const [key,d] of relations){const [a,b]=key.split('|'),x=s.world[a],y=s.world[b];
   if(d.war>0){totalWars++;d.war--;let loss=n(s,1,5);let other=clamp(loss+Math.round((x.martial-y.martial)/25),1,8);
    x.economy=clamp(x.economy-loss);y.economy=clamp(y.economy-other);
    x.stability=clamp(x.stability-1);y.stability=clamp(y.stability-2);
    x.scale=clamp(x.scale-n(s,0,2),5,100);y.scale=clamp(y.scale-n(s,0,2),5,100);
    if(d.war===0){d.score=clamp(d.score+18,-70,100);news(s,a+'与'+b+'停战议和，消耗渐缓。','外交');}
   }else if(d.alliance){totalAllied++;if(random(s)<.15){x.economy=clamp(x.economy+1);y.economy=clamp(y.economy+1)}}
  }
  for(const t of D.sects){let w=s.world[t.name];w.age++;
   let warCount=D.sects.filter(q=>q.name!==t.name&&relation(s,t.name,q.name).war>0).length;
   // Regression towards healthy stable states; war and poor treasury inhibit growth.
   w.economy=clamp(w.economy+n(s,-3,5)+Math.round((55-w.economy)*.05)-warCount);
   w.martial=clamp(w.martial+n(s,-3,4)+Math.round((55-w.martial)*.03)+(w.heritage>=70?1:0));
   w.scale=clamp(w.scale+n(s,-3,3)+(w.economy>62?1:0)-warCount,5,100);
   w.stability=clamp(w.stability+n(s,-3,4)+Math.round((58-w.stability)*.06)-warCount,5,100);
   w.influence=clamp(w.influence+n(s,-3,3)+Math.round((w.martial+w.economy-2*w.influence)*.05));
   w.court=clamp(w.court+n(s,-2,2)+Math.round((t.order-w.court)*.05),-100,100);
   w.heritage=clamp(w.heritage+(random(s)<.18?1:0),0,100);
   for(let i=0;i<w.people.length;i++){
    let p=w.people[i];p.age++;p.skill=clamp(p.skill+n(s,0,2)-(p.age>68?2:0));p.loyalty=clamp(p.loyalty+n(s,-2,2)+(w.stability<35?-1:0));
    if(p.age>=83||p.age>60&&random(s)<.06){for(const friend of s.people.filter(x=>x.name===p.name&&x.alive&&x.type==='江湖知交')){friend.alive=false;news(s,p.name+'离世，你少了一位江湖知交。','故人')}w.people[i]=initNpc(s,t,'后起弟子',n(s,18,28));}
    else if(p.role==='后起弟子'&&p.skill>=73&&p.age>=29)p.role='传功执事';
   }
   if(w.leader!==s.name&&(w.age>76||random(s)<.009||(w.stability<25&&random(s)<.16))){
    let prev=w.leader,next=w.people.sort((a,b)=>b.skill-a.skill)[0];w.leader=next.name;w.age=next.age;w.martial=clamp(w.martial+Math.round((next.skill-w.martial)*.2));w.ideology=next.moral;w.people=w.people.filter(p=>p!==next);w.people.push(initNpc(s,t,'后起弟子',n(s,17,28)));w.stability=clamp(w.stability+5);news(s,t.name+'：'+prev+'卸任，'+w.leader+'执掌门庭。','传承');w.status='新任掌门';
   }else w.status=warCount?'战事未宁':w.tributary?'依附'+w.tributary:w.stability<28?'内忧':score(w)>=78?'鼎盛':score(w)<35?'式微':'安定';
   if(w.tributary){let ruler=s.world[w.tributary];if(ruler&&w.stability<68){ruler.economy=clamp(ruler.economy+1);w.economy=clamp(w.economy-1)}else{news(s,t.name+'恢复自主，不再依附'+w.tributary+'。','外交');w.tributary=null;}}
   w.power=score(w);
  }
  // A few diplomacy turns per year, not an uncontrolled 276-pair war lottery.
  for(let k=0;k<5;k++){
   let a=pick(s,D.sects),rivals=D.sects.filter(v=>v.name!==a.name&&(v.region===a.region||Math.abs(a.order-v.order)>75)),b=pick(s,k<2&&rivals.length?rivals:D.sects.filter(v=>v.name!==a.name)),x=s.world[a.name],y=s.world[b.name],d=relation(s,a.name,b.name);
   if(d.war)continue;
   const compatible=22-Math.abs(a.order-b.order)*.22, competition=a.region===b.region?-8:0,diff=n(s,-18,18)+Math.round((compatible+competition-d.score)*.12);
   const wasAllied=d.alliance;changeRelation(s,a.name,b.name,diff);
   if(d.score>=45&&!d.alliance&&random(s)<.42){changeRelation(s,a.name,b.name,9,'ally');totalAllied++;news(s,a.name+'与'+b.name+'结成同盟，互通资源与商路。','外交')}
   else if(d.score<=-45&&!d.alliance&&totalWars<7&&random(s)<.40){changeRelation(s,a.name,b.name,-7,'war');totalWars++;news(s,a.name+'与'+b.name+'起兵争夺江湖利益，附近区域局势紧张。','战事')}
   else if(d.score<-28&&x.power-y.power>27&&y.stability<38&&!y.tributary&&random(s)<.28){y.tributary=a.name;y.status='依附'+a.name;news(s,b.name+'势弱，暂归'+a.name+'庇护。','兼并')}
   else if(wasAllied&&d.score<30){d.alliance=false;news(s,a.name+'与'+b.name+'解除盟约。','外交')}
  }
  let era=s.worldEra;era.wars=Object.values(s.diplomacy).filter(x=>x.war>0).length;era.alliances=Object.values(s.diplomacy).filter(x=>x.alliance).length;
  era.tension=clamp(Math.round(era.tension*.7+(15+era.wars*9)*.3+n(s,-4,4)),3,95);
  let next=era.tension>=55?'动荡':era.tension>=32?'纷争':'承平';
  if(next!==era.phase){era.history.push({age:s.age,from:era.phase,to:next});era.history=era.history.slice(-60);news(s,'天下由「'+era.phase+'」进入「'+next+'」之势。','时代');era.phase=next}
  era.year++;
  if(s.age-(era.reignStart??-s.birthYear)>=34&&random(s)<.13||era.tension>=70&&s.age-(era.reignStart??-s.birthYear)>=14&&random(s)<.07){let names=['元宁','永熙','广平','弘安','延泰','昭明','承光','明德'].filter(x=>x!==era.reign),old=era.reign;era.reign=pick(s,names);era.reignStart=s.age;era.history.push({age:s.age,from:old,to:era.reign,kind:'年号'});news(s,'朝廷更立年号，由'+old+'改为'+era.reign+'，天下又启新章。','朝局');}
  // Hidden factions become visible only through earned skill/repute or chance.
  for(const t of local(s).filter(t=>t.hidden&&!s.discovered.includes(t.name))){
   if(s.age>=16&&(s.stats[t.skill]>=t.need&&s.talent.insight>=58||s.stats.repute>=55||random(s)<.026+s.talent.luck/3500)){
    s.discovered.push(t.name);news(s,'山间传来'+t.name+'旧迹的消息，江湖志新增隐门线索。','奇遇');
   }
  }
  if(s.sect){let w=s.world[s.sect];if(s.role==='掌门'){w.age=s.age;w.leader=s.name;w.ideology=s.stats.justice}if(w.stability<32&&s.age>=18&&random(s)<.09){s.stats.mood=clamp(s.stats.mood-2);news(s,s.sect+'门内不稳，你不得不分心应付。','宗门')}}
 }
 function level(s,id,amount){
  if(!s.arts||!art(id))return 0;const before=s.arts[id]||0;s.arts[id]=clamp(Math.round(before+amount));return s.arts[id]-before;
 }
 function training(s,focus,base){
  let a=art(s.artFocus)||art('sword');if(focus==='medicine')a=art('medical');
  if(!['martial','medicine'].includes(focus))return {};
  const skill=s.arts[a.id]||0,known=s.manuals.filter(m=>D.manualArts[m]===a.id).length;
  let boost=1+Math.min(known*.17,.51)+(faction(s.sect)?.art===a.id?.20:0);
  let gain=Math.max(1,Math.round((2+s.talent[a.talent]/33)*boost*(1-skill/112)*(s.age<12?.65:s.age>65?.55:1)));
  level(s,a.id,gain);
  if(a.id==='medical')return {medicine:Math.max(1,Math.round(gain*.6)),health:1};
  if(a.id==='inner')return {inner:Math.max(1,Math.round(gain*.6)),health:1};
  if(a.id==='body')return {health:Math.max(1,Math.round(gain*.5))};
  if(a.id==='spirit')return {mood:2,inner:1};
  if(a.id==='secret')return {learn:1};
  return {};
 }
 function learned(s,m){let id=D.manualArts[m];if(id)level(s,id,Math.max(4,Math.round((100-(s.arts[id]||0))*.08)))}
 function bonus(s){const a=s.arts||{};return Math.max(...['sword','saber','spear','staff','fist','finger','secret'].map(k=>a[k]||0))*0.09+(a.light||0)*.035+(a.inner||0)*.035+(a.spirit||0)*.02}
 function align(s){return {moral:s.stats.justice>=30?'仁义':s.stats.justice<=-30?'残暴':'利己 / 中道',order:s.stats.order>=30?'守序':s.stats.order<=-30?'自由':'中立'}}
 function admissionInfo(s,t){
  const value=s.stats[t.skill]||0,quality=t.skill==='martial'?(s.talent.bone+s.talent.insight)/2:t.skill==='learn'?s.talent.insight:t.skill==='justice'?s.talent.will:s.talent.insight;
  const w=s.world[t.name],rep=s.favor[t.name]||0,fit=1-Math.abs(t.order-s.stats.order)/200;
  let p=clamp(.32+(value-t.need)*.010+quality*.002+s.stats.repute*.002+rep*.002+(fit-.7)*.20+(w?.stability-55)*.0015,.10,.94);
  return {p,visible:s.discovered.includes(t.name),ready:s.age>=14&&(!t.hidden||s.discovered.includes(t.name)),need:t.need,skill:t.skill,value};
 }
 function adjustFavor(s,where,delta){if(where&&s.world[where])s.favor[where]=clamp((s.favor[where]||0)+delta,-100,100)}
 function govern(s,policy,target){if(!s.sect||s.role!=='掌门'||s.ended||s.pending||s.flags.governAge===s.age)return {ok:false,message:'只有掌门可议事，每年限一次。'};let w=s.world[s.sect];
  if(policy==='aid'&&s.stats.money>=20){s.stats.money-=20;w.economy=clamp(w.economy+7);w.stability=clamp(w.stability+9);s.stats.justice=clamp(s.stats.justice+5,-100,100);s.stats.repute=clamp(s.stats.repute+3);news(s,s.sect+'开仓援助乡邻，门庭声望渐长。','宗门')}
  else if(policy==='train'&&s.stats.money>=12){s.stats.money-=12;w.martial=clamp(w.martial+8);w.heritage=clamp(w.heritage+2);w.stability=clamp(w.stability+2);news(s,s.sect+'整训弟子、修订武谱，实力渐进。','宗门')}
  else if(policy==='trade'&&s.stats.money>=15){s.stats.money-=15;w.economy=clamp(w.economy+12);w.scale=clamp(w.scale+5);news(s,s.sect+'投资产业，营生逐步复苏。','宗门')}
  else if(policy==='diplomacy'&&target&&target!==s.sect&&s.world[target]){if(s.stats.money<8)return {ok:false,message:'银两不足。'};s.stats.money-=8;let d=relation(s,s.sect,target);changeRelation(s,s.sect,target,20,d.war?'peace':d.score>=40?'ally':null);news(s,s.sect+'遣使与'+target+'修好，双方关系改善。','外交');}
  else return {ok:false,message:'条件不足，无法执行此议事。'};
  w.power=score(w);s.flags.governAge=s.age;return {ok:true,message:'门中议事已执行。'};
 }
 return {upgrade,update,regionStats,relationship,relation,changeRelation,faction,cat,art,local,score,training,learned,level,bonus,align,admissionInfo,adjustFavor,govern,news,random,n,pick,clamp};
})();
if(typeof module!=='undefined')module.exports=World;
