/* Original stories for the third edition. Events remain plain, portable save data. */
const Chronicle = (() => {
  const routes = {
    ferry: {
      name: '渡口旧票', mark: '渡', object: '一张船票', opening: '纸薄得能透光，背面写着「不收回程钱」。',
      teaser: '一张没有写归期的船票，把你牵进两岸人家的约定。',
      keepsake: '半张渡票', early: {relation: 3, justice: 2},
      middleTitle: '另一半船票', middleBody: '春水拆了旧栈桥。船婆把一摞半价船票摆到桌上，问你先去找谁。另一岸，还有人把当年的半张票收在枕下。',
      turns: [
        {label: '一户一户找旧乘客', effect: {relation: 8, health: -2}, line: '你抄下二十七户人家的名字。最末一户把一小包铜钱塞进你手里，说这是二十年前欠的船资。', trace: '二十七户的名册'},
        {label: '去船厂接一季学徒活', effect: {trade: 6, money: 4}, line: '你学会了算一条船要吃几根好木料。老师傅把当年的船钱账折给你，新船第一块木头也有了着落。', trace: '船厂的旧账折'}
      ],
      finale: '两岸开渡', scenes: [
        ['渡口终于重开。名册上的人带来了米、盐和船篷。有人问，第一班船该听谁安排？',
          ['立一趟乡邻义渡', {justice: 10, repute: 6}, '一河人家', '头班船为赶集、求学的人留了位置。那张半票从此成了乡里的船规。'],
          ['把船班交给年轻船工', {trade: 8, relation: 6}, '渡口新掌柜', '你让三位年轻船工轮值。每逢新船下水，账本第一页仍抄着那二十七个名字。']],
        ['新船下水，账折上的欠款也要结清。商行送来一面旗，问你是否肯挂在船头。',
          ['开一条往返商路', {money: 28, trade: 6}, '一帆通两岸', '米行和窑户约好了渡船的日子。你用往返的第一笔盈余还清了船厂的木料钱。'],
          ['把清早一班留给乡塾', {learn: 6, justice: 8}, '晨渡书声', '商旗只在午后升起。晨雾里最先到码头的，是夹着书袋等船的孩子。']]
      ]
    },
    herb: {
      name: '青囊缺页', mark: '药', object: '一页药簿', opening: '画着一枝不知名的草，落款只有一个模糊的墨点。',
      teaser: '一张被雨洇开的旧纸，原来是两代人合写的一本书。',
      keepsake: '残本草图', early: {medicine: 3, learn: 2},
      middleTitle: '药庐檐下', middleBody: '一位老抄手认出了纸上的墨点。那是旧药庐的藏书记号。屋漏了半面，纸页和门外避雨的人，都得有人照看。',
      turns: [
        {label: '留下誊清残卷', effect: {learn: 8, mood: -2}, line: '你把潮湿的纸逐页晾干，发现一行草名下有三种不同笔迹。原来这本书从来没有唯一的作者。', trace: '三种笔迹的誊本'},
        {label: '帮街坊重开屋门', effect: {medicine: 5, relation: 5}, line: '你架起木板，替来客记下名字。门边留下了一串磨亮的铜铃，说好谁先到就摇一摇。', trace: '药庐门边的铜铃'}
      ],
      finale: '药庐重题', scenes: [
        ['修订好的新本还缺书名。有人愿出钱刻印，条件是把自己的名字排在封面正中。',
          ['刻下每一位抄写人的名字', {learn: 8, repute: 7}, '众手成书', '新本的扉页排满了名字，连磨墨的小徒弟也占了一行。后来的补注仍能找到各自的主人。'],
          ['留空一栏传给后来者', {medicine: 8, relation: 6}, '青囊未完卷', '你让每册都多订几张白纸。几年后，一本写满新字的书从远乡寄了回来。']],
        ['当年的街坊把铜铃送回来，请你给这间重开的屋子定一个规矩。',
          ['让乡里轮值照看', {justice: 9, medicine: 6}, '一巷灯长明', '从那以后，谁得空谁来开门。铜铃响起时，亮灯的总有一家。'],
          ['收徒教授誊录和辨字', {learn: 7, repute: 6}, '檐下有书声', '你在檐下添了三张矮桌。最先学会写名字的孩子，后来替许多人写下了名字。']]
      ]
    },
    courier: {
      name: '雪驿余灯', mark: '驿', object: '一盏驿灯', opening: '灯罩熏得发黑，洗干净，竟透出一小片纸月亮。',
      teaser: '废驿里的一点灯火，牵着几封从未投递的家书。',
      keepsake: '纸月驿灯', early: {learn: 2, mood: 4},
      middleTitle: '十封无主信', middleBody: '守驿人要离开了。他从箱底翻出十封信，有的只写着一棵树，有的写着早已改名的渡口。你接下哪件事？',
      turns: [
        {label: '按乡音寻访收信人', effect: {relation: 7, mood: 2}, line: '一位老妇听见信里的小名就笑了。她用旧线在灯罩上绣了一点红，好叫晚归的人认得。', trace: '灯罩上的红线'},
        {label: '画一张新旧地名对照图', effect: {learn: 7, trade: 3}, line: '你在纸上画出已经改道的河。最后一个旧地名，是守驿人小时候住过的村子。', trace: '十里旧地名图'}
      ],
      finale: '最后一封回信', scenes: [
        ['灯罩的红线褪成了淡粉。老妇的回信迟到了十年，信封上只有一句「若见到他」。',
          ['亲手把信送到旧驿', {justice: 8, repute: 7}, '灯下有归人', '守驿人的儿子接住信，读出了声。那晚旧驿里，有一盏灯一直亮到天明。'],
          ['把故事交给说书人', {learn: 6, relation: 8}, '满城听家书', '得到写信人的首肯后，故事上了茶台。散场时有人买了一张纸，给远方写下第一封信。']],
        ['新驿路将要通车，你的旧地名图可以供行商往来，也可以替走散的人找路。',
          ['把沿途站点写成路书', {trade: 8, money: 24}, '十里通音讯', '小小的路书跟着商旅过了山。偏远村镇的信，从此也能捎到驿站。'],
          ['在图边留出寻人一栏', {relation: 8, justice: 7}, '山河有回音', '图边的空白很快写满了名字。第一笔被轻轻勾去的，是当年守驿人的故乡。']]
      ]
    }
  };

  function ensure(s) {
    if (!s.journal) {
      const first = s.age < 4 ? 4 : s.age + 1;
      s.journal = {due: [first, first + 8, first + 18], route: null, turn: null, ending: null, record: []};
    }
    return s.journal;
  }
  function effectText(effect, data) {
    return Object.entries(effect).map(([key, n]) => data.keys[key] + (n > 0 ? ' +' : ' ') + n).join(' · ');
  }
  function eventFor(s, data) {
    const j = ensure(s), chapter = j.record.length;
    if (chapter >= 3 || s.age < j.due[chapter]) return null;
    const route = routes[j.route];
    const option = (label, effect, arg) => ({label, effect, hint: effectText(effect, data), action: 'letter', arg});
    if (!route) return {
      id: 'letters', title: '渡口的三件旧物',
      body: (s.age <= 4 ? '你踮着脚，从摊边望进去。' : '重到故乡渡口，你在旧摊前停下脚步。') + '摆渡人摊开一方蓝布。那些早年落在船上的物件，若有人肯接下它的来处，就能带走一件。你伸手去拿什么？',
      options: Object.entries(routes).map(([id, item]) => ({...option(item.object, item.early, id), hint: item.opening + ' ' + effectText(item.early, data)}))
    };
    if (chapter === 1) return {id: 'letters', title: route.middleTitle, body: route.middleBody,
      options: route.turns.map((turn, i) => option(turn.label, turn.effect, String(i)))};
    const scene = route.scenes[j.turn];
    return {id: 'letters', title: route.finale, body: scene[0],
      options: scene.slice(1).map(([label, effect], i) => option(label, effect, String(i)))};
  }
  function resolve(s, arg) {
    const j = ensure(s), chapter = j.record.length;
    let title, text;
    if (chapter === 0 && Object.hasOwn(routes, arg)) {
      j.route = arg;
      const r = routes[arg];
      title = r.keepsake;
      text = '摆渡人把' + r.keepsake + '用蓝布包好。' + r.opening + ' 这件旧物随你回了家。';
    } else if (chapter === 1 && ['0','1'].includes(arg)) {
      j.turn = Number(arg);
      const t = routes[j.route].turns[j.turn]; title = t.trace; text = t.line;
    } else if (chapter === 2 && ['0','1'].includes(arg)) {
      const ending = routes[j.route].scenes[j.turn][Number(arg) + 1];
      j.ending = ending[2]; title = j.ending; text = ending[3];
      if (!s.achievements.includes(title)) s.achievements.push(title);
    } else return;
    j.record.push({age: s.age, title, text});
  }
  function dailySeed(date = new Date()) {
    const stamp = new Date(date.getTime() + 8 * 3600000).toISOString().slice(0,10);
    let seed = 2166136261;
    for (const ch of 'jianghu-v3-' + stamp) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
    return seed;
  }
  function inviteHash(birth) {
    if (!birth || !Number.isInteger(birth.seed)) return '';
    const params = new URLSearchParams({v: '3', seed: String(birth.seed), mode: birth.mode});
    if (birth.mode === 'custom') for (const key of ['origin','region','gender','name']) if (birth[key]) params.set(key, birth[key]);
    return '#' + params;
  }
  function readInvite(hash, data) {
    const p = new URLSearchParams(hash.replace(/^#/, '')), raw = p.get('seed'), mode = p.get('mode');
    if (p.get('v') !== '3' || !/^(0|[1-9]\d{0,9})$/.test(raw || '') || +raw > 4294967295 || !['random','hard','custom'].includes(mode)) return null;
    const birth = {seed: +raw, mode};
    if (mode === 'custom') {
      if (!data.origins.some(o => o.id === p.get('origin')) || !data.regions.some(r => r.id === p.get('region')) || !['男','女'].includes(p.get('gender'))) return null;
      Object.assign(birth, {origin:p.get('origin'), region:p.get('region'), gender:p.get('gender'), name:(p.get('name') || '').slice(0,12)});
    }
    return birth;
  }
  const gifts = s => [
    {id:'word', name:'一句乡音', detail:'新生人缘 +5', enabled:true},
    {id:'purse', name:'一囊盘缠', detail:'新生银两 +20', enabled:s.stats.money >= 20},
    {id:'book', name:'一部旧谱', detail:'传下《' + (s.manuals[0] || '旧谱') + '》', enabled:s.manuals.length > 0}
  ];
  return {routes, ensure, eventFor, resolve, dailySeed, inviteHash, readInvite, gifts};
})();
if (typeof module !== 'undefined') module.exports = Chronicle;
