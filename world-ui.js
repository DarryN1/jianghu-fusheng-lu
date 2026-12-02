/* Script is loaded before app.js; helpers are resolved on interaction. */
function alignment(s){
 const al=W.align(s),st=s.stats;
 const axis=(title,left,right,value)=>'<div class="axis"><div class="axis-label"><span>'+title+'</span><b>'+value+'</b></div><div class="axis-track"><i style="left:'+((E.clamp(value,-100,100)+100)/2)+'%"></i></div><div class="axis-ends"><span>'+left+'</span><span>中道</span><span>'+right+'</span></div></div>';
 return '<div class="alignment-title">'+badge(al.order+' · '+al.moral,st.justice<-30)+'</div>'+axis('侠义 / 道德','残暴','仁义',st.justice)+axis('秩序 / 自由','自由','守序',st.order)+'<p class="note">两个维度独立变化，门派身份不代表个人善恶。</p>';
}
function worldTabs(which){
 return '<div class="world-tabs">'+[['map','worldMap','山河图'],['factions','worldFactions','势力谱'],['events','worldEvents','天下风云']].map(([id,act,title])=>'<button class="tab '+(which===id?'active':'')+'" data-act="'+act+'">'+title+'</button>').join('')+'</div>';
}
function eraOverview(s){
 if(!s)return '<div class="world-overview">'+metric('江湖地域',D.regions.length,'方')+metric('江湖势力',D.sects.length,'派')+metric('势力类型',D.categories.length,'类')+metric('武学专精',D.arts.length,'项')+'</div><p class="note">开启人生后，系统将依照出生世界生成势力关系、掌门与独立门人，并逐年演化。</p>';
 const e=s.worldEra;
 return '<div class="world-overview">'+metric('天下局势',e.phase,'')+metric('江湖战事',e.wars,'场')+metric('已结盟约',e.alliances,'组')+metric('已知势力',s.discovered.length,'/24')+'</div><div class="subheading">天下紧张度 · '+e.tension+'/100 · '+h(E.year(s))+'</div><div class="bar red"><i style="width:'+e.tension+'%"></i></div>';
}
function visibleFaction(s,t){return !t.hidden||!s||s.discovered.includes(t.name)}
function worldPopup(which='map'){
 const s=life;if(s)W.upgrade(s);
 let content=worldTabs(which)+eraOverview(s);
 if(which==='map'){
  content+='<div class="divider"></div>'+map(s,true)+'<div class="wide-list">'+D.regions.map(g=>{let area=s?W.regionStats(s,g.id):null,ts=D.sects.filter(t=>g.id===t.region);
    return '<article class="feature region-card"><div class="row"><h3>'+g.name+'</h3><span style="text-align:right">'+(area?badge(area.pressure>45?'战事紧张':'相对安定',area.pressure>45):badge('六方山河'))+'</span></div><p>'+g.desc+'</p><div class="pillrow">'+ts.map(t=>visibleFaction(s,t)?'<button class="badge faction-chip" data-act="faction:'+h(t.name)+'">'+h(t.name)+'</button>':badge('隐门未现')).join('')+'</div>'+kv('出生权重',g.weight+'%')+(area?kv('当地战事',area.wars+' 场')+kv('谋生 / 风险系数',area.income.toFixed(2)+'× / '+area.risk.toFixed(2)+'×'):kv('基础商贸 / 风险',g.trade.toFixed(2)+' / '+g.danger.toFixed(2)))+btn('查看地域','region:'+g.id,'btn btn-sm btn-wide btn-outline')+'</article>'
  }).join('')+'</div>';
 }else if(which==='factions'){
  content+='<div class="world-filters"><div class="field"><label for="categoryFilter">势力类型</label><select id="categoryFilter"><option value="">全部十二类</option>'+D.categories.map(t=>'<option value="'+t.id+'">'+t.name+'</option>').join('')+'</select></div><div class="field"><label for="regionFilter">地域</label><select id="regionFilter"><option value="">全部六地</option>'+D.regions.map(t=>'<option value="'+t.id+'">'+t.name+'</option>').join('')+'</select></div><div class="field"><label for="sortFilter">排序</label><select id="sortFilter"><option value="power">综合势力</option><option value="economy">经济实力</option><option value="military">武学实力</option><option value="stable">稳定度</option><option value="name">势力名录</option></select></div></div><div id="factionList"></div>';
 }else{
  const news=s?s.worldNews:[],history=s?s.worldEra.history:[];
  content+='<h3>时代更迭</h3>'+((history.length?history.slice().reverse().map(x=>'<div class="world-item"><b>'+x.age+'岁 · '+h(x.kind||'天下局势')+'</b><p>'+h(x.from)+' → '+h(x.to)+'</p></div>').join(''):'<p class="unseen">暂无时代变更，天下仍在演进。</p>'))+'<h3>最新江湖风云</h3>'+(news.length?'<div class="world-chronicle">'+news.map(n=>'<div class="entry"><div class="age-tag">'+n.age+'岁</div><div><b>'+h(n.kind||'江湖')+'</b><p>'+h(n.text)+'</p></div></div>').join('')+'</div>':'<p class="unseen">你踏入江湖后，每一年都会产生新的风云与人物故事。</p>');
 }
 content+='<p class="note">以上地名、门派、人物、概率、外交及年号为原创架空游戏设定，不代表真实历史或任何既有武侠作品。</p>';
 popup('江湖志 · 群雄并起',content);
 if(which==='factions'){for(const id of ['categoryFilter','regionFilter','sortFilter'])$(id).onchange=renderFactionList;renderFactionList()}
}
function renderFactionList(){
 const s=life,category=$('categoryFilter').value,area=$('regionFilter').value,order=$('sortFilter').value;
 const list=D.sects.filter(t=>(!category||t.type===category)&&(!area||t.region===area));
 const key=({power:'power',economy:'economy',military:'martial',stable:'stability'})[order];
 if(s&&key)list.sort((a,b)=>(s.world[b.name]?.[key]||0)-(s.world[a.name]?.[key]||0));
 $('factionList').innerHTML='<div class="subheading">共 '+list.length+' 个势力 · 点击查看详情</div><div class="faction-grid">'+list.map(t=>{
  const w=s?.world[t.name],visible=visibleFaction(s,t);
  if(!visible)return '<article class="faction-card unknown"><div class="faction-top"><span class="faction-seal">隐</span><div><h3>隐世宗门 · 未发现</h3><p>通过奇遇、悟性或武学机缘寻访。</p></div></div><div class="note">'+D.regions.find(g=>g.id===t.region).name+' · 传闻尚未证实</div></article>';
  return '<button class="faction-card" data-act="faction:'+h(t.name)+'"><div class="faction-top"><span class="faction-seal">'+h(t.name[0])+'</span><div><h3>'+h(t.name)+(s?.sect===t.name?' <small>本门</small>':'')+'</h3><p>'+h(W.cat(t.type).name)+' · '+h(D.regions.find(g=>g.id===t.region).name)+'</p></div>'+(w?'<strong class="faction-score">'+w.power+'</strong>':'')+'</div><div class="faction-desc">'+h(t.style)+' · '+h(t.value)+'</div>'+(w?'<div class="bar gold"><i style="width:'+w.power+'%"></i></div><div class="faction-bottom"><span>'+h(w.status)+'</span><span>经济 '+w.economy+' · 稳定 '+w.stability+'</span></div>':'<div class="note">'+h(t.desc)+'</div>')+'</button>';
 }).join('')+'</div>';
}
function factionPopup(name){
 const t=W.faction(name),s=life;if(!t||!visibleFaction(s,t))return;
 let w=s?.world[t.name],i=s?W.admissionInfo(s,t):null;
 const rels=w?D.sects.filter(x=>x.name!==t.name&&visibleFaction(s,x)).map(x=>({t:x,d:W.relation(s,t.name,x.name),status:W.relationship(s,t.name,x.name)})).sort((a,b)=>(b.d.war>0)-(a.d.war>0)||(b.d.alliance-a.d.alliance)||Math.abs(b.d.score)-Math.abs(a.d.score)):[];
 let can=s&&!s.ended&&!s.pending&&!s.sect&&s.age>=14&&s.region===t.region&&(s.flags.admissionAge===undefined||s.age-s.flags.admissionAge>=3);
 let context=worldTabs('factions')+'<div class="faction-detail-head"><div class="faction-seal lg">'+h(t.name[0])+'</div><div><div class="eyebrow">'+h(W.cat(t.type).name)+' · '+h(D.regions.find(g=>g.id===t.region).name)+'</div><h2>'+h(t.name)+'</h2><p>'+h(t.desc)+'</p></div>'+(w?'<div class="faction-score lg">'+w.power+'<small>综合势力</small></div>':'')+'</div><div class="wide-list"><div class="feature">'+kv('组织门风',h(t.value))+kv('主修',h(t.style))+kv('传承功法','《'+h(t.manual)+'》')+kv('招收参考',h(D.keys[t.skill])+' '+t.need)+kv('思想倾向',t.ethic>=35?'仁义':t.ethic<=-30?'利己 / 强硬':'中道')+kv('秩序偏好',t.order>=30?'守序':t.order<=-30?'自由':'中立')+'</div>';
 context+=w?'<div class="feature">'+bar('武学实力',w.martial)+bar('经济实力',w.economy)+bar('门庭规模',w.scale)+bar('江湖影响',w.influence)+bar('组织稳定',w.stability)+bar('武学底蕴',w.heritage,'gold')+kv('朝廷关系',w.court)+kv('当前状态',h(w.status))+'</div>':'<div class="feature"><h3>新生世界</h3><p>实际势力、掌门和关系将在开启人生后生成。</p></div>';
 context+='</div>';
 if(w){
  context+='<h3>门中人物</h3><div class="npc-grid"><article class="npc-card"><span class="avatar">'+h(w.leader[0])+'</span><div><b>'+h(w.leader)+'</b><p>在任掌门 · '+w.age+'岁</p></div></article>'+w.people.map(p=>'<article class="npc-card"><span class="avatar">'+h(p.name[0])+'</span><div><b>'+h(p.name)+'</b><p>'+h(p.role)+' · '+p.age+'岁 · 武学 '+p.skill+'</p><p>门庭忠诚 '+p.loyalty+' · 侠义 '+p.moral+'</p></div></article>').join('')+'</div>';
  context+='<h3>拜访与师承</h3><div class="feature">'+kv('入门参考',h(D.keys[t.skill])+' '+i.need+' · 你 '+i.value)+kv('考核成功率',Math.round(i.p*100)+'%')+kv('组织好感',s.favor[t.name]||0)+(!s.ended?('<button class="btn btn-primary btn-wide" data-act="admit:'+h(t.name)+'" '+(can?'':'disabled')+'>递交拜帖 · 5 两</button><p class="note">'+(can?'考核失败消耗 2 两，三年内不可再次考核。':'须年满14岁、当前身在该地、无所属门派及待处理事件；三年内仅可考核一次。')+'</p>'):'')+'</div>';
  context+='<h3>势力外交 · '+rels.length+' 个可知关系</h3><div class="relation-list">'+rels.map(x=>'<div class="relation-row"><button class="relation-name" data-act="faction:'+h(x.t.name)+'">'+h(x.t.name)+'</button>'+badge(x.status,x.d.war>0||x.d.score<=-40)+'<span>'+x.d.score+'</span><div class="bar"><i style="width:'+((x.d.score+100)/2)+'%;background:'+(x.d.score<0?'#a32f29':'#6a7663')+'"></i></div></div>').join('')+'</div>';
 }
 popup('势力谱 · '+name,context);
}
function regionPopup(id){
 const g=D.regions.find(r=>r.id===id);if(!g)return;const s=life,area=s?W.regionStats(s,g.id):null,can=s&&!s.ended&&s.age>=16&&!s.pending&&s.region!==g.id&&s.stats.money>=12;
 const ts=D.sects.filter(t=>t.region===g.id);
 let content='<p>'+h(g.desc)+'</p>'+kv('谋生基础',g.wealth)+kv('商路基础',g.trade)+kv('地域危险',g.danger)+(area?kv('实际收入系数',area.income.toFixed(2)+'×')+kv('实际风险系数',area.risk.toFixed(2)+'×')+kv('本地交战',area.wars+' 场')+kv('本地稳定度',area.stable+'/100'):'')+kv('是否到访',s?.travelled.includes(g.id)?'曾经到访':'未曾踏足')+'<h3>当地势力</h3><div class="faction-grid">'+ts.map(t=>visibleFaction(s,t)?'<button class="faction-card" data-act="faction:'+h(t.name)+'"><div class="faction-top"><span class="faction-seal">'+h(t.name[0])+'</span><div><h3>'+h(t.name)+'</h3><p>'+h(W.cat(t.type).name)+' · '+h(t.style)+'</p></div></div></button>':'<div class="faction-card unknown">隐世宗门 · 未发现</div>').join('')+'</div>';
 content+=(s?.region===g.id?'<p>你目前正在此地生活。</p>':'<button class="btn btn-primary btn-wide" data-act="travel:'+h(g.id)+'" '+(can?'':'disabled')+'>迁居此地 · 12 两</button><p class="note">'+(can?'当地战事、商贸、门派机会会发生改变。':'须年满16岁、拥有12两银两，且没有待处理抉择。')+'</p>');
 popup(g.name,content);
}
function governPopup(){
 let s=life;if(!s||!s.sect||s.role!=='掌门')return;
 let w=s.world[s.sect],available=!s.pending&&!s.ended&&s.flags.governAge!==s.age;
 let policies=[['aid','开仓济世','银两 -20 · 经济 +7、稳定 +9、侠义 +5、名望 +3',20],['train','整训弟子','银两 -12 · 武学 +8、底蕴 +2、稳定 +2',12],['trade','投资产业','银两 -15 · 经济 +12、规模 +5',15]];
 popup('掌门议事 · '+s.sect,'<p>一方门庭已由你执掌。每年可作一项经营或外交决策，直接影响组织未来的发展。</p><div class="world-overview">'+metric('银两',money(s.stats.money),'两')+metric('宗门实力',w.power,'')+metric('稳定度',w.stability,'')+metric('经济',w.economy,'')+'</div><p>'+badge(available?'今年尚可议事':'今年已议事或有待处理事件',!available)+'</p>'+policies.map(([id,title,desc,cost])=>'<div class="archive"><div><h3>'+title+'</h3><p>'+desc+'</p></div><button class="btn btn-sm" data-act="policy:'+id+'" '+(available&&s.stats.money>=cost?'':'disabled')+'>执行</button></div>').join('')+'<div class="feature" style="margin-top:15px"><h3>遣使修好</h3><div class="field"><label for="diplomacyTarget">交涉对象 · 8 两</label><select id="diplomacyTarget">'+D.sects.filter(t=>t.name!==s.sect&&visibleFaction(s,t)).map(t=>'<option value="'+h(t.name)+'">'+h(t.name)+' · '+W.relationship(s,s.sect,t.name)+' ('+W.relation(s,s.sect,t.name).score+')</option>').join('')+'</select></div><button class="btn btn-primary btn-wide" data-act="policy:diplomacy" '+(available&&s.stats.money>=8?'':'disabled')+'>议和 / 改善关系</button><p class="note">好感 +20；交战时立即议和，关系已较好则有机会结盟。</p></div>');
}
