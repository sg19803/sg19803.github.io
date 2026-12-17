/* Движок: текст сценария -> кадры. Только правила, без ИИ. Этап 1 (архисюжет) + Этап 2 (крупности, линзы, склейки). */
(function(root){'use strict';
const STEPS=[
{t:'Обычный мир',act:1,a:0,b:11,q:['Кто герой и как проходит его обычный день?','Что для него ценно и что он боится потерять?','Чего он про себя не видит?'],w:'Показываем жизнь до перемен, чтобы потом был контраст.'},
{t:'Зов к приключению',act:1,a:11,b:13,pt:1,q:['Какое одно событие ломает привычный порядок?','Чего герой теперь хочет?','Какой вопрос возникает у зрителя?'],w:'Событие выбивает жизнь героя из равновесия.'},
{t:'Отказ от зова',act:1,a:13,b:27,q:['Почему герой не хочет меняться?','Чем он рискует, если пойдёт? А если останется?','Кто или что подталкивает его вперёд?'],w:'Герой тянет время и надеется, что всё станет как раньше.'},
{t:'Пересечение первого порога',act:1,a:27,b:30,pt:1,q:['Что отрезает путь назад?','Какая теперь у героя конкретная цель?'],w:'Точка невозврата. Начинается второй акт.'},
{t:'Испытания, союзники и враги',act:2,a:30,b:59,q:['Чем новый мир отличается от обычного?','Кто помогает, кто мешает?','Какие три препятствия идут по нарастающей?'],w:'Герой учится жить в новом мире, препятствия растут.'},
{t:'Середина',act:2,a:59,b:62,pt:1,q:['Что герой узнаёт такого, что меняет всё?','Это ложная победа или ложное поражение?'],w:'Новое знание меняет энергию истории, ставки растут.'},
{t:'Приближение к сокрытой пещере',act:2,a:62,b:89,q:['Как противник усиливает нажим?','Что разваливается внутри героя или команды?','Что он может потерять?'],w:'Цель близко, давление растёт снаружи и внутри.'},
{t:'Сокрытая пещера',act:2,a:89,b:92,pt:1,q:['Какой провал отнимает у героя всё?','Чего он боялся больше всего?','Что он наконец понял о себе?'],w:'Самое дно. Герой встречает главный страх.'},
{t:'Финальный рывок',act:3,a:92,b:99,q:['Какой новый план появился у героя?','Чем он отличается от прежних попыток?'],w:'Новый план и последняя попытка.'},
{t:'Овладение мечом',act:3,a:99,b:102,pt:1,q:['Как герой сходится с главной силой против него?','Где видно урок со дна?','Ответ на вопрос из шага 2: да или нет?'],w:'Кульминация. Решает сам герой.'},
{t:'Возвращение с эликсиром',act:3,a:102,b:120,q:['Что герой принёс с собой?','Как изменился он и его мир?','Какой кадр зеркалит начало?'],w:'Новая обычная жизнь. Финал рифмуется с началом.'}];
// H высота кадра в см, y верх кадра от макушки, g ступень схемы склеек, h/v линзы [основная, запасная]
const SIZES=[{t:'Сверхдальний',H:700,y:-380,g:5,h:13,v:24},{t:'Дальний',H:440,y:-190,g:5,h:24,v:24},{t:'Общий',H:230,y:-28,g:4,h:24,v:48},{t:'Второй средний',H:140,y:-13,g:3,h:48,v:48},{t:'Первый средний',H:88,y:-10,g:2,h:48,v:48},{t:'Полукрупный',H:60,y:-7,g:1,h:48,v:77},{t:'Крупный',H:42,y:-6,g:1,h:77,v:77},{t:'Предельно крупный',H:24,y:1,g:1,h:77,v:77},{t:'Детальный',H:10,y:5.6,g:0,h:48,v:48}];
const GRADES=['Детальный','Крупный','Первый средний','Второй средний','Общий','Дальний'];
const KINDS={place:'Место',act:'Действие',emo:'Эмоция',det:'Деталь',dlg:'Диалог'};
const ANGLES=['Прямой','Верхний','Нижний','Птичий полёт','С земли','Голландский','Из-за плеча','Глазами героя'];
const AEL=[0,34,-20,64,-8,0,0,0];
const MOVES=['Стоит','Панорама','Тилт','Проходка','Зум','Кран','Стедикам','Дрон'];
const LENS={13:'0,5×',24:'1×',48:'2×',77:'3×'},LENSES=[13,24,48,77];
// режимы камеры iPhone 14 Pro Max. Киноэффект: только 1× и 3×, до 4K 30 к/с. Экшн: до 2,8K, обрезает края, нужен яркий свет. Замедленно: 1080p, 120 или 240 к/с
const MODES={video:{t:'Видео',r:'4K',f:24},cine:{t:'Киноэффект',r:'4K',f:24},act:{t:'Видео, «Экшн»',r:'2,8K',f:24},slow:{t:'Замедленно',r:'HD',f:120}};
// что телефон умеет в каждом режиме: качество -> кадры в секунду
const FORMATS={video:{'4K':[24,25,30,60],HD:[25,30,60]},cine:{'4K':[24,25,30],HD:[25,30]},act:{'2,8K':[24,25,30,60],HD:[25,30,60]},slow:{HD:[120,240]}};
const cleanVid=v=>v&&['4K','HD'].includes(v.r)&&[24,25,30,60,120,240].includes(+v.f)?{r:v.r,f:+v.f}:null;
// ближайшее к желаемому из того, что есть в режиме
function fitVid(m,v){const F=FORMATS[m],r=F[v.r]?v.r:F['2,8K']&&v.r=='4K'?'2,8K':Object.keys(F)[0],f=F[r].includes(v.f)?v.f:m=='slow'?120:F[r].reduce((a,b)=>Math.abs(b-v.f)<Math.abs(a-v.f)?b:a);return{r,f}}
const LOCS={room:'Комната',cafe:'Кафе, ресторан',studio:'Студия',street:'Улица',road:'Дорога',beach:'Пляж',park:'Парк, лес',stage:'Сцена'};
const PROPS={phone:'телефон',letter:'письмо',guitar:'гитара',keys:'ключи',cup:'чашка',watch:'часы',door:'дверь',eyes:'глаза',hands:'руки'};
const rx=s=>new RegExp('(?<![а-яa-z])(?:'+s+')[а-яa-z]*','g');
const W={
 dlg:rx('говор|сказа|скаж|крич|крикн|спраш|спрос|отвеч|ответи|шепч|шепт|шепн|перебива|просит|зовет|возража|спор'),
 emo:rx('боит|боял|страх|страш|испуг|плач|заплак|слез|улыб|смеет|засме|понима|понял|поняла|осозна|вспомина|вспомни|груст|печал|зл[оиы]|злит|ярост|радост|рад(?![иу])|счаст|смотрит|смотрел|глядит|взгляд|молч|дума|реша|решил|решен|лицо|лице|надежд|надеет|верит|сомнева|сомнен|удивл|шок|замира|замер|устал|стыд|одинок|тревог|тревож|чувств|отчая|гордост|влюб|пережива|волну|колебл|мечта|не хочет|не может|не верит'),
 det:rx('телефон|экран|смартфон|сообщен|письм|записк|бумаг|конверт|фото|ключ|час(?:ы|ах|ам|ов)(?![а-я])|стрелк|чаш|кофе|стакан|бокал|бутыл|струн|медиатор|гриф|кольц|нож|монет|деньг|купюр|кнопк|руль|рук(?:а|и|у|ой|ах|ами)?(?![а-я])|пальц|палец|ладон|кулак|глаза?(?![а-я])|надпис|вывеск|замок|афиш|кабел|педал'),
 big:rx('ид[еу]|шел|шла|пошел|пошла|бежит|бежал|бежит|бега|вбега|выбега|убега|вош|вход|выш|выход|выйд|уш[ел]|уход|уйд|подход|подош|едет|едут|ехал|поехал|уезжа|уехал|приезжа|лет[ие]|прыг|танц|гон[ия]|пада|упал|упад|драк|дерут|дерет|взбира|поднимает(?:ся)|возвраща|вернул|приход|приш|движ'),
 act:rx('сад[ия]|сел(?![ао])|села|сид|вста|бер[еу]|взял|хвата|откры|закры|игра|пиш|записыва|ест(?![ь])|пьет|стро[ия]|чин[ия]|дела|держ|клад|кида|брос|толка|надева|включ|выключ|работа|нес[еу]|помога|ищ[еу]|наход|нашел|нашла|настраива|снима|собира|показыва|тян|лежит|ложит|спит|просыпа|стучит|звонит|бьет|ударя|паяет|репетир|ждет'),
 place:rx('комнат|квартир|дом(?:а|е|у|ом)?(?![а-я])|кухн|спальн|кабинет|офис|коридор|студи|гараж|мастерск|улиц|город|двор|площад|переул|мост|пляж|мор[еяюс]|берег|набереж|сцен[аыуе]|концерт|клуб|зал(?:е|а|у)?(?![а-я])|парк|лес(?:у|а)?(?![а-я])|дорог|трасс|шоссе|утро|утра|утром|вечер|ночь|ночи|ночью|закат|рассвет|солнц|дожд|неб[оае]|вокруг|вдали|тишин')};
const RUN=rx('беж|бега|вбега|выбега|убега|гон[ия]|мчит'),LEAVE=rx('уш[ел]|уход|уйд|уезжа|уехал|убега|выход|выйд|выш'),UP=rx('вверх|поднимает глаз|поднимает голов|высок|неб[оае]|башн'),
 FEAR=rx('страх|страш|боит|тревог|тревож|опасн|стран|чуж|паник|кошмар|безум|голов(?:а|ой)? круж'),POWER=rx('побед|побежд|сил[аеу]|сильн|власт|угрож|враг|главн|уверен|триумф'),WEAK=rx('одинок|один(?![а-я])|одна(?![а-я])|слаб|мал(?:ень|ый)|упал|пада|провал|потеря|сломл|дно|отчая'),
 SAD=rx('груст|печал|плач|слез|провал|потеря|устал|одинок|стыд|отчая'),JOY=rx('улыб|смеет|радост|рад(?![иу])|счаст|побед|обнима'),LOOK=rx('смотр|гляд|видит|увидел|взгляд|чита|экран|телефон|письм|записк|сообщен'),
 SIT=rx('сад[ия]тся|сел(?![ао])|села|сид'),FLOOR=rx('лежит|ложит|упал|пада|на полу|на земл'),STAND=rx('вста|подним|беж|ид[еу]|шел|шла|вход|вош|выход|выш|уход|уш[ел]|танц|прыг'),NIGHT=rx('ноч|темн|полноч'),DUSK=rx('вечер|закат|сумер|рассвет'),DAY=rx('утр|день|днем|солнц'),PLAY=rx('игра|репетир|соло|рифф|аккорд');
const SLOW=rx('замедл|рапид|слоумо');
const CROWD=rx('толп|прохож|люди(?![а-я])|людей|людьми|посетител|гост(?:и|ей|ями)|публик|очеред|зрител'),EMPTY=rx('пуст(?![ия]т)|безлюд|никого|ни души');
const LOCRX=[['cafe',rx('кафе|ресторан|бар(?:а|е|у|ом)?(?![а-я])|столовой|таверн|пиццери|кофейн')],['studio',rx('студи|гараж|мастерск|репетиц')],['stage',rx('сцен[аыуе]|концерт|клуб|зал(?:е|а|у)?(?![а-я])|зрител')],['beach',rx('пляж|мор[еяюс]|берег|волн|песок|песк|набереж')],['park',rx('парк|лес(?:у|а)?(?![а-я])|дерев|гор[аыу](?![а-я])')],['road',rx('дорог|трасс|шоссе|машин|авто(?:б|м)')],['street',rx('улиц|город|двор|площад|переул|мост')],['room',rx('комнат|квартир|дом(?:а|е|у|ом)?(?![а-я])|кухн|спальн|кабинет|офис|коридор')]];
const PROPRX=[['guitar',rx('гитар|струн|гриф|медиатор')],['phone',rx('телефон|экран|смартфон|сообщен')],['letter',rx('письм|записк|бумаг|конверт|фото|афиш|деньг|купюр')],['keys',rx('ключ')],['cup',rx('чаш|кофе|стакан|бокал|бутыл')],['watch',rx('час(?:ы|ах|ам|ов)(?![а-я])|стрелк')],['door',rx('двер|замок')],['eyes',rx('глаза?(?![а-я])|слез')],['hands',rx('рук(?:а|и|у|ой|ах|ами)?(?![а-я])|пальц|палец|ладон|кулак')]];
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
const has=(r,s)=>{r.lastIndex=0;const m=r.exec(s);return m?m[0]:null};
const all=(r,s)=>s.match(r)||[];
// предложение = кадр; реплика с тире остаётся целой
function split(text){const out=[];for(const ln of String(text||'').split(/\n+/)){const L=ln.trim();if(!L)continue;
  if(/^[–—-]\s*/.test(L)){out.push(L);continue}
  for(const s of L.match(/[^.!?…]+(?:[.!?…]+["»”]?|$)/g)||[L]){const t=s.trim();if(/[а-яa-z0-9]/i.test(t))out.push(t)}}return out}
function classify(t){const s=norm(t);if(/^[–—-]\s*/.test(t)||/[«"“][^»"”]{2,}[»"”]/.test(t)&&has(W.dlg,s))return{kind:'dlg',word:'прямая речь'};
  const c={dlg:all(W.dlg,s),emo:all(W.emo,s),det:all(W.det,s),act:all(W.big,s).concat(all(W.act,s)),place:all(W.place,s)};
  const sc={dlg:c.dlg.length*1.8,emo:c.emo.length*1.6,det:c.det.length*1.15,act:c.act.length*1.45,place:c.place.length};
  // предложение начинается с предмета, места: значит, кадр про них
  const first=s.replace(/[^а-яa-z ]/g,' ').trim().split(/\s+/).slice(0,2).join(' ');
  if(has(W.det,first))sc.det+=1.1;if(has(W.place,first))sc.place+=1.2;
  let k=null,b=0;for(const i of['emo','act','dlg','det','place'])if(sc[i]>b){b=sc[i];k=i}
  return k?{kind:k,word:c[k][0]}:{kind:'act',word:null}}
const X=99,PREF={place:[1.2,0,.7,5,X,X,X,X,X],act:[X,6,2,.4,0,2,5,X,X],big:[5,1.6,0,.5,3,7,X,X,X],dlg:[X,X,4,2,.8,0,.8,4,X],emo:[X,9,6,4,2.4,.8,0,1.2,X],det:[X,X,X,X,X,X,5,X,0]};
const okJoin=(a,b)=>{const d=Math.abs(a-b);return d==2||d==1&&(a+b==1||a+b==9)};
function joinCost(a,b,other){const x=SIZES[a].g,y=SIZES[b].g,d=Math.abs(x-y);if(other)return d==0?1:okJoin(x,y)?0:.5;return okJoin(x,y)?0:d==0?6:d==1?4:2}
function sensor(v){return v?34.61:19.47}
function dims(i,v){return v&&i==8?[22,0]:[SIZES[i].H,SIZES[i].y]}
function distFor(i,f,v){return dims(i,v)[0]/100*f/sensor(v)}
function sizeFor(dist,f,v){const H=dist*sensor(v)/f*100;let b=0,m=1e9;SIZES.forEach((s,i)=>{const d=Math.abs(Math.log(dims(i,v)[0]/H));if(d<m){m=d;b=i}});return b}
const fmtDist=d=>d<.975?Math.round(d*20)*5+' см':d.toFixed(1).replace('.',',')+' м';
const stepTarget=(i,len)=>(STEPS[i].b-STEPS[i].a)/120*len;

// переносим ручные правки при редактировании текста: совпадающие начало и конец, середина по порядку
function reconcile(old,text){const n=split(text),o=old||[];let a=0;while(a<n.length&&a<o.length&&o[a].t===n[a])a++;let z=0;while(z<n.length-a&&z<o.length-a&&o[o.length-1-z].t===n[n.length-1-z])z++;
  return n.map((t,i)=>{let p=null;if(i<a)p=o[i];else if(i>=n.length-z)p=o[o.length-(n.length-i)];else if(i<o.length-z)p=o[i];return{t,o:p&&p.o?p.o:{}}})}

function plan(script){const V=script.fmt==='v'?1:0,cast=(script.cast&&script.cast.length?script.cast:['Герой']),out=[];
  const looks=script.look||[],places=script.places||[],pst=places.map(p=>({k:'p:'+p.id,w:norm(p.name).split(/[^а-яa-z0-9]+/).filter(x=>x.length>2).map(x=>x.length>4?x.slice(0,-1):x)})).filter(p=>p.w.length),swap={};places.forEach(p=>{if(p.for)swap[p.for]='p:'+p.id});const alive=k=>LOCS[k]||places.some(p=>'p:'+p.id==k);let inn=new Set,ploc=null;const cr={};let t0=0;
  const names=cast.map(n=>{const s=norm(n).replace(/[^а-яa-z]/g,'');return s.length>3?s.slice(0,-1):s});
  const fem=names.map((n,i)=>looks[i]&&looks[i].fem!=null?!!looks[i].fem:/[ая]$/.test(norm(cast[i])));let gtr=false,loc=script.loc||'room',time='day',pose='stand',who=0;
  (script.steps||[]).forEach((st,si)=>{(st.shots||[]).forEach((sh,ki)=>{const s=norm(sh.t),o=sh.o||{},auto=classify(sh.t),kind=o.kind||auto.kind;
    if(kind!='dlg'){let at=1e9;const z=s.replace(/[«"“][^»"”]*[»"”]/g,'');for(const[k,r]of LOCRX){r.lastIndex=0;const m=r.exec(z);if(m&&m.index<at){at=m.index;loc=k}}for(const p of pst)if(p.w.every(w=>new RegExp('(?<![а-яa-z0-9])'+w).test(z)))loc=p.k}if(o.loc&&alive(o.loc))loc=o.loc;if(!alive(loc))loc='room';if(swap[loc]&&!(o.loc==loc))loc=swap[loc];
    if(has(NIGHT,s))time='night';else if(has(DUSK,s))time='dusk';else if(has(DAY,s))time='day';
    const men=[];names.forEach((n,i)=>{if(n&&new RegExp('(?<![а-яa-z])'+n).test(s))men.push(i)});if(!men.length&&/(?<![а-я])геро(?:й|я|ю|ем|е|ин)/.test(s))men.push(0);
    const prev=out[out.length-1],pick=f=>{for(let i=out.length-1;i>=0;i--)if(fem[out[i].who]===f)return out[i].who;const z=fem.indexOf(f);return z<0?who:z};
    if(men.length)who=men[0];else if(kind=='place')who=0;else if(/(?<![а-я])(он|его|ему|ним)(?![а-я])/.test(s))who=pick(false);else if(/(?<![а-я])(она|ее|ей|ней)(?![а-я])/.test(s))who=pick(true);
    else if(kind=='dlg'&&prev&&prev.kind=='dlg'&&cast.length>1){const a=out.slice().reverse().find(x=>x.who!==prev.who);who=a?a.who:(prev.who+1)%cast.length}
    if(o.who!=null&&cast[o.who]!=null)who=o.who;if(loc!==ploc){inn=new Set;ploc=loc}if(o.with)inn=new Set(o.with.filter(i=>cast[i]!=null));else men.forEach(i=>inn.add(i));inn.add(who);if(has(EMPTY,s))cr[loc]=0;else if(has(CROWD,s))cr[loc]=2;if(o.crowd!=null)cr[loc]=o.crowd;const here=[...inn].filter(i=>i!==who);if(kind=='act'&&has(LEAVE,s))inn.delete(who);
    if(has(FLOOR,s))pose='floor';else if(has(SIT,s))pose='sit';else if(has(STAND,s))pose='stand';
    const big=kind=='act'&&!!has(W.big,s),run=!!has(RUN,s),leave=!!has(LEAVE,s);let prop=null;for(const[k,r]of PROPRX)if(has(r,s)){prop=k;break}
    if(prop=='guitar')gtr=true;if(gtr&&has(PLAY,s)&&(!prop||prop=='hands'))prop='guitar';if(gtr&&prop=='hands'&&/струн|гитар/.test(s))prop='guitar';const play=prop=='guitar'&&!!has(PLAY,s);
    out.push({si,ki,ref:sh,t:sh.t,s,o,kind,word:o.kind?null:auto.word,big,run,leave,prop,play,loc,time,pose,who,men,inn:here,crowd:cr[loc]||0,like:like(script,loc),
      mood:has(SAD,s)?'sad':has(JOY,s)?'joy':has(FEAR,s)?'fear':null,first:ki==0,last:ki==st.shots.length-1})})});
  const n=out.length;if(!n)return out;
  // крупность: динамическое программирование по всей цепочке
  const pref=out.map((q,i)=>{let p=PREF[q.big?'big':q.kind].slice();const bump=(k,v)=>{if(p[k]<X)p[k]+=v};
    if(q.kind=='place'&&q.first&&(q.si==0||q.si==3||q.si==4))bump(0,-1.6);
    if(q.kind=='emo'&&q.si==7)bump(7,-1.6);if(q.kind=='emo'&&q.si==9)bump(7,-1.3);
    if(q.si==9&&q.kind=='act'){bump(4,-.6);bump(5,-1.2)}
    if(q.si==6){for(let k=0;k<4;k++)bump(k,.7)}
    if(i==n-1&&q.si==10&&n>2&&q.kind!='det'){p=p.map(v=>v<X?v+1.5:v);p[1]=.3;p[2]=0}
    if(q.leave&&q.kind=='act'){bump(1,-1)}
    if(q.o.size!=null)p=p.map((_,k)=>k==q.o.size?0:1e6);return p});
  const other=i=>i>0&&(out[i].kind=='det'||out[i-1].kind=='det'||out[i].who!==out[i-1].who||out[i].loc!==out[i-1].loc||out[i].kind=='place'&&out[i].ki==0);
  const C=[pref[0].slice()],B=[[]];
  for(let i=1;i<n;i++){C[i]=[];B[i]=[];const ot=other(i);for(let k=0;k<9;k++){let m=1e12,b=0;for(let j=0;j<9;j++){const c=C[i-1][j]+joinCost(j,k,ot);if(c<m){m=c;b=j}}C[i][k]=m+pref[i][k];B[i][k]=b}}
  let k=C[n-1].indexOf(Math.min(...C[n-1]));for(let i=n-1;i>=0;i--){out[i].size=k;out[i].want=pref[i].indexOf(Math.min(...pref[i]));k=B[i][k]}
  // ракурс, движение, линза, сторона камеры
  let az=null,side=1;out.forEach((q,i)=>{const p=out[i-1],two=cast.length>1;
    let a=0,ay='Мы с героем на равных, ничего не подчёркиваем.';
    if(q.kind=='dlg'&&two){a=6;ay='Разговор: видим одного через плечо другого, чувствуется связь между ними.'}
    else if(q.kind=='det'){if(has(LOOK,q.s)||q.prop=='phone'||q.prop=='letter'){a=7;ay='Зритель видит предмет глазами героя.'}else{a=q.prop=='eyes'?0:1;ay=q.prop=='eyes'?'Глаза снимаем на их уровне.':'На предмет удобно смотреть сверху.'}}
    else if(q.kind=='place'){if(q.si==4&&q.first&&!INDOOR[q.like]){a=3;ay='Начало нового мира: с высоты видно, насколько он больше героя.'}else ay='Место показываем спокойно, на уровне глаз.'}
    else if(q.si==7){a=1;ay='Дно истории: камера сверху делает героя меньше и уязвимее.'}
    else if(q.si==9){a=2;ay='Кульминация: камера снизу даёт герою силу.'}
    else if(has(FEAR,q.s)){a=5;ay='Слово «'+has(FEAR,q.s)+'»: наклон камеры даёт тревогу, потерю опоры.'}
    else if(has(WEAK,q.s)){a=1;ay='Слово «'+has(WEAK,q.s)+'»: сверху герой выглядит уязвимее.'}
    else if(has(POWER,q.s)){a=2;ay='Слово «'+has(POWER,q.s)+'»: снизу человек выглядит сильнее.'}
    q.angle=o(q,'angle',a);q.ay=q.o.angle!=null&&q.o.angle!=a?'Ты выбрал ракурс сам. Правило предлагало: '+ANGLES[a].toLowerCase()+'.':ay;
    let m=0,my='Камера стоит: внимание на герое, а не на операторе.';
    if(q.run&&q.kind=='act'){m=6;my='Герой бежит, камера ровно бежит рядом.'}
    else if(q.kind=='act'&&q.big&&!q.leave){m=3;my='Герой идёт, камера идёт вместе с ним.'}
    else if(i==n-1&&q.si==10){m=5;my='Последний кадр: камера поднимается и отпускает героя.'}
    else if(q.kind=='place'&&q.angle==3){m=7;my='Облёт показывает масштаб места.'}
    else if(has(UP,q.s)&&q.kind!='det'){m=2;my='В тексте взгляд идёт вверх, камера повторяет его.'}
    else if(q.kind=='place'&&q.first){m=1;my='Поворот камеры знакомит с местом.'}
    else if(q.kind=='emo'&&[1,5,7].includes(q.si)){m=3;my='Камера медленно подходит к лицу: зритель чувствует важность момента.'}
    q.move=o(q,'move',m);q.my=q.o.move!=null&&q.o.move!=m?'Движение ты выбрал сам.':my;
    q.lens=q.o.lens||SIZES[q.size][V?'v':'h'];if(q.o.mode=='cine'&&!q.o.lens)q.lens=q.lens<48?24:77;q.dist=q.o.dist||distFor(q.size,q.lens,V);
    // камера с одной стороны линии, сдвиг от 30 градусов
    const same=p&&p.who===q.who&&p.loc===q.loc;let c=null;if(az==null)c=20;else{side=-side;const want=q.kind=='emo'||q.kind=='dlg'?22*side:40*side;let bm=1e9;for(const x of[-70,-55,-38,-22,-5,12,28,45,60,75]){if(same&&Math.abs(x-az)<30)continue;const d=Math.abs(x-want);if(d<bm){bm=d;c=x}}}
    if(q.o.az!=null)c=q.o.az;q.daz=p&&az!=null?Math.round(c-az):0;q.az=c;az=c;
    q.el=q.o.el!=null?q.o.el:AEL[q.angle];
    q.dur=q.o.dur||dur(q);q.t0=t0;t0+=q.dur;q.other=other(i);camMode(q,script);join(q,p);why(q,p,i,n)});
  return out;
  function o(q,f,v){return q.o[f]!=null?q.o[f]:v}}
// какой режим включить в «Камере» и почему
function camMode(q,script){const dark=q.time=='night',close=q.lens==77&&q.dist<.7,out=!INDOOR[q.like];let m='video',y='Обычное видео: всё резкое, зритель видит и героя, и место.';
  if(has(SLOW,q.s)){m='slow';y='Слово «'+has(SLOW,q.s)+'»: 120 кадров в секунду, на монтаже будет плавное замедление.'}
  else if(q.move==6&&out&&!dark){m='act';y='Бежишь рядом с героем: «Экшн» убирает тряску. Он обрезает края, отойди чуть дальше.'}
  else if(q.move==6)y='Бежишь рядом с героем, но «Экшну» нужен яркий свет, а здесь темно. Снимай обычное видео и держи телефон двумя руками.';
  else if(q.kind=='det')y='Обычное видео: предмет должен быть резким целиком.';
  else if((q.kind=='emo'||q.kind=='dlg'||q.kind=='act'&&!q.big)&&q.size>=3&&q.size<8){
    if(dark)y='Обычное видео: в темноте киноэффект размывает с ошибками.';
    else if(q.lens==48||q.lens==13)y='Обычное видео: на '+LENS[q.lens]+' киноэффекта нет, он работает только на 1× и 3×. Нужен мягкий фон – выбери «Киноэффект», линза и расстояние поменяются сами.';
    else if(close)y='Обычное видео: для киноэффекта на 3× ты слишком близко.';
    else{m='cine';y='Важен человек, а не фон: киноэффект размоет всё за ним.'}}
  const u=MODES[q.o.mode]?q.o.mode:null;let bad='';
  if(u){if(u!=m)y='Режим ты выбрал сам.';m=u;if(u=='cine'&&(q.lens==48||q.lens==13))bad='На '+LENS[q.lens]+' киноэффекта нет. Переключи на 1× или 3×.';else if(u=='cine'&&dark)bad='В темноте киноэффект ошибается, добавь света.';else if(u=='act'&&(dark||!out))bad='«Экшну» нужен яркий свет.'}
  const all=cleanVid(script.vid)||{r:'4K',f:24},own=cleanVid(q.o.vid),w=own||all,v=fitVid(m,w);
  if(m!='slow'){if(v.f!=w.f)y+=' Ты просил '+w.f+' к/с, но '+(m=='cine'&&w.f>30?'в киноэффекте максимум 30':'с качеством '+v.r+' есть '+FORMATS[m][v.r].join(', '))+'.';const g=fitVid(m,all);if(own&&(g.r!=v.r||g.f!=v.f))y+=' Для этого кадра отдельно, у всего видео '+all.r+', '+all.f+' к/с.'}
  q.cam={m,t:MODES[m].t,...v,why:y,bad,own:!!own}}
const INDOOR={room:1,studio:1,stage:1,cafe:1};
function like(s,k){const p=(s.places||[]).find(p=>'p:'+p.id==k);return p?p.like:k}
function locName(s,k){const p=(s.places||[]).find(p=>'p:'+p.id==k);return p?p.name:LOCS[k]||k}
function dur(q){const w=q.t.split(/\s+/).length;const d=q.kind=='dlg'?Math.max(1.5,w/2.6+.4):[4,3.5,3,2.8,2.5,2.2,2,1.8,1.6][q.size]+Math.min(1.5,w*.07);return Math.round(d*2)/2}
function join(q,p){if(!p){q.join={ok:1,t:'Первый кадр.'};return}const a=SIZES[p.size].g,b=SIZES[q.size].g,d=Math.abs(a-b),A=GRADES[a],Bn=GRADES[b];
  const turn=q.other?'':Math.abs(q.daz)>=30?' Камера сдвинута на '+Math.abs(q.daz)+'°.':' Сдвинь камеру: сейчас '+Math.abs(q.daz)+'°, нужно от 30°.';
  if(okJoin(a,b))q.join={ok:Math.abs(q.daz)>=30||q.other?1:0,t:A+' → '+Bn.toLowerCase()+(d==2?': прыжок через ступень, стрелка на схеме есть.':': разрешённое исключение схемы.')+turn};
  else if(q.other)q.join={ok:1,t:'В кадре уже '+(q.kind=='det'||p.kind=='det'?'другой объект':q.loc!==p.loc?'другое место':q.who!==p.who?'другой герой':'новое начало')+', склейка свободная.'};
  else if(d==0)q.join={ok:0,t:'Та же ступень («'+A.toLowerCase()+'»): глаз увидит скачок. Смени крупность или вставь деталь между ними.'};
  else if(d==1)q.join={ok:0,t:A+' → '+Bn.toLowerCase()+': соседние ступени, плохо клеятся. Прыгни через одну или вставь деталь.'};
  else q.join={ok:0,t:A+' → '+Bn.toLowerCase()+': резкий прыжок, такой стрелки на схеме нет. Оставляй, только если так задумано.'}}
function why(q,p,i,n){const K={place:'зритель должен понять, где он. Для этого нужен простор',act:'важно видеть, что делает герой, значит, в кадре нужны руки и тело',emo:'важно, что герой чувствует, а это читается по лицу',det:'зритель должен заметить одну вещь, всё остальное убираем',dlg:'слышим слова и видим лицо говорящего'}[q.kind];
  const big=q.big?'герой перемещается, нужен воздух вокруг фигуры':K,w=q.word?'Слово «'+q.word+'» – это '+KINDS[q.kind].toLowerCase()+': ':q.o.kind?'Ты отметил: '+KINDS[q.kind].toLowerCase()+'. ':'Явных слов нет, считаю действием: ';
  let s=w+(q.o.kind?big[0].toUpperCase()+big.slice(1):big)+'.';
  if(q.o.size!=null)s='Крупность ты выбрал сам. '+s;
  else if(q.si==7&&q.kind=='emo')s+=' На дне истории подходим ближе обычного.';
  else if(q.si==9&&q.size>=5&&q.size<8)s+=' Кульминация: подходим ближе.';
  else if(i==n-1&&q.si==10)s+=' Финал отходит и рифмуется с началом.';
  if(q.o.size==null&&q.size!==q.want)s+=' Сам по себе сюда просится «'+SIZES[q.want].t.toLowerCase()+'», но тогда соседние кадры плохо склеились бы.';
  q.why=[['Где мы',STEPS[q.si].t+'. '+STEPS[q.si].w],['Почему такая крупность',s],['Почему после прошлого кадра',q.join.t],['Почему такой ракурс',q.ay],['Камера',q.my],['Режим на iPhone',q.cam.t+', '+q.cam.r+', '+q.cam.f+' к/с. '+q.cam.why+(q.cam.bad?' '+q.cam.bad:'')],['Как снять','Нажми '+LENS[q.lens]+' ('+q.lens+' мм), встань в '+fmtDist(q.dist)+' от героя.'+(q.lens==77&&q.dist<.7?' Так близко 3× может не сфокусироваться, проверь.':'')]]}
function planText(script,sh){const V=script.fmt=='v',line=(q,i)=>`${i+1}. ${q.t} | ${SIZES[q.size].t} | ${q.cam.t} ${q.cam.r} ${q.cam.f} | ${LENS[q.lens]}, ${fmtDist(q.dist)} | ${ANGLES[q.angle]} | ${MOVES[q.move]} | ${String(q.dur).replace('.',',')} с${q.inn.length?' | ещё в сцене: '+q.inn.map(i=>script.cast[i]).join(', '):''}${q.crowd?' | массовка: '+(q.crowd>1?'много':'немного'):''}`;
  let x=`${script.title}\n${V?'Вертикально 9:16':'Горизонтально 16:9'}\n`,si=-1;sh.forEach((q,i)=>{if(q.si!=si){si=q.si;x+=`\nШаг ${si+1}. ${STEPS[si].t}\n`}x+=line(q,i)+'\n'});
  x+='\nПОРЯДОК СЪЁМКИ: место, потом линза\n';const g={};sh.forEach((q,i)=>(g[q.loc+'|'+q.lens]??=[]).push(line(q,i)));
  for(const l of new Set(sh.map(q=>q.loc)))for(const f of LENSES)if(g[l+'|'+f])x+=`\n${locName(script,l)}, линза ${LENS[f]}\n${g[l+'|'+f].join('\n')}\n`;return x}
const api={MODES,FORMATS,cleanVid,STEPS,SIZES,GRADES,KINDS,ANGLES,AEL,MOVES,LENS,LENSES,LOCS,PROPS,split,classify,reconcile,plan,planText,distFor,sizeFor,sensor,dims,fmtDist,stepTarget,okJoin,locName,like,INDOOR};
if(typeof module!=='undefined')module.exports=api;else root.E=api})(typeof window!=='undefined'?window:globalThis);
