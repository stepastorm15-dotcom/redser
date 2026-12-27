/* RED SER — screen-based app navigation */
(function(){
'use strict';
const main=document.querySelector('main');
if(!main||window.REDSER_NAV)return;
const byId=id=>document.getElementById(id);
const sections=[...main.children];
const get=(selector)=>sections.find(el=>el.matches(selector));
const welcome=get('.welcome'),adventure=byId('adventure');
const screenDefs=[
 {id:'home',title:'Главная',items:[]},
 {id:'study',title:'Учиться',items:[get('#subjects')||get('section:has(#subjects)'),byId('setup'),byId('quiz')]},
 {id:'multiplayer',title:'Мультиплеер',items:['onlineSetup','onlineRoom','onlineGame','duelSetup','duelPlay'].map(byId)},
 {id:'progress',title:'Достижения',items:[...sections.filter(el=>el.querySelector('#statCoins')), ...sections.filter(el=>el.querySelector('#dailyProgress')),byId('redserHub')]},
 {id:'shop',title:'Магазин',items:[...sections.filter(el=>el.querySelector('#hintBuy'))]},
 {id:'profile',title:'Профиль',items:[byId('redserAccountPanel')]}
];
const used=new Set();
const screens={};
const style=document.createElement('style');
style.textContent=`
#redserScreens{max-width:980px;margin:0 auto;padding:0 16px 40px}
.redser-screen{display:none;animation:redserScreenIn .18s ease-out}
.redser-screen.active{display:block}
@keyframes redserScreenIn{from{opacity:.55;transform:translateY(7px)}to{opacity:1;transform:none}}
.redser-screen-head{display:flex;align-items:center;gap:12px;margin:8px 0 16px}
.redser-screen-head h1{font-size:clamp(24px,4vw,32px);margin:0;font-weight:900}
.redser-back{background:#f1ecef;color:#5a3037;padding:10px 14px}
.redser-back:hover{background:#e8dfe3}
.redser-menu-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin:18px 0}
.redser-menu-card{min-height:132px;border:1px solid #e9e2e6;border-radius:20px;background:#fff;padding:19px;text-align:left;color:#25242a;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:7px;box-shadow:0 5px 16px #211a2510;transition:transform .15s,border-color .15s}
.redser-menu-card:hover{background:#fff8f8;border-color:#d94b56;transform:translateY(-2px)}
.redser-menu-card .menu-icon{font-size:34px;line-height:1}
.redser-menu-card strong{font-size:19px}
.redser-menu-card small{font-size:13px;color:#77747c;font-weight:500;line-height:1.35}
.redser-home-welcome{margin-bottom:14px}
.redser-home-summary{display:flex;flex-wrap:wrap;gap:9px;margin:12px 0}
.redser-home-pill{background:#fff;border:1px solid #e9e6e9;border-radius:14px;padding:9px 13px;font-size:13px;color:#655d66}
.redser-home-pill b{color:#25242a}
#redserScreens .panel{margin-top:14px}
@media(max-width:540px){#redserScreens{padding:0 12px 30px}.redser-menu-grid{gap:9px}.redser-menu-card{min-height:122px;padding:14px}.redser-menu-card strong{font-size:17px}}
@media(min-width:700px){.redser-menu-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
`;
document.head.append(style);
const host=document.createElement('div');host.id='redserScreens';
main.replaceWith(host);
function makeScreen(id,title){
 const screen=document.createElement('section');screen.className='redser-screen';screen.id='redserScreen-'+id;
 const head=document.createElement('div');head.className='redser-screen-head';
 const back=document.createElement('button');back.className='redser-back';back.type='button';back.textContent='← Главная';back.addEventListener('click',()=>show('home'));
 const h=document.createElement('h1');h.textContent=title;head.append(back,h);screen.append(head);host.append(screen);screens[id]=screen;return screen;
}
const home=makeScreen('home','RED SER');
if(welcome){welcome.classList.add('redser-home-welcome');home.append(welcome);used.add(welcome);}
if(adventure){home.append(adventure);used.add(adventure);}
const menu=document.createElement('div');menu.className='redser-menu-grid';home.append(menu);
const cards=[
 ['study','📚','Учиться','Предметы, школьные темы и задания'],
 ['multiplayer','🌐','Мультиплеер','Играй с друзьями онлайн или на одном устройстве'],
 ['progress','🏆','Достижения','Прогресс, миссии, серия и награды'],
 ['shop','🪙','Магазин','Покупай подсказки и открывай предметы'],
 ['profile','👤','Профиль','Аккаунт, сохранение и настройки']
];
cards.forEach(([id,icon,title,desc])=>{
 const b=document.createElement('button');b.type='button';b.className='redser-menu-card';b.innerHTML='<span class="menu-icon">'+icon+'</span><strong>'+title+'</strong><small>'+desc+'</small>';b.addEventListener('click',()=>show(id));menu.append(b);
});
const summary=document.createElement('div');summary.className='redser-home-summary';
summary.innerHTML='<div class="redser-home-pill">🪙 Монеты: <b id="redserHomeCoins">0</b></div><div class="redser-home-pill">⭐ Верных ответов: <b id="redserHomeCorrect">0</b></div><div class="redser-home-pill">🔥 Серия: <b id="redserHomeStreak">0</b></div>';
home.append(summary);
screenDefs.slice(1).forEach(def=>{
 const screen=makeScreen(def.id,def.title);
 (def.items||[]).filter(Boolean).forEach(el=>{if(used.has(el))return;screen.append(el);used.add(el);});
});
/* Preserve any future/unknown main sections in a clearly named extras screen. */
const leftovers=sections.filter(el=>!used.has(el)&&el!==welcome);
if(leftovers.length){
 const extra=makeScreen('more','Дополнительно');
 leftovers.forEach(el=>{extra.append(el);used.add(el);});
}
function show(id){
 const target=screens[id]||home;
 Object.values(screens).forEach(s=>s.classList.toggle('active',s===target));
 try{sessionStorage.setItem('redserActiveScreen',id);}catch(e){}
 window.scrollTo({top:0,behavior:'instant'});
 updateSummary();
}
function updateSummary(){
 const put=(id,value)=>{const el=byId(id);if(el)el.textContent=String(value??0);};
 put('redserHomeCoins',byId('coinTop')?.textContent||0);
 put('redserHomeCorrect',byId('statCorrect')?.textContent||0);
 put('redserHomeStreak',(byId('streakValue')?.textContent||'0').replace(/[^0-9]/g,'')||0);
}
window.REDSER_NAV={show,home:()=>show('home')};
document.addEventListener('redser:account-ready',()=>show('home'));
if(byId('advGo'))byId('advGo').addEventListener('click',()=>show('study'));
const brand=document.querySelector('.brand');if(brand){brand.style.cursor='pointer';brand.title='На главную';brand.addEventListener('click',()=>show('home'));}
show('home');
})();
