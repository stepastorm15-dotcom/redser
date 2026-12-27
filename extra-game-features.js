/* RED SER — дополнительные игровые системы v1 */
(function(){
'use strict';
const KEY='redserExtraGame_v1';
const defaults={combo:0,bestCombo:0,totalCorrect:0,weekPoints:0,weekKey:'',pet:'🐦',processed:[],sessions:0,bestPercent:0};
let state;
try{state={...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch(e){state={...defaults};}
const $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const week=()=>{const d=new Date(),u=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));u.setUTCDate(u.getUTCDate()+4-(u.getUTCDay()||7));const y=u.getUTCFullYear(),s=new Date(Date.UTC(y,0,1));return y+'-W'+Math.ceil((((u-s)/86400000)+1)/7)};
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){} render();}
function ensureWeek(){const w=week();if(state.weekKey!==w){state.weekKey=w;state.weekPoints=0;}}
const pets=[{emoji:'🐦',name:'Красный воробей',need:0},{emoji:'🦊',name:'Хитрая лиса',need:10},{emoji:'🐼',name:'Панда-учёный',need:25},{emoji:'🐸',name:'Лягушка-исследователь',need:50},{emoji:'🦉',name:'Сова-мудрец',need:100},{emoji:'🐲',name:'Дракон знаний',need:200},{emoji:'🦄',name:'Единорог легенд',need:350},{emoji:'🐙',name:'Осьминог-гений',need:500}];
const milestones=[{n:3,label:'Разгон',emoji:'⚡'},{n:5,label:'Комбо-мастер',emoji:'🔥'},{n:10,label:'Без остановки',emoji:'🌟'}];
function league(){const p=state.weekPoints;return p>=100?'Алмазная':p>=60?'Золотая':p>=30?'Серебряная':p>=10?'Бронзовая':'Начинающая';}
function render(){
 const host=$('redserExtraGame');if(!host)return;ensureWeek();
 $('rgCombo').textContent=state.combo;
 $('rgBest').textContent=state.bestCombo;
 $('rgTotal').textContent=state.totalCorrect;
 $('rgWeek').textContent=state.weekPoints+' XP · '+league();
 const next=[10,30,60,100].find(x=>state.weekPoints<x);
 $('rgLeagueHint').textContent=next?'До следующей лиги: '+(next-state.weekPoints)+' XP':'Высшая лига достигнута!';
 $('rgPets').innerHTML=pets.map(p=>{const open=state.totalCorrect>=p.need,chosen=state.pet===p.emoji;return '<button type="button" class="rg-pet '+(open?'':'locked')+' '+(chosen?'chosen':'')+'" data-pet="'+p.emoji+'" '+(!open?'disabled':'')+'><span>'+ (open?p.emoji:'🔒')+'</span><b>'+p.name+'</b><small>'+(open?(chosen?'Выбран':'Выбрать'):'Нужно '+p.need+' верных')+'</small></button>';}).join('');
 $('rgPets').querySelectorAll('[data-pet]').forEach(b=>b.addEventListener('click',()=>{state.pet=b.dataset.pet;save();toastExtra('Питомец выбран! '+state.pet);}));
 $('rgMilestones').innerHTML=milestones.map(m=>'<div class="rg-medal '+(state.bestCombo>=m.n?'earned':'')+'"><span>'+(state.bestCombo>=m.n?m.emoji:'🔒')+'</span><b>'+m.label+'</b><small>'+m.n+' верных подряд</small></div>').join('');
}
function toastExtra(msg){const t=$('toast');if(t){t.textContent=msg;t.style.display='block';setTimeout(()=>t.style.display='none',1900);}}
function addPanel(){
 if($('redserExtraGame'))return;
 const panel=document.createElement('section');panel.id='redserExtraGame';panel.className='panel';
 panel.innerHTML='<h2 style="margin-top:0">🎮 Игровой клуб RED SER</h2><p class="muted">Новые рекорды, лиги и питомцы. Всё сохраняется на этом устройстве.</p><div class="rg-stats"><div class="rg-stat"><b id="rgCombo">0</b><span>Текущее комбо</span></div><div class="rg-stat"><b id="rgBest">0</b><span>Лучшее комбо</span></div><div class="rg-stat"><b id="rgTotal">0</b><span>Верных в клубе</span></div><div class="rg-stat"><b id="rgWeek">0 XP</b><span>Недельная лига</span></div></div><div class="rg-league"><b>🏆 Лига недели</b><p id="rgLeagueHint" class="muted">Играй и набирай очки, чтобы подняться выше.</p></div><h3>🔥 Медали за серии</h3><div id="rgMilestones" class="rg-medals"></div><h3>🐾 Коллекция питомцев</h3><p class="muted">Открывай новых спутников за правильные ответы. Выбранный питомец сохраняется.</p><div id="rgPets" class="rg-pets"></div>';
 const hub=$('redserHub');if(hub)hub.insertAdjacentElement('afterend',panel);else $('setup')?.insertAdjacentElement('afterend',panel);
 const style=document.createElement('style');style.textContent='#redserExtraGame .rg-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}#redserExtraGame .rg-stat{background:#faf8fa;border-radius:13px;padding:12px;text-align:center;min-width:0}#redserExtraGame .rg-stat b{display:block;font-size:21px}#redserExtraGame .rg-stat span{font-size:11px;color:var(--muted)}#redserExtraGame .rg-league{margin:12px 0;padding:13px;border-radius:14px;background:linear-gradient(110deg,#fff3d8,#fff9ed)}#redserExtraGame .rg-league p{margin:4px 0 0}#redserExtraGame h3{font-size:16px;margin:17px 0 9px}#redserExtraGame .rg-medals,#redserExtraGame .rg-pets{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px}#redserExtraGame .rg-medal,#redserExtraGame .rg-pet{border:1px solid var(--line);border-radius:13px;background:#fff;padding:10px 6px;text-align:center;color:var(--ink);display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}#redserExtraGame .rg-medal span,#redserExtraGame .rg-pet span{font-size:25px}#redserExtraGame .rg-medal small,#redserExtraGame .rg-pet small{font-size:10px;color:var(--muted)}#redserExtraGame .rg-medal.earned{background:#fff8df;border-color:#e8c66d}#redserExtraGame .rg-pet.chosen{border:2px solid var(--red);background:#fff3f4}#redserExtraGame .rg-pet.locked{opacity:.5;background:#f4f2f4}#redserExtraGame .rg-pet:disabled{cursor:not-allowed}@media(max-width:540px){#redserExtraGame .rg-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}';
 document.head.appendChild(style);render();
}
function onNotice(){
 const notice=$('quizNotice');if(!notice)return;
 const text=notice.textContent||'';
 if(text.startsWith('Верно!')){
  const q=$('question')?.textContent||'',n=$('qNumber')?.textContent||'',key=n+'|'+q;
  if(state.processed.includes(key))return;
  state.processed.push(key);if(state.processed.length>80)state.processed=state.processed.slice(-40);
  state.combo++;state.bestCombo=Math.max(state.bestCombo,state.combo);state.totalCorrect++;ensureWeek();state.weekPoints+=1;
  const milestone=milestones.find(m=>m.n===state.combo);
  save();if(milestone)toastExtra(milestone.emoji+' Серия '+state.combo+'! Новая медаль: '+milestone.label);
 }else if(text.startsWith('Пока неверно')){
  if(state.combo){state.combo=0;save();}
 }else if(text.startsWith('Верных ответов:')){
  const match=text.match(/Верных ответов:\s*(\d+)\s+из\s+(\d+)/);
  if(match){state.sessions++;state.bestPercent=Math.max(state.bestPercent,Math.round(Number(match[1])/Math.max(1,Number(match[2]))*100));save();}
 }
}
function init(){
 addPanel();
 const notice=$('quizNotice');if(notice){new MutationObserver(onNotice).observe(notice,{childList:true,characterData:true,subtree:true});}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}});
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
