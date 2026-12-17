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
 dlg:rx('говор|заговор|разговар|болта|обсужда|рассказ|объясн|обраща|приветств|поздрав|благодар|представля|шут[ия]т|сказа|скаж|крич|крикн|спраш|спрос|отвеч|ответи|шепч|шепт|шепн|перебива|просит|зовет|возража|спор'),
 emo:rx('боит|боял|страх|страш|испуг|плач|заплак|слез|улыб|смеет|засме|понима|понял|поняла|осозна|вспомина|вспомни|груст|печал|зл[оиы]|злит|ярост|радост|рад(?![иу])|счаст|смотрит|смотрел|глядит|взгляд|молч|дума|реша|решил|решен|лицо|лице|надежд|надеет|верит|сомнева|сомнен|удивл|шок|замира|замер|устал|стыд|одинок|тревог|тревож|чувств|отчая|гордост|влюб|пережива|волну|колебл|мечта|не хочет|не может|не верит'),
 det:rx('телефон|экран|смартфон|сообщен|письм|записк|бумаг|конверт|фото|ключ|час(?:ы|ах|ам|ов)(?![а-я])|стрелк|чаш|кофе|стакан|бокал|бутыл|струн|медиатор|гриф|кольц|нож|монет|деньг|купюр|кнопк|руль|рук(?:а|и|у|ой|ах|ами)?(?![а-я])|пальц|палец|ладон|кулак|глаза?(?![а-я])|надпис|вывеск|замок|афиш|кабел|педал'),
 big:rx('ид[еу]|шел|шла|пошел|пошла|бежит|бежал|бежит|бега|вбега|выбега|убега|вош|вход|выш|выход|выйд|уш[ел]|уход|уйд|подход|подош|едет|едут|ехал|поехал|уезжа|уехал|приезжа|лет[ие]|прыг|танц|гон[ия]|пада|упал|упад|драк|дерут|дерет|взбира|поднимает(?:ся)|возвраща|вернул|приход|приш|движ'),
 act:rx('сад[ия]|сел(?![ао])|села|сид|вста|бер[еу]|взял|хвата|откры|закры|игра|пиш|записыва|ест(?![ь])|пьет|стро[ия]|чин[ия]|дела|держ|клад|кида|брос|толка|надева|включ|выключ|работа|нес[еу]|помога|ищ[еу]|наход|нашел|нашла|настраива|снима|собира|показыва|тян|лежит|ложит|спит|просыпа|стучит|звонит|бьет|ударя|паяет|репетир|ждет'),
 place:rx('комнат|квартир|дом(?:а|е|у|ом)?(?![а-я])|кухн|спальн|кабинет|офис|коридор|студи|гараж|мастерск|улиц|город|двор|площад|переул|мост|пляж|мор[еяюс]|берег|набереж|сцен[аыуе]|концерт|клуб|зал(?:е|а|у)?(?![а-я])|парк|лес(?:у|а)?(?![а-я])|дорог|трасс|шоссе|утро|утра|утром|вечер|ночь|ночи|ночью|закат|рассвет|солнц|дожд|неб[оае]|вокруг|вдали|тишин')};
const RUN=rx('беж|бега|вбега|выбега|убега|гон[ия]|мчит'),LEAVE=rx('уш[ел]|уход|уйд|уезжа|уехал|убега|выход|выйд|выш|пада[а-я]+ (?:в|с) (?:рек|пропаст|обрыв|вод|мор|крыш|мост|скал)|уплыва|улета|исчеза|скрыва[а-я]*ся (?:в|за)'),UP=rx('вверх|поднимает глаз|поднимает голов|высок|неб[оае]|башн'),
 FEAR=rx('страх|страш|боит|тревог|тревож|опасн|стран|чуж|паник|кошмар|безум|голов(?:а|ой)? круж'),POWER=rx('побед|побежд|сил[аеу]|сильн|власт|угрож|враг|главн|уверен|триумф'),WEAK=rx('одинок|один(?![а-я])|одна(?![а-я])|слаб|мал(?:ень|ый)|упал|пада|провал|потеря|сломл|дно|отчая'),
 SAD=rx('груст|печал|плач|слез|провал|потеря|устал|одинок|стыд|отчая'),JOY=rx('улыб|смеет|радост|рад(?![иу])|счаст|побед|обнима'),LOOK=rx('смотр|гляд|видит|увидел|взгляд|чита|экран|телефон|письм|записк|сообщен'),
 SIT=rx('сад[ия]тся|сел(?![ао])|села|сид'),FLOOR=rx('лежит|ложит|упал|пада|на полу|на земл'),STAND=rx('вста|подним|беж|ид[еу]|шел|шла|вход|вош|выход|выш|уход|уш[ел]|танц|прыг'),NIGHT=rx('ноч|темн|полноч'),DUSK=rx('вечер|закат|сумер|рассвет|светает'),DAY=rx('утр|день(?![а-я])|днем(?![а-я])|солнц'),PLAY=rx('игра|репетир|соло|рифф|аккорд');
