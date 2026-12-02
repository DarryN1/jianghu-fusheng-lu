/* Validate a candidate copy before it replaces a running life. */
const SaveFormat = (() => {
  const data = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  const world = typeof World !== 'undefined' ? World : require('./world.js');
  const story = typeof Chronicle !== 'undefined' ? Chronicle : require('./chronicle.js');
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  const str = (v, max=4000) => typeof v === 'string' && v.length <= max;
  const num = (v, min=-1e10, max=1e10) => Number.isFinite(v) && v >= min && v <= max;
  const int = (v, min=0, max=1e7) => Number.isInteger(v) && v >= min && v <= max;
  const list = (v, check, limit=1000) => Array.isArray(v) && v.length <= limit && v.every(check);
  const numeric = (o, keys) => obj(o) && keys.every(k => num(o[k]));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o,k);
  const factions = data.sects.map(t=>t.name);
  const faction = k => factions.includes(k);
  const region = k => data.regions.some(r=>r.id===k);
  const job = k => data.jobs.some(j=>j.id===k);
  const focus = k => data.focus.some(f=>f.id===k);
  const art = k => data.arts.some(a=>a.id===k);
  const textList = k => list(k,v=>str(v,160));
  const safeEffects = val => val == null || (obj(val) && Object.entries(val).every(([k,v])=>has(data.keys,k) && num(v,-10000,10000)));
  function actionOK(action, arg, s) {
    if (action == null) return true;
    switch(action) {
      case 'letter': return has(story.routes,arg) || ['0','1'].includes(arg);
      case 'join': case 'discover': case 'diplomacy': case 'diplomacyHard': case 'investigate': return faction(arg);
      case 'job': return job(arg);
      case 'travel': return region(arg);
      case 'focus': return focus(arg);
      case 'artLearn': return art(arg);
      case 'factionWork': return ['stability','economy','martial'].includes(arg);
      case 'caseResolve': return ['truth','peace','profit'].includes(arg);
      case 'npcMeet': {if(!str(arg,120))return false;const [t,n]=arg.split('|');return faction(t)&&!!n;}
      case 'leader': return !!s.sect;
      case 'friend': case 'marry': return arg == null || str(arg,80);
      default: return ['saveTraveler','travelerReturn','travelerDecline','child','leaderDecline','leaveSect','property','disciple','retire','enemy','resolveEnemy','manual','mentor','family','neglect','caseClose','dutyDone','frugal'].includes(action);
    }
  }
  function pendingOK(e,s) {
    if(e == null) return true;
    if(!obj(e) || !str(e.id,100) || !str(e.title) || !str(e.body) || !e.options?.length) return false;
    if(e.id==='letters'){
      const j=s.journal, opts=story.eventFor(s,data)?.options;
      if(!j||!opts||e.options.length!==opts.length||e.options.some((o,i)=>o?.action!=='letter'||o.arg!==opts[i].arg))return false;
    }
    if(e.id==='spar'){
      const m=e.match;
      if(!obj(m)||!int(m.round,0,2)||!int(m.opponent,0,2)||!int(m.win,0,m.round)||!int(m.lose,0,m.round-m.win)||!str(m.last)||e.options.length!==3)return false;
    }
    return list(e.options,o=>obj(o)&&str(o.label)&& (o.hint==null || str(o.hint)) && safeEffects(o.effect) && safeEffects(o.fail)
      && (o.prob==null || num(o.prob,0,1)) && (o.req==null || num(o.req,0))
      && actionOK(o.action,o.arg,s) && actionOK(o.onFail,o.arg,s),50)
      && e.options.some(o=>!o.req || s.stats.money>=o.req);
  }
  function journalOK(j) {
    if(j==null)return true;
    if(!obj(j)||!Array.isArray(j.due)||j.due.length!==3||!j.due.every(x=>int(x,0,150))||!(j.due[0]<j.due[1]&&j.due[1]<j.due[2]))return false;
    if(!list(j.record,x=>obj(x)&&int(x.age,0,105)&&str(x.title,160)&&str(x.text),3))return false;
    return (j.record.length===0 ? j.route==null : has(story.routes,j.route))
      && (j.record.length<2 ? j.turn==null : [0,1].includes(j.turn))
      && (j.record.length<3 ? j.ending==null : str(j.ending,150));
  }
  function worldOK(s) {
    if(!data.arts.every(a=>num(s.arts?.[a.id],0,100))||!art(s.artFocus)||!list(s.discovered,faction,24)||!data.sects.filter(t=>!t.hidden).every(t=>s.discovered.includes(t.name))) return false;
    if(!list(s.factionHistory,faction,300) || !obj(s.favor) || !Object.entries(s.favor).every(([k,v])=>faction(k)&&num(v,-100,100)))return false;
    for(const t of factions){
      const w=s.world[t];
      if(!numeric(w,['power','age','martial','economy','scale','influence','stability','court','heritage','ideology'])||!str(w.leader,80)||!w.leader||!str(w.status,100)||!(w.tributary==null||faction(w.tributary)))return false;
      if(!Array.isArray(w.people)||w.people.length!==2||!w.people.every(p=>numeric(p,['age','skill','loyalty','moral','order'])&&str(p.name,100)&&p.name&&str(p.role,80)))return false;
    }
    if(!obj(s.diplomacy)||Object.keys(s.diplomacy).length!==factions.length*(factions.length-1)/2)return false;
    for(let i=0;i<factions.length;i++)for(let k=i+1;k<factions.length;k++){
      const d=s.diplomacy[[factions[i],factions[k]].sort().join('|')];
      if(!obj(d)||!num(d.score,-100,100)||!int(d.war,0,100)||typeof d.alliance!=='boolean')return false;
    }
    const e=s.worldEra;
    return numeric(e,['tension','year','wars','alliances'])&&str(e.phase,80)&&str(e.reign,80)&&(e.reignStart==null||int(e.reignStart,0,105))
      &&list(e.history,n=>obj(n)&&int(n.age,0,105)&&str(n.from,100)&&str(n.to,100)&&(!n.kind||str(n.kind,100)),500)
      &&list(s.worldNews,n=>obj(n)&&int(n.age,0,105)&&str(n.text)&&(!n.kind||str(n.kind,80)),500);
  }
  function read(s){
    try{
      if(!obj(s)||![1,2].includes(s.version)||!str(s.id,180)||!s.id||!str(s.name,80)||!s.name||!str(s.gender,40)||!str(s.role,80)||!int(s.age,0,105)||!int(s.seed,0,4294967295)||!int(s.birthYear,1)||!int(s.choices)||!int(s.counter))return null;
      if(!region(s.region)||!region(s.birthRegion)||!data.origins.some(o=>o.id===s.origin)||!focus(s.focus)||!['normal','comfort','frugal'].includes(s.expenses)||!(s.sect==null||faction(s.sect))||!(s.job==null||job(s.job)))return null;
      if(typeof s.ended!=='boolean'||(s.ended&&s.pending)||!str(s.reason)||!obj(s.flags)||!Object.values(s.flags).every(v=>v==null||typeof v==='boolean'||num(v)||str(v,500))||!obj(s.world))return null;
      if(!numeric(s.stats,Object.keys(data.keys).filter(k=>k!=='order'||s.version===2))||!Object.entries(s.stats).every(([k,v])=>k==='money'?num(v):k==='justice'||k==='order'?num(v,-100,100):num(v,0,k==='contribution'?999:100)))return null;
      if(!numeric(s.talent,['bone','insight','will','luck'])||!numeric(s.peak,['money','martial','repute'])||!numeric(s.lastLedger,['income','expense']))return null;
      if(!textList(s.achievements)||!textList(s.manuals)||!list(s.travelled,region,6)||!list(s.people,p=>obj(p)&&str(p.name,100)&&p.name&&str(p.type,80)&&num(p.aff,0,100)&&int(p.met,0,105)&&typeof p.alive==='boolean'))return null;
      if(!list(s.log,e=>obj(e)&&int(e.age,0,105)&&str(e.title)&&str(e.year,120)&&str(e.text)&&str(e.type,40),500)||!journalOK(s.journal))return null;
      if(s.legacy && (!int(s.legacy.generation,2)||!list(s.legacy.ancestors,a=>obj(a)&&str(a.name,80)&&int(a.age,0,105)&&str(a.gift,80),12)||!s.legacy.ancestors.length))return null;
      if(s.investigation && (!int(s.investigation.age,0,105)||!faction(s.investigation.faction)))return null;
      if(s.birth && (!int(s.birth.seed,0,4294967295)||!story.readInvite(story.inviteHash(s.birth),data)))return null;
      if(s.flags.worldShock!=null&&!str(s.flags.worldShock,500))return null;
      if(s.version===1)world.upgrade(s);
      if(!worldOK(s))return null;
      story.ensure(s);
      if(!pendingOK(s.pending,s))return null;
      s.edition=3;return s;
    }catch{return null;}
  }
  return {read};
})();
if(typeof module!=='undefined')module.exports=SaveFormat;