const SLOW=rx('замедл|рапид|слоумо');
const CROWD=rx('толп|прохож|люди(?![а-я])|людей|людьми|посетител|гост(?:и|ей|ями)|публик|очеред|зрител'),EMPTY=rx('пуст(?![ия]т)|безлюд|никого|ни души');
const LOCRX=[['cafe',rx('кафе|ресторан|бар(?:а|е|у|ом)?(?![а-я])|столовой|таверн|пиццери|кофейн')],['studio',rx('студи|гараж|мастерск|репетиц')],['stage',rx('сцен[аыуе]|концерт|клуб|зал(?:е|а|у)?(?![а-я])|зрител')],['beach',rx('пляж|мор[еяюс]|берег|волн|песок|песк|набереж|залив|причал|пристан|пирс|остров')],['park',rx('парк|лес(?:у|а|е|ом)?(?![а-я])|дерев(?!ян)|гор(?:а|ы|у|ах|ами|е)(?![а-я])|скал|обрыв|ущель|склон|рек[аеиу](?![а-я])|озер|костр|поле(?![а-я])|луг')],['road',rx('дорог(?!о|и[ех]|ая|ой )|трасс|шоссе|машин|автомоб|авто(?:б|м)|джип|обочин')],['street',rx('улиц|город|двор(?!ец)|площад|переул|вокзал|перрон|платформ|станци|аэропорт|остановк|мост(?![а-я]{3})|крыш|тротуар|перекрест')],['room',rx('комнат|квартир|дом(?:а|е|у|ом)?(?![а-я])|кухн|спальн|кабинет|офис|коридор|гримерк|коридор|подъезд|кабинет|спальн|ванн|офис|лифт')]];
const PROPRX=[['guitar',rx('гитар|струн|гриф|медиатор')],['phone',rx('телефон|экран|смартфон|сообщен')],['letter',rx('письм|записк|бумаг|конверт|фото|афиш|деньг|купюр')],['keys',rx('ключ')],['cup',rx('чаш|кофе|стакан|бокал|бутыл')],['watch',rx('час(?:ы|ах|ам|ов)(?![а-я])|стрелк')],['door',rx('двер|замок')],['eyes',rx('глаза?(?![а-я])|слез')],['hands',rx('рук(?:а|и|у|ой|ах|ами)?(?![а-я])|пальц|палец|ладон|кулак')]];
// ---------- кто что делает ----------
const ACTS={stand:'Стоит',listen:'Слушает',sit:'Сидит',floor:'Сидит на полу',lie:'Лежит',walk:'Идёт',run:'Бежит',dance:'Танцует',jump:'Прыгает',wave:'Машет рукой',clap:'Хлопает',hug:'Обнимает',kiss:'Целует',shake:'Жмёт руку',fight:'Дерётся',eat:'Ест',drink:'Пьёт',phone:'Говорит по телефону',write:'Пишет',type:'За компьютером',sing:'Поёт',point:'Показывает',think:'Думает',laugh:'Смеётся',cry:'Плачет',look:'Смотрит вдаль',cook:'Готовит',lift:'Тренируется',pray:'Молится',facepalm:'Закрывает лицо',shrug:'Пожимает плечами',bow:'Кланяется',kneel:'На коленях',climb:'Лезет вверх',swim:'Плывёт',carry:'Несёт'};
const MOODS={calm:'Спокойно',joy:'Улыбается',laugh:'Смеётся',love:'Нежно',sad:'Грустит',cry:'Плачет',fear:'Боится',angry:'Злится',surprise:'Удивляется'};
const WX={none:'Обычная погода',sun:'Солнце',cloud:'Пасмурно',rain:'Дождь',storm:'Гроза',snow:'Снег',fog:'Туман',wind:'Ветер'},TIMES={day:'День',dusk:'Вечер, рассвет',night:'Ночь'};
const ACTRX=[['dance','танц(?!ор|пол|кла)|пляш|отплясыв|вальс|кружатся|кружится'],['kiss','целу|поцел'],['hug','обнима|обня|обнял|[а-я]* на шею|прижима[а-я]* к|голову [а-я ]*на плечо|голову [а-я ]*на грудь'],['shrug','пожима[а-я]* плеч|пожал[а-я]* плеч'],['facepalm','закрыва[а-я]* лицо|закрыл[а-я]* лицо|хвата[а-я]* за голов|схватил[а-я]* за голов'],['shake','(?:бер[еу]т|взял[а-я]*|держ[а-я]*) (?:[а-я]+ )?за руку|протягива[а-я]* (?:[а-я]+ )?руку|руку (?:[а-я]+ )?на плечо|жм[еу]т[а-я]* рук|пожима[а-я]* рук|пожал[а-я]* рук|здорова|поздорова|рукопож'],['fight','броса[а-я]*ся на (?!ше|диван|кроват|пол|колен)|набрасыва|напада[а-я]* на|отталкива|кат(?:ятся|аются) по|удар(?:ом|яет|яют|ил)|бь[ею]т (?!в ритм|по струн|по клавиш|часы|в барабан|ключом|током)|толка[ею]|душит|хвата[а-я]* (?:[а-я]+ )?за (?:ног|горл|волос|ворот|рукав)|дерет|дерут|дрались|подрались|драк|боксир|борет(?:ся)|борют|нападает|замахив'],['phone','по телефону|в трубку|звонит(?! в дверь)|набирает номер'],['sing','петь(?![а-я])|микрофон|поет(?![а-я])|поют|пела?(?![а-я])|запе[вл]|напева'],['laugh','смеет|смеют|смеяс|засме|хохо|ржет|ржут'],['cry','плач|заплак|рыда|в слезах|слезы'],['clap','хлопа[еюл]|аплоди'],['wave','маш[еу]т|помах|махал|махну'],['jump','прыг|подпрыг|скач[еу]т'],['floor','(?:сид|сад|сел)[а-я]* на (?:пол|земл|асфальт|пес)'],['kneel','на колен'],['lie','лежит|лежат|ложит|ложат|спит|спят|засыпа|уснул|падает|упал'],['type','печата[еюл]|за компьютер|за ноутбук|за монитор|монтиру'],['write','пиш[еу]т|записыва|рису[еюй]|подписыва'],['eat','ест(?![а-я])|едят|куша|завтрака|обеда[ею]|ужина[ею]|жует|жуют'],['drink','пьет|пьют|выпива|отпива|глота'],['cook','режет|готовит (?!к)|жарит|жарят|варит|варят|печет'],['lift','трениру|качает(?:ся)? |гантел|штанг|отжима|подтягива'],['pray','молит|молят'],['bow','кланя|поклон'],['climb','полз(?:[еу]т|ают|ает)|лез[еу]т|карабка|взбира|залеза|влеза'],['swim','плыв|плава[еюл]|купа[ею]'],['carry','нес[еу]т|тащ[иа]т|таска|перенос'],['point','стреля|целится|прицел|указыва|показыва[а-я]* (?:на|пальц|рук)|тычет'],['look','вдаль|всматрива|вглядыва|смотр[а-я]* (?:на море|на закат|на горизонт|в небо|на город)'],['think','дума[еюл]|размышля|задум'],['listen','слуша|прислуш|кивает|кивнул'],['run','бегут|мчится|мчатся|беж[иа]т|бега|вбега|выбега|убега|мчит|гонит(?:ся)'],['walk','ид[еу]т|шел(?![а-я])|шла(?![а-я])|пошел|пошла|гуля|шага|вход[ия]|вош|выход[ия]|вышел|вышла|уход[ия]|ушел|ушла|подход[ия]|подош|приход[ия]|пришел|пришла|возвраща'],['sit','сидя(?![а-я])|сид[ия]т|сад[ия]т|сел[аи]?(?![а-я])|усажива'],['stand','стоя(?![а-я])|стоит|стоят|вста[еюл]|поднимает(?:ся)|замира|замер|остан[ао]в']].map(([k,r])=>[k,rx(r)]);
const MOODRX=[['laugh','смеет|смеют|смеяс|засме|хохо|ржет'],['joy','улыб|рад(?![иу])|радост|радует|счаст|весел|довол[ье]|ликует'],['cry','плач|заплак|рыда|в слезах'],['fear','боит|боят|боял|страх|страш|испуг|пуга|тревож|волну|дрож|паник'],['angry','зл[иоы][а-я]*|злая|разозл|серд(?:ит|ят)|рассерд|ярост|беси|бесит|орет|орут|кричит|кричат|руга[ею]|гнев|спорит|спорят'],['surprise','удивл|изумл|шок|ошара|не верит своим|вздрагива'],['love','влюб|нежн|обнима|целу|любу'],['sad','груст|печал|устал|расстро|одинок|разочаров|тоск|молчит и|вздыха'],['calm','спокой|расслаб|уверен']].map(([k,r])=>[k,rx(r)]);
const WXRX=[['storm','гроз[аыу]|молни|гром(?![ка])|ураган|шторм|бур[яюи](?![а-я])'],['rain','дожд|ливен|ливн|морос|под зонт'],['snow','снег|снеж|метел|вьюг|сугроб'],['fog','туман|дымк'],['wind','ветер|ветр'],['cloud','пасмур|туч[аи]|облачн|хмур'],['sun','солнц|солнечн|солнышк|яркий день|ясный день']].map(([k,r])=>[k,rx(r)]),WXEND=/(?:дожд|снег|гроз|ливень|метел)[а-я]* (?:законч|конч|прекрат|стих|прош)|после дождя/;
const NEG=/(?:^|[^а-я])(?:не|перестал[аи]?|перестает|перестают|хочет|хотят|хотел[аи]?|мечтает|не может|не могут|без)\s+$/,KEEP={sit:1,floor:1,lie:1,kneel:1,dance:1},SEATED={eat:1,write:1,type:1},PAIR={hug:1,kiss:1,shake:1,fight:1},OWN={phone:1,sing:1,eat:1,drink:1,write:1,type:1,cook:1,lift:1,carry:1};
const STOP=/(?:^|[^а-я])(?:не|перестал[аи]?|перестает|перестают)\s+$/,gone=(L,s)=>{for(const[k,r]of L){r.lastIndex=0;let m;while(m=r.exec(s))if(STOP.test(s.slice(0,m.index)))return k}return null};
const seen=(L,s)=>{for(const[k,r]of L){r.lastIndex=0;let m;while(m=r.exec(s))if(!NEG.test(s.slice(0,m.index)))return k}return null};
// имя героя в любом падеже: Павел – Павла, Лена – Лену, Дядя Сева – дяде Севе
const nameRx=n=>{const w=norm(n).split(/[^а-яa-z0-9]+/).filter(Boolean).map(x=>{if(/\d/.test(x)||x.length<3)return x;const v=x.match(/^(.+)([ео])([бвгджзклмнпрстфхцчш])$/);if(/[аяйьоеиы]$/.test(x))return x.slice(0,-1)+'[а-яa-z]{0,3}';return(v&&v[1].length>1?'(?:'+x+'|'+v[1]+'ь?'+v[3]+')':x)+'[а-яa-z]{0,3}'});return w.length?'(?<![а-яa-z0-9])'+w.join('\\s+')+'(?![а-яa-z0-9])':null};
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
const has=(r,s)=>{r.lastIndex=0;const m=r.exec(s);return m?m[0]:null};
const all=(r,s)=>s.match(r)||[];
// предложение = кадр; реплика с тире остаётся целой
let curCast=[];const isLine=L=>{const m=L.match(/^([^:«"“.!?]{2,40}?)\s*(?:\([^)]*\))?\s*:\s*\S/);return!!m&&curCast.some(c=>norm(c)==norm(m[1]).trim())};
function split(text){const out=[],name=x=>curCast.some(c=>{const r=nameRx(c);return r&&new RegExp('^'+r+'(?!\\s*,)').test(norm(x))});for(const ln of String(text||'').split(/\n+/)){const L=ln.trim();if(!L)continue;if(isLine(L)){out.push(L);continue}
  const dl=/^[–—-]\s*/.test(L);let sp=false,au=false; // sp – идёт реплика, au – слова автора уже были
  for(const x of L.match(/[^.!?…]+(?:[.!?…]+["»”)]*|$)/g)||[L]){const t=x.trim();if(!/[а-яa-z0-9]/i.test(t))continue;const d=t.match(/^[–—-]\s*(.*)$/s);
    if(d){if(sp&&/^[а-яё]/.test(d[1])){out[out.length-1]+=' '+t;au=true}else{out.push(t);sp=true;au=/\s[–—-]\s+[а-яё]/.test(d[1])&&!!has(W.dlg,norm(d[1]))}}
    else if(sp&&dl&&!au&&!name(t))out[out.length-1]+=' '+t;else{out.push(t);sp=false}}}return out}
const THING={walk:1,run:1,lie:1,sit:1,jump:1,stand:1,swim:1,climb:1,phone:1,sing:1,floor:1,look:1};
const TALK={cam:'В камеру',all:'Всем',phone:'По телефону',off:'За кадром'},MODE=k=>KINDS[k]?k:null;
// погода: «идёт дождь» – это не герой идёт
const WXV='(?:пош[её]?л[а-я]*|ид[её]т|шел|начал[а-я]*|начина[а-я]*|капает|пада[а-я]*|валит|ль[её]т|лил|свет[а-я]*|сия[а-я]*|ду[ею]т|сад[ия]тся|село?|вста[её]т|взошло|всходит|гремит|сверка[а-я]*|моросит|стоит|лежит|поднима[а-я]*|стучит|бьет)',WXN='(?:дожд|снег|ливен|солнц|ветер|гром|молни|гроз|туман|метел|вьюг|туч)[а-я]*',WXP=new RegExp('(?<![а-я])(?:'+WXV+'(?: [а-я]+)? '+WXN+'|'+WXN+'(?: [а-я]+)? '+WXV+')(?![а-я])','g'),dry=s=>s.replace(WXP,' ');
// речь отдельно от слов автора: «– Реплика, – говорит Макс», «Макс: реплика», Макс говорит: «реплика»
function speech(t,isName){t=String(t).trim();const c=t.match(/^([^:«"“]{2,40}?)\s*(\([^)]*\))?\s*:\s*([\s\S]+)$/);if(c&&c[1].split(/\s+/).length<3&&isName(c[1]))return{tag:1,nar:c[1]+' '+(c[2]||''),say:c[3].replace(/^[«"“–—-]\s*|[»"”](?=[.!?…]?\s*$)/g,'')};
  if(/^[–—-]\s*/.test(t)){const p=t.replace(/^[–—-]\s*/,'').split(/\s+[–—-]\s+/),nar=[],say=[];p.forEach((x,i)=>i%2&&(/^[а-яё]/.test(x)&&/[,.!?…]\s*$/.test(p[i-1])&&x.split(/\s+/).length<9||has(W.dlg,norm(x))||x.split(/\s+/).length<7&&(seen(ACTRX,norm(x))||seen(MOODRX,norm(x))))?nar.push(x):say.push(x));const cl=x=>x.trim().replace(/^[,;:\s]+/,'');let out='';p.forEach((x,i)=>{if(nar.includes(x)){if(/[.!?…]\s*$/.test(x))out=out.replace(/[,;:\s]+$/,'.')}else out+=(out?' ':'')+cl(x)});return{nar:nar.map(cl).join('. '),say:out.replace(/[,;:\s]+$/,'.')}}
  const q=t.match(/[«"“][^»"”]{2,}[»"”]/g);return{nar:t.replace(/[«"“][^»"”]*[»"”]/g,' '),say:q?q.join(' ').replace(/[«»"“”]/g,''):''}}
const HANDS=/(?:жм[еу]т|пожима[а-я]*|пожал[а-я]*|маш[еу]т|помах[а-я]*|бер[еу]т|взял[а-я]*|держ[а-я]*) (?:друг другу |ему |ей )?(?:за )?рук[а-я]*|хлопа[а-я]* в ладоши/g;
function classify(t){const s0=norm(t),s=dry(s0).replace(HANDS,' делает ');if(s!==s0&&!/[а-я]{3}/.test(s.replace(/(?<![а-я])(?:за окном|на улице|вдруг|снова|сильн[а-я]*|опять|весь день|яркое?|ярко)(?![а-я])/g,'')))return{kind:'place',word:s0.match(WXP)[0]};if(/в дверь (?:[а-я]+ )?(?:звон|стуч)|(?:звон|стуч)[а-я]* в дверь/.test(s0))return{kind:'det',word:'дверь'};if(/^[–—-]\s*/.test(t)||/[«"“][^»"”]{2,}[»"”]/.test(t)&&has(W.dlg,s))return{kind:'dlg',word:'прямая речь'};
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

function plan(script){const V=script.fmt==='v'?1:0,cast=(script.cast&&script.cast.length?script.cast:['Герой']),out=[];curCast=cast;
  const looks=script.look||[],places=script.places||[],pst=places.map(p=>({k:'p:'+p.id,w:norm(p.name).split(/[^а-яa-z0-9]+/).filter(x=>x.length>2).map(x=>x.length>4?x.slice(0,-1):x)})).filter(p=>p.w.length),swap={};places.forEach(p=>{if(p.for)swap[p.for]='p:'+p.id});const alive=k=>LOCS[k]||places.some(p=>'p:'+p.id==k);let inn=new Set,ploc=null,nobodyYet=false;const cr={};let t0=0;
  const nrx=cast.map(nameRx),nom=cast.map(norm);
  // кто назван во фразе: sub – кто делает (именительный падеж), obj – с кем или кому
  const named=s=>{const sub=[],obj=[];cast.forEach((n,i)=>{if(!nrx[i])return;const r=new RegExp(nrx[i],'g');let m,at=-1,nm=false;while(m=r.exec(s)){if(at<0)at=m.index;if(m[0].replace(/\s+/g,' ')==nom[i]){nm=true;at=m.index;break}}if(at>=0)(nm?sub:obj).push([at,i])});const f=a=>a.sort((x,y)=>x[0]-y[0]).map(x=>x[1]);return{sub:f(sub),obj:f(obj)}};
  const fem=cast.map((n,i)=>looks[i]&&looks[i].fem!=null?!!looks[i].fem:/[ая]$/.test(norm(n)));let gtr=false,loc=script.loc||'room',time='day',who=0,wx=null,wxo=null,keep={},mood={};const mat={};
  // кто ещё назван в ближайших трёх фразах этого шага
  const next=(st,ki,who)=>{for(const x of(st.shots||[]).slice(ki+1,ki+4)){const n=named(norm(speech(x.t,()=>false).nar));const i=[...n.sub,...n.obj].find(i=>i!==who);if(i!=null)return i}return null};
  (script.steps||[]).forEach((st,si)=>{mood={};(st.shots||[]).forEach((sh,ki)=>{const raw=norm(sh.t),o=sh.o||{},sp=speech(sh.t,x=>{const n=named(norm(x));return n.sub.length==1&&!n.obj.length}),s=dry(raw),nar=dry(norm(sp.nar)),auto=sp.tag?{kind:'dlg',word:'прямая речь'}:sp.say&&/(?<![а-я])голос(?![а-я])|за кадром/.test(nar)?{kind:'dlg',word:'голос'}:classify(sh.t),prev=out[out.length-1];let kind=MODE(o.kind)||auto.kind;
    // «кричит от страха», «отвечает ударом»: глагол речи есть, а слов нет
    if(kind=='dlg'&&!o.kind&&!sp.tag&&!sp.say&&!/в камеру|в объектив|по телефон|в трубк|всем|друзьям|говор|рассказ|спор|болта|разговар|обсужда|объясн|спраш|прос/.test(nar)&&!named(nar).obj.length)kind=/удар/.test(nar)?'act':'emo';
    const dlg=kind=='dlg',recent=k=>{const r=[];for(let i=out.length-1;i>=0&&i>=out.length-k;i--)for(const x of out[i].ment)if(!r.includes(x))r.push(x);return r};
    if(!dlg&&!/^(?:внизу|вдали|вдалеке|вверху|за окном|на экране|на фото)(?![а-я])/.test(s)){let at=1e9;const z=s.replace(/[«"“][^»"”]*[»"”]/g,'');for(const[k,r]of LOCRX){r.lastIndex=0;const m=r.exec(z);if(m&&m.index<at){at=m.index;loc=k}}for(const p of pst)if(p.w.every(w=>new RegExp('(?<![а-яa-z0-9])'+w).test(z)))loc=p.k}if(!dlg&&INDOOR[like(script,loc)]&&/под (?:[а-я]+ )?(?:дожд|ливн|снег|солнц|гроз)/.test(raw))loc='street';const nx=(st.shots||[])[ki+1];if(!dlg&&kind=='place'&&nx&&!has(W.place,s.replace(/утр[а-я]*|вечер[а-я]*|ноч[а-я]*|рассвет|закат/g,''))){const z=dry(norm(nx.t)).replace(/[«"“][^»"”]*[»"”]/g,'');let at=1e9;for(const[k,r]of LOCRX){r.lastIndex=0;const m=r.exec(z);if(m&&m.index<at){at=m.index;loc=k}}}if(o.loc&&alive(o.loc))loc=o.loc;if(!alive(loc))loc='room';if(swap[loc]&&!(o.loc==loc))loc=swap[loc];
    const tx=dlg?norm(sp.nar):raw.replace(/[«"“][^»"”]*[»"”]/g,' ');if(/солнц[а-я]* (?:сад|сел|опуска|заход)|(?:сад|сел|опуска|заход)[а-я]* солнц/.test(tx))time='dusk';else if(has(NIGHT,tx))time='night';else if(has(DUSK,tx))time='dusk';else if(has(DAY,tx))time='day';if(TIMES[o.time])time=o.time;
    const ind=!!INDOOR[like(script,loc)],wt=tx.replace(/мокр[а-я]* от [а-я]+|от (?:дождя|снега|ветра|солнца)/g,' ');
    const later=/(?:через|спустя) (?:[а-я]+ )?(?:час|дня|дней|день|недел|месяц|год|лет|минут)|(?:час|дня|дней|день|недел[а-я]+|месяц[а-я]*|год[а-я]*|лет) спустя|на следующ|наутро/.test(tx);if(later){mood={};keep={}}if(loc!==ploc||later&&kind=='place'){inn=new Set;ploc=loc;keep={};wx=ind?null:wxo}if(WXEND.test(wt))wx=wxo=null;else{const w=seen(WXRX,wt);if(w)wx=wxo=w}if(WX[o.wx]){wx=o.wx=='none'?null:o.wx;if(!ind)wxo=wx}
    // кто главный в кадре
    const N=named(nar),pick=(f,no)=>{for(let i=out.length-1;i>=0;i--)if(fem[out[i].who]===f&&out[i].who!==no)return out[i].who;for(const i of inn)if(fem[i]===f&&i!==no)return i;const z=fem.findIndex((v,i)=>v===f&&i!==no);return z<0?null:z},P=(r)=>r.test(nar),rc=recent(6),TH=/(?<![а-я])(?:они|оба|обе|вместе|вдвоем|втроем|все)(?![а-я])/,they=P(TH)&&!N.sub.length,two2=P(/втроем|вчетвером|(?<![а-я])все(?![а-я])/)&&inn.size>1?[...inn]:rc.length>1?rc.slice(0,2):inn.size>1?[...inn]:cast.length==2?[0,1]:[...inn];
    const w1=nar.replace(/[^а-я -]/g,' ').trim().split(/\s+/).filter(w=>!/^(?:потом|затем|вдруг|снова|опять|наконец|сразу|утром|вечером|ночью|днем|и|а|но|тут|там|уже|еще)$/.test(w)&&!/[^о]о$/.test(w))[0]||'',PRN=/(?<![а-я])(?:он|она|они|его|ее|ему|ей|ним|ней|нему|оба|обе|их|им|я|мы|ты|геро[а-я]{1,3}|парень|парн[а-я]+|девушк[а-я]+|мужчин[а-я]+|женщин[а-я]+|старик[а-я]*|старушк[а-я]+|мальчик[а-я]*|девочк[а-я]+|ребен[а-я]+|друг[а-я]{0,2}|гитарист[а-я]*|музыкант[а-я]*|певец|певиц[а-я]+)(?![а-я])/;
    // предложение не про героя: мост качается, джип врезается, толпа поднимает руки
    const pas=/(?<![а-я])(?:написано|нарисован[оаы]?|выбито|видно|слышно|стемнело|рассвело)(?![а-я])/.test(nar)&&!N.sub.length&&!dlg&&!o.kind&&o.who==null,thing=pas||!dlg&&!o.kind&&o.who==null&&!N.sub.length&&!N.obj.length&&!PRN.test(nar)&&!!w1&&(!/(?:[еиую]т|[ая]т|тся)$/.test(w1)||/^(?:рас)?свет$|^билет|^пакет/.test(w1));if(thing&&kind!='place'&&(kind!='det'||/^(?:толп|люди|зрител|публик|массовк|гости|прохож)/.test(w1)))kind='place';
    // «Ночью Артём звонит», «бьёт в лицо»: главное тут действие, а не время суток и не лицо
    if(!o.kind&&!thing&&N.sub.length){const a0=seen(ACTRX,nar);if(a0=='fight'&&kind=='emo')kind='act';else if(kind=='place'&&a0&&a0!='stand'&&!has(W.place,nar.replace(/утр[а-я]*|вечер[а-я]*|ноч[а-я]*|дн[ея]м|день/g,'')))kind='act'}
    let voc=null;if(dlg&&sp.say){const y=norm(sp.say);cast.forEach((c,i)=>{if(nrx[i]&&new RegExp('(?:^|[,!?.] ?|\\s)'+nom[i]+'\\s*[,!?.]').test(y)&&!new RegExp('(?<![а-я])(?:это|там|тут|вот|пришел|приш[а-я]+|ид[еу]т|был[а-я]*|звонил[а-я]*|зовут)\\s+'+nom[i]).test(y))voc=i})}
    let subs=N.sub.slice();if(subs.length)who=subs[0];else if(they&&two2.length){subs=two2.slice();who=subs[0]}
    else if(P(/(?<![а-я])он(?![а-я])/))who=pick(false)??who;else if(P(/(?<![а-я])она(?![а-я])/))who=pick(true)??who;
    else if(N.obj.length&&(!dlg||/(?<![а-я])голос(?![а-я])/.test(nar)))who=N.obj[0];else if(!N.obj.length&&/(?<![а-я])геро(?:й|я|ю|ем|е|ин)/.test(nar))who=0;else if(kind=='place')who=0;
    else if(dlg&&prev&&prev.kind=='dlg'&&!N.obj.length){if(typeof prev.talk.to!='string'||prev.talk.to=='all'){const a=voc!=null?prev.who!==voc?prev.who:null:typeof prev.talk.to=='number'?prev.talk.to:null,l=out.slice().reverse().find(x=>x.who!==prev.who&&inn.has(x.who));who=a??(l?l.who:[...inn].find(i=>i!==prev.who)??prev.who)}else who=prev.who}
    else if(!dlg&&P(/(?<![а-я])(?:его|ему|ним|нему)(?![а-я])/))who=pick(false)??who;else if(!dlg&&P(/(?<![а-я])(?:ее|ей|ней)(?![а-я])/))who=pick(true)??who;
    if(thing&&!inn.has(who)&&inn.size)who=[...inn][0];if(o.who!=null&&cast[o.who]!=null)who=o.who;if(!subs.includes(who))subs=[who,...(subs.length>1?subs:[])];
    const far=P(/дума|вспомин|звон|по телефону|пиш[еу]т|жд[еу]т|скуча|мечта|письм|фото|сообщен|голос|имя/),prn=far||dlg||P(/(?:ид[еу]т|шел|шла|едет|спешит|бежит)[а-я ]* к (?:нему|ней|ним)/)?null:P(/(?<![а-я])(?:его|ему|ним|нему)(?![а-я])/)?pick(false,who):P(/(?<![а-я])(?:ее|ей|ней)(?![а-я])/)?pick(true,who):null,men=[...new Set([...subs,...(far?[]:N.obj),...(prn!=null&&inn.has(prn)?[prn]:[])])];
    if(o.with)inn=new Set(o.with.filter(i=>cast[i]!=null));else{if(N.sub.length===1&&P(/(?<![а-я])(?:один|одна|в одиночестве)(?! из| раз| за|[а-я])/))inn=new Set;if(P(/вдвоем/)&&subs.length>1)inn=new Set;if(N.sub.length||N.obj.length||they)men.forEach(i=>inn.add(i));if(voc!=null&&!far)inn.add(voc)}if(!thing||!inn.size&&!nobodyYet)inn.add(who);if(!thing)nobodyYet=true;
    // кому говорит
    let talk=null;if(dlg){const oth=[...inn].filter(i=>i!==who),pr=P(/(?<![а-я])(?:ему|ним|нему|его)(?![а-я])/)?pick(false,who):P(/(?<![а-я])(?:ей|ней|ее)(?![а-я])/)?pick(true,who):null,ob=N.obj.filter(i=>i!==who),same=prev&&prev.kind=='dlg'&&prev.loc===loc;let to,why,ahead,near;
      if(o.to!=null&&(TALK[o.to]||cast[o.to]!=null&&+o.to!==who)){to=TALK[o.to]?o.to:+o.to;why='Ты выбрал сам.'}
      else if(P(/в камеру|на камеру|в объектив|зрител|подписчик|на видео/)){to='cam';why='В тексте сказано: в камеру.'}
      else if(P(/по телефону|в трубку|по видеосвязи|звонит/)){to='phone';why='Разговор по телефону: собеседника в кадре нет.'}
      else if(P(/за кадром|про себя|мысленно|думает/)){to='off';why='Голос за кадром: губы не двигаются.'}
      else if(P(/(?<![а-я])(?:всем|друзьям|группе|команде|ребятам|гостям|им)(?![а-я])/)&&oth.length){to=oth.length>1?'all':oth[0];why='Говорит всем, кто рядом.'}
      else if(ob.length){to=ob[0];why='Говорит герою «'+cast[to]+'».'}
      else if(subs.length>1){to=subs.find(i=>i!==who);why='Говорят друг с другом.'}
      else if(voc!=null&&voc!==who){to=voc;why='В реплике обращается: «'+cast[to]+'».'}
      else if(pr!=null){to=pr;why='Говорит герою «'+cast[to]+'».'}
      else if(same&&prev.who!==who&&(typeof prev.talk.to!='string'||prev.talk.to=='all')){to=prev.who;why='Отвечает герою «'+cast[to]+'».'}
      else if(same&&prev.who===who&&(typeof prev.talk.to=='string'||inn.has(prev.talk.to))){to=prev.talk.to;why='Продолжает говорить.'}
      else if(oth.length>1&&(near=recent(3).find(i=>i!==who&&inn.has(i)))!=null){to=near;why='Только что речь шла о герое «'+cast[to]+'».'}
      else if(oth.length==1){to=oth[0];why='Рядом только «'+cast[to]+'».'}else if(oth.length){to='all';why='Рядом несколько человек, говорит всем.'}
      else if((ahead=next(st,ki,who))!=null){to=ahead;why='Сразу после этого в сцене появляется «'+cast[to]+'».'}else{to='cam';why='Рядом никого нет, поэтому говорит в камеру. Нужен собеседник – выбери его в строке «Говорит».'}
      if(typeof to=='number')inn.add(to);if(to=='all'&&inn.size<2)to='cam';talk={to,why,say:sp.say,nar:sp.nar,md:null}}
    if(has(EMPTY,s))cr[loc]=0;else if(has(CROWD,s)&&!(talk&&talk.to=='cam'))cr[loc]=2;if(o.crowd!=null)cr[loc]=o.crowd;
    // что делает каждый
    const did={};let last=subs.slice(),pend=[];if(!thing)nar.split(/[,;:.!?]+|\s+(?:а|но|пока|и|когда|потом|затем|тем временем)\s+/).forEach((c,ci)=>{c=' '+c.trim()+' ';if(!/[а-я]/.test(c))return;const n=named(c);let act=seen(ACTRX,c),md=seen(MOODRX,c),sb=n.sub,ex=sb.length>0;
      if(ex&&!c.replace(new RegExp(sb.map(i=>nrx[i]).join('|'),'g'),'').trim()){pend.push(...sb);last=pend.slice();return}
      if(!ex){if(TH.test(c)&&two2.length>1)sb=two2.slice(),ex=true;else if(/(?<![а-я])он(?![а-я])/.test(c)){const p=pick(false);if(p!=null)sb=[p],ex=true}else if(/(?<![а-я])она(?![а-я])/.test(c)){const p=pick(true);if(p!=null)sb=[p],ex=true}}
      if(!ex&&n.obj.length&&!act&&md)sb=n.obj;else if(!ex){sb=last;if(ci==0&&act&&THING[act]&&(has(W.det,c)||/звон/.test(c)&&/телефон|будильник|домофон/.test(c)))act=null}
      sb=[...new Set([...pend,...sb])];pend=[];last=sb;let w=null;
      if(act&&PAIR[act]){w=n.obj.find(i=>!sb.includes(i));if(w==null&&sb.length>1)w=sb[1];if(w==null&&/(?<![а-я])(?:его|ему|ним|нему)(?![а-я])/.test(c))w=pick(false,sb[0]);if(w==null&&/(?<![а-я])(?:ее|ей|ней)(?![а-я])/.test(c))w=pick(true,sb[0]);if(w==null){const r=[...inn].filter(i=>i!==sb[0]);w=r.length==1?r[0]:recent(4).find(i=>r.includes(i))}if(w!=null){inn.add(w);sb=[sb[0]];did[w]={...did[w],act,w:sb[0],mood:(did[w]||{}).mood||(act=='hug'||act=='kiss'?'love':undefined)}}else act='stand'}
      else if(act&&n.obj.length&&/(?<![а-я])(?:с|со)(?![а-я])/.test(c)&&!far)sb=[...new Set([...sb,...n.obj])];
      const ng=gone(MOODRX,c),na=gone(ACTRX,c);sb.forEach(i=>{const d=did[i]=did[i]||{};if(ng&&mood[i]==ng)delete mood[i];if(na&&keep[i]==na)delete keep[i];if(act){d.act=act;(d.all=d.all||[]).push(act);if(w!=null)d.w=w}if(md)d.mood=md;else if(act=='cry'||act=='laugh')d.mood=act;else if(act=='dance'&&!d.mood)d.mood='joy'})});
    const cm=/(?<![а-я])камера(?![а-я])/.test(nar)?(x=>x<0?null:[7,3,5,1,6,4,2][x])([/облет|кружит|вокруг/,/приближ|подъезж|наезж|подход/,/подним|взлет|улета|отъезж|отдал/,/панорам|поворач|скольз/,/след[уи]|идет за|движется|бежит/,/зум/,/вверх|вниз|опуска/].findIndex(r=>r.test(nar))):null,sz=(m=>m?{крупн:6,деталь:8,общ:2,средн:4,дальн:1}[Object.keys({крупн:1,деталь:1,общ:1,средн:1,дальн:1}).find(k=>m[0].includes(k))]:null)(nar.match(/(?:крупн|детальн|общ|средн|дальн)[а-я]+ план|(?<![а-я])крупно(?![а-я])/));
    const gaze=/(?:смотр|глядит|взгляд)[а-я]* (?:прямо )?(?:в|на) (?:камеру|объектив)/.test(nar)?'cam':null;
    const here=[...inn].filter(i=>i!==who),acts={};for(const i of[who,...here]){const d=did[i]||{};for(const z of d.all||(d.act?[d.act]:[])){if(KEEP[z])keep[i]=z;else if(SEATED[z])keep[i]='sit';else if(['stand','walk','run','jump','dance','climb','swim','hug','kiss','fight','bow'].includes(z))delete keep[i]}if(d.mood){mood[i]=d.mood;mat[i]=out.length}else if(mood[i]&&out.length-mat[i]>4)delete mood[i];
      let act=d.act||(talk&&keep[i]=='dance'?null:keep[i])||'stand';if(o.act&&ACTS[o.act[i]])act=o.act[i];if(talk&&act=='stand'&&i!==who&&(talk.to===i||talk.to=='all'))act='listen';if(talk&&i===who&&talk.to=='phone'&&(act=='stand'||act=='sit'))act='phone';let md=mood[i]||null;if(o.face&&o.face[i])md=MOODS[o.face[i]]?o.face[i]:null;acts[i]={act,mood:md,w:d.w,sit:keep[i]=='sit'&&act!='sit'&&!SEATED[act]}}
    if(has(LEAVE,s)&&kind=='act'){inn.delete(who);delete keep[who]}
    const me=acts[who].act,big=kind=='act'&&!!has(W.big,s),run=me=='run'||!!has(RUN,s)&&big,leave=!!has(LEAVE,s),go=!thing&&kind=='act'&&(big&&(me=='stand'||me=='walk'||me=='run'||me=='carry')&&!(did[who]&&did[who].act=='stand')||me=='walk'||me=='run');if(go&&me=='stand')acts[who].act=run?'run':'walk';
    let prop=null;for(const[k,r]of PROPRX)if(has(r,s)){prop=k;break}
    if(prop=='guitar')gtr=true;if(gtr&&has(PLAY,s)&&(!prop||prop=='hands'))prop='guitar';if(gtr&&prop=='hands'&&/струн|гитар/.test(s))prop='guitar';const play=prop=='guitar'&&!!has(PLAY,s);if(OWN[me]&&kind!='det')prop=null;
    // кто в общем кадре: разговор, пара, несколько героев
    let lay=null;const pw=acts[who].w;if(kind!='det'&&kind!='place'){if(talk&&(pw==null||!acts[pw])&&(talk.to=='all'||typeof talk.to=='number')){const m=talk.to=='all'?[who,...here]:[who,talk.to];lay=m.length>2?{t:'arc',m}:{t:'conv',m,d:1.16}}else if(pw!=null&&acts[pw])lay={t:'pair',m:[who,pw],d:{hug:.34,kiss:.36,shake:.75,fight:.95}[me]||.9};else{const m=subs.filter(i=>acts[i]);if(m.length>1)lay={t:'side',m,d:me=='dance'||me=='fight'?.95:.62}}}
    if(lay){lay.m=[...new Set(lay.m)].sort((x,y)=>x-y);lay.w=lay.t=='arc'?2*(.75+.15*lay.m.length)*.97:lay.d*(lay.m.length-1)}
    const pl=prev&&prev.lay,two=!!lay&&(lay.t!='conv'&&lay.t!='arc'||!(prev&&prev.kind=='dlg'&&prev.loc===loc&&pl&&pl.m.join()==lay.m.join()));
    if(talk){talk.md=(did[who]||{}).mood||null;talk.did=(did[who]||{}).act||null}out.push({si,ki,ref:sh,t:sh.t,s,o,kind,word:o.kind?null:auto.word,big,go,run,leave,prop,play,loc,time,wx,pose:me=='sit'||SEATED[me]?'sit':me=='floor'?'floor':'stand',who,men,ment:dlg&&talk?[who,...(typeof talk.to=='number'?[talk.to]:[]),...men]:thing?[]:men,nobody:thing,cm,sz,inn:here,acts,talk,gaze,lay,two,crowd:cr[loc]||0,like:like(script,loc),mood:acts[who].mood,first:ki==0,last:ki==st.shots.length-1})})});
  const n=out.length;if(!n)return out;
  // крупность: динамическое программирование по всей цепочке
  const fit=(q,k)=>SIZES[k].H*(V?9/16:16/9)/100>=q.lay.w+.45;
  const pref=out.map((q,i)=>{let p=PREF[q.big?'big':q.kind].slice();const bump=(k,v)=>{if(p[k]<X)p[k]+=v};
    if(q.two&&q.o.size!=null&&!fit(q,q.o.size))q.two=false;
    if(q.two&&q.o.size==null){let b=0;for(let k=0;k<6;k++)if(fit(q,k))b=k;const mx=b;b=Math.min(b,q.lay.t=='conv'||q.lay.t=='arc'||q.lay.d>.9?3:4);return p.map((_,k)=>k>mx?1e5:Math.abs(k-b)*1.7)}
    if(q.talk&&q.talk.to=='cam'){bump(4,-1.1);bump(3,-.6)}
    if(q.kind=='place'&&q.first&&(q.si==0||q.si==3||q.si==4))bump(0,-1.6);
    if(q.kind=='emo'&&q.si==7)bump(7,-1.6);if(q.kind=='emo'&&q.si==9)bump(7,-1.3);
    if(q.si==9&&q.kind=='act'){bump(4,-.6);bump(5,-1.2)}
    if(q.si==6){for(let k=0;k<4;k++)bump(k,.7)}
    if(i==n-1&&q.si==10&&n>2&&q.kind!='det'){p=p.map(v=>v<X?v+1.5:v);p[1]=.3;p[2]=0}
    if(q.leave&&q.kind=='act'){bump(1,-1)}
    if(q.sz!=null&&q.o.size==null)p=p.map((_,k)=>k==q.sz?-3:Math.abs(k-q.sz)*3);if(q.o.size!=null)p=p.map((_,k)=>k==q.o.size?0:1e6);return p});
  const other=i=>i>0&&(out[i].kind=='det'||out[i-1].kind=='det'||out[i].who!==out[i-1].who||out[i].loc!==out[i-1].loc||out[i].kind=='place'&&out[i].ki==0);
  const C=[pref[0].slice()],B=[[]];
  for(let i=1;i<n;i++){C[i]=[];B[i]=[];const ot=other(i);for(let k=0;k<9;k++){let m=1e12,b=0;for(let j=0;j<9;j++){const c=C[i-1][j]+joinCost(j,k,ot);if(c<m){m=c;b=j}}C[i][k]=m+pref[i][k];B[i][k]=b}}
  let k=C[n-1].indexOf(Math.min(...C[n-1]));for(let i=n-1;i>=0;i--){out[i].size=k;out[i].want=pref[i].indexOf(Math.min(...pref[i]));k=B[i][k]}
  // ракурс, движение, линза, сторона камеры
  let az=null,side=1;out.forEach((q,i)=>{const p=out[i-1],k0=0;
    let a=0,ay='Мы с героем на равных, ничего не подчёркиваем.';
    if(q.two&&q.lay.t!='side'&&q.lay.t!='pair')ay=q.lay.t=='arc'?'Начало общего разговора: показываем всех сразу, чтобы зритель понял, кто где стоит.':'Начало разговора: показываем обоих, чтобы зритель понял, кто где стоит.';
    else if(q.two)ay=q.lay.t=='pair'?'Важны оба: камера сбоку, видно, что происходит между ними.':'В кадре все, о ком сказано в предложении.';
    else if(q.kind=='dlg'&&q.talk.to=='cam')ay='Герой говорит зрителю: камера на уровне глаз, он смотрит прямо в объектив.';
    else if(q.kind=='dlg'&&q.lay){a=6;ay='Разговор: видим одного через плечо другого, чувствуется связь между ними.'}
    else if(q.kind=='det'){if(has(LOOK,q.s)||q.prop=='phone'||q.prop=='letter'){a=7;ay='Зритель видит предмет глазами героя.'}else{a=q.prop=='eyes'?0:1;ay=q.prop=='eyes'?'Глаза снимаем на их уровне.':'На предмет удобно смотреть сверху.'}}
    else if(q.kind=='place'){if(q.si==4&&q.first&&!INDOOR[q.like]){a=3;ay='Начало нового мира: с высоты видно, насколько он больше героя.'}else ay='Место показываем спокойно, на уровне глаз.'}
    else if(q.si==7){a=1;ay='Дно истории: камера сверху делает героя меньше и уязвимее.'}
    else if(q.si==9){a=2;ay='Кульминация: камера снизу даёт герою силу.'}
    else if(has(FEAR,q.s)){a=5;ay='Слово «'+has(FEAR,q.s)+'»: наклон камеры даёт тревогу, потерю опоры.'}
    else if(has(WEAK,q.s)){a=1;ay='Слово «'+has(WEAK,q.s)+'»: сверху герой выглядит уязвимее.'}
    else if(has(POWER,q.s)){a=2;ay='Слово «'+has(POWER,q.s)+'»: снизу человек выглядит сильнее.'}
    q.angle=o(q,'angle',a);q.ay=q.o.angle!=null&&q.o.angle!=a?'Ты выбрал ракурс сам. Правило предлагало: '+ANGLES[a].toLowerCase()+'.':ay;
    let m=0,my='Камера стоит: внимание на герое, а не на операторе.';
    if(q.run&&q.go&&!q.two){m=6;my='Герой бежит, камера ровно бежит рядом.'}
    else if(q.kind=='act'&&q.go&&!q.leave){m=3;my='Герой идёт, камера идёт вместе с ним.'}
    else if(i==n-1&&q.si==10){m=5;my='Последний кадр: камера поднимается и отпускает героя.'}
    else if(q.kind=='place'&&q.angle==3){m=7;my='Облёт показывает масштаб места.'}
    else if(has(UP,q.s)&&q.kind!='det'){m=2;my='В тексте взгляд идёт вверх, камера повторяет его.'}
    else if(q.kind=='place'&&q.first){m=1;my='Поворот камеры знакомит с местом.'}
    else if(q.kind=='emo'&&[1,5,7].includes(q.si)){m=3;my='Камера медленно подходит к лицу: зритель чувствует важность момента.'}
    if(q.cm!=null){m=q.cm;my='Движение камеры взято прямо из текста.'}q.move=o(q,'move',m);q.my=q.o.move!=null&&q.o.move!=m?'Движение ты выбрал сам.':my;
    q.lens=q.o.lens||SIZES[q.size][V?'v':'h'];if(q.o.mode=='cine'&&!q.o.lens)q.lens=q.lens<48?24:77;q.dist=q.o.dist||distFor(q.size,q.lens,V);
    // камера с одной стороны линии, сдвиг от 30 градусов
    const same=p&&p.who===q.who&&p.loc===q.loc;let c=null;if(az==null)c=20;else{side=-side;const want=q.two||q.talk&&q.talk.to=='cam'||q.gaze?0:q.kind=='emo'||q.kind=='dlg'?22*side:40*side;let bm=1e9;for(const x of[-70,-55,-38,-22,-5,12,28,45,60,75]){if(same&&Math.abs(x-az)<30)continue;const d=Math.abs(x-want);if(d<bm){bm=d;c=x}}}
    if(q.o.az!=null)c=q.o.az;q.daz=p&&az!=null?Math.round(c-az):0;q.az=c;az=c;
    q.el=q.o.el!=null?q.o.el:AEL[q.angle];
    q.dur=q.o.dur||dur(q);q.t0=t0;t0+=q.dur;q.other=other(i);camMode(q,script);join(q,p);why(q,p,i,n,cast)});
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
function doing(q,cast){const L=[q.who,...q.inn].map(i=>{const a=q.acts[i],md=a.mood&&a.mood!=a.act?', '+MOODS[a.mood].toLowerCase():'';return cast[i]+' – '+ACTS[a.act].toLowerCase()+(a.w!=null&&cast[a.w]?' ('+cast[a.w]+')':'')+md});let t=q.nobody?'Предложение не про героя, в кадре его нет.':q.kind=='place'||q.kind=='det'?'':L.join('. ')+'.';if(q.talk)t+=' Говорит '+(typeof q.talk.to=='number'?'с героем «'+cast[q.talk.to]+'»':TALK[q.talk.to].toLowerCase())+'. '+q.talk.why;t+=' '+TIMES[q.time]+(q.wx?', '+WX[q.wx].toLowerCase():'')+'.';return t.trim()}
function why(q,p,i,n,cast){const K={place:'зритель должен понять, где он. Для этого нужен простор',act:'важно видеть, что делает герой, значит, в кадре нужны руки и тело',emo:'важно, что герой чувствует, а это читается по лицу',det:'зритель должен заметить одну вещь, всё остальное убираем',dlg:'слышим слова и видим лицо говорящего'}[q.kind];
  const big=q.big?'герой перемещается, нужен воздух вокруг фигуры':K,w=q.word?'Слово «'+q.word+'» – это '+KINDS[q.kind].toLowerCase()+': ':q.o.kind?'Ты отметил: '+KINDS[q.kind].toLowerCase()+'. ':'Явных слов нет, считаю действием: ';
  let s=w+(q.o.kind?big[0].toUpperCase()+big.slice(1):big)+'.';
  if(q.o.size!=null)s='Крупность ты выбрал сам. '+s;
  else if(q.si==7&&q.kind=='emo')s+=' На дне истории подходим ближе обычного.';
  else if(q.si==9&&q.size>=5&&q.size<8)s+=' Кульминация: подходим ближе.';
  else if(i==n-1&&q.si==10)s+=' Финал отходит и рифмуется с началом.';
  if(q.o.size==null&&q.size!==q.want)s+=' Сам по себе сюда просится «'+SIZES[q.want].t.toLowerCase()+'», но тогда соседние кадры плохо склеились бы.';
  q.why=[['Где мы',STEPS[q.si].t+'. '+STEPS[q.si].w],['Почему такая крупность',s],['Почему после прошлого кадра',q.join.t],['Почему такой ракурс',q.ay],['Кто что делает',doing(q,cast)],['Камера',q.my],['Режим на iPhone',q.cam.t+', '+q.cam.r+', '+q.cam.f+' к/с. '+q.cam.why+(q.cam.bad?' '+q.cam.bad:'')],['Как снять','Нажми '+LENS[q.lens]+' ('+q.lens+' мм), встань в '+fmtDist(q.dist)+' от героя.'+(q.lens==77&&q.dist<.7?' Так близко 3× может не сфокусироваться, проверь.':'')]]}
function planText(script,sh){const V=script.fmt=='v',line=(q,i)=>`${i+1}. ${q.t} | ${SIZES[q.size].t} | ${q.cam.t} ${q.cam.r} ${q.cam.f} | ${LENS[q.lens]}, ${fmtDist(q.dist)} | ${ANGLES[q.angle]} | ${MOVES[q.move]} | ${String(q.dur).replace('.',',')} с${q.inn.length?' | ещё в сцене: '+q.inn.map(i=>script.cast[i]).join(', '):''}${q.crowd?' | массовка: '+(q.crowd>1?'много':'немного'):''}`;
  let x=`${script.title}\n${V?'Вертикально 9:16':'Горизонтально 16:9'}\n`,si=-1;sh.forEach((q,i)=>{if(q.si!=si){si=q.si;x+=`\nШаг ${si+1}. ${STEPS[si].t}\n`}x+=line(q,i)+'\n'});
  x+='\nПОРЯДОК СЪЁМКИ: место, потом линза\n';const g={};sh.forEach((q,i)=>(g[q.loc+'|'+q.lens]??=[]).push(line(q,i)));
  for(const l of new Set(sh.map(q=>q.loc)))for(const f of LENSES)if(g[l+'|'+f])x+=`\n${locName(script,l)}, линза ${LENS[f]}\n${g[l+'|'+f].join('\n')}\n`;return x}
const IRR={павел:'Павл',петр:'Петр',лев:'Льв',пес:'Пс'};
function forms(n){const x=n.trim(),l=norm(x),E=(b,a)=>a.map(e=>b+e),b=x.slice(0,-1),p=l.slice(-2,-1);if(!/^[а-яё]+$/i.test(x)||/[оеуиыэю]$/.test(l))return[x,x,x,x,x,x];
  if(IRR[l])return[x,...E(IRR[l],['а','у','а',l=='лев'?'ом':'ом','е'])];if(/а$/.test(l)){const h=/[гкхжчшщ]/.test(p);return[x,b+(h?'и':'ы'),b+'е',b+'у',b+(/[жчшщц]/.test(p)?'ей':'ой'),b+'е']}
  if(/я$/.test(l))return p=='и'?[x,b+'и',b+'и',b+'ю',b+'ей',b+'и']:[x,b+'и',b+'е',b+'ю',b+'ей',b+'е'];if(/й$/.test(l))return[x,b+'я',b+'ю',b+'я',b+'ем',b+(p=='и'?'и':'е')];if(/ь$/.test(l))return/(?:любовь|нинель|рахиль|юдифь|адель|мать|дочь)$/.test(l)?[x,b+'и',b+'и',x,x+'ю',b+'и']:[x,b+'я',b+'ю',b+'я',b+'ем',b+'е'];
  return[x,x+'а',x+'у',x+'а',x+(/[жчшщц]$/.test(l)?'ем':/(?:[а-я]{2}[оеё]в|[а-я]ин)$/.test(l)&&!/^(?:мартин|константин|валентин|августин)$/.test(l)?'ым':'ом'),x+'е']}
function rename(text,a,b){if(/\s/.test(a.trim())||/\s/.test(b.trim())){const r=nameRx(a);if(!r)return text;return repl(text,r,()=>b)}const A=forms(a).map(norm),B=forms(b),r=nameRx(a);if(!r)return text;return repl(text,r,(m,bef)=>{const w=norm(m),c=A.map((f,i)=>f==w?i:-1).filter(i=>i>=0);if(!c.length)return m;
    let k=c[0];if(c.length>1){const pr=(norm(bef).match(/([а-я]+)\s*$/)||[])[1]||'';const gen=/^(?:у|от|из|без|для|до|с|со|около|после|возле|мимо|вокруг|против|кроме|ради|голос|лицо|рука|руку|руки|глаза|взгляд|дом|комната|имя)$/.test(pr),loc=/^(?:в|на|о|об|при)$/.test(pr);k=c.includes(1)&&gen?1:c.includes(5)&&loc?5:c.includes(3)&&!gen?3:c.includes(2)?2:c[0]}
    return m==m.toUpperCase()&&m.length>1?B[k].toUpperCase():B[k]})}
function repl(text,r,f){const z=norm(text);if(z.length!==text.length)return text;let out='',at=0;for(const m of z.matchAll(new RegExp(r,'g'))){const w=f(text.substr(m.index,m[0].length),text.slice(0,m.index));out+=text.slice(at,m.index);if(/^[аоуэиАОУЭИ]/.test(w))out=out.replace(/(?<![а-яё])([оО])(\s+)$/i,'$1б$2');else out=out.replace(/(?<![а-яё])([оО])б(\s+)$/i,'$1$2');out+=w;at=m.index+m[0].length}return out+text.slice(at)}
// имена, которых нет среди героев
const KNOWN=new Set(norm('Александр Алексей Алёна Алина Алиса Алла Анастасия Анатолий Андрей Анна Антон Аня Арина Артём Артур Богдан Борис Вадим Валентин Валентина Валерий Валерия Варвара Василий Вася Вера Вероника Виктор Виктория Виталий Влад Владимир Владислав Володя Вячеслав Галина Геннадий Георгий Глеб Глория Григорий Гриша Даниил Данил Дарья Даша Денис Диана Дима Дмитрий Ева Евгений Евгения Егор Екатерина Елена Елизавета Жанна Женя Захар Зина Зоя Иван Игорь Илья Инна Ира Ирина Карина Катя Кирилл Кира Кристина Ксения Ксюша Лариса Лев Лена Леонид Лера Лёша Лиза Люба Людмила Макс Максим Маргарита Марина Мария Марк Марта Маша Милана Михаил Миша Надежда Настя Наталья Наташа Никита Николай Нина Оксана Олег Олеся Ольга Оля Павел Паша Пётр Петя Полина Рома Роман Рита Руслан Саша Света Светлана Семён Сергей Серёжа Слава Соня София Софья Станислав Стас Степан Таня Татьяна Тимофей Тимур Фёдор Филипп Эдуард Юлия Юля Юра Юрий Яна Ярослав Карлос Мария Хуан Педро Хосе Кармен Джон Том Майк').split(' '));
function strangers(script){const c=script.cast||[],n=new Map,known=w=>c.some(x=>{const r=nameRx(x);return r&&new RegExp('^'+r+'$').test(norm(w))});for(const s of script.steps||[])for(const m of String(s.text||'').matchAll(/(?<![А-Яа-яЁё-])([А-ЯЁ][а-яё]{2,})(?![а-яё-])/g)){const w=m[1];if(/^(?:вер|надежд|слав|роман|лев|рит|марк|май|влад)/.test(norm(w))&&/(?:^|[.!?…»"\n–—-])\s*$/.test(String(s.text).slice(0,m.index)))continue;for(const k of KNOWN){if(forms(k).slice(0,6).some(f=>norm(f)==norm(w))){const t=[...k][0].toUpperCase()+k.slice(1);if(!known(t)&&!known(w))n.set(t,(n.get(t)||0)+1);break}}}
  return[...n].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,3)}
const api={forms,rename,strangers,nameRx,norm,named:(c,s)=>c.map((n,i)=>{const r=nameRx(n),m=r&&new RegExp(r).exec(norm(s));return m?[m.index,m[0].length]:null}),ACTS,MOODS,WX,TIMES,TALK,MODES,FORMATS,cleanVid,STEPS,SIZES,GRADES,KINDS,ANGLES,AEL,MOVES,LENS,LENSES,LOCS,PROPS,split,classify,reconcile,plan,planText,distFor,sizeFor,sensor,dims,fmtDist,stepTarget,okJoin,locName,like,INDOOR};
if(typeof module!=='undefined')module.exports=api;else root.E=api})(typeof window!=='undefined'?window:globalThis);
