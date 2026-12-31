(()=>{
"use strict";
const $=s=>document.querySelector(s),SIZE=10,COUNT=100;
let units=Array(COUNT).fill(null),selected=-1,turn="mafia",active=false,ended=false,ability="",winnerColor="white",forward={x:0,y:1},tapCount=0,tapTimer=0,hintTimer=0,turnNo=0,backupCooldown=0,history=[];
const assets={businessman:"https://mint.gg/free-3d-models/png/low-poly-businessman-character.png?v=2026-12-18",woman:"https://mint.gg/free-3d-models/png/low-poly-young-woman.png?v=2026-12-09",police:"https://mint.gg/free-3d-models/png/low-poly-police-officer.png?v=2026-12-09",swat:"https://mint.gg/free-3d-models/png/low-poly-swat-officer.png?v=2026-12-18"};
const defs={
 boss:{name:"Босс мафии",asset:"businessman",team:"mafia",move:"king",ability:"Пистолет · выстрел вперёд"},
 wife:{name:"Жена босса",asset:"woman",team:"mafia",move:"queen",ability:"Подкрепление · 4 нажатия"},
 fixer:{name:"Помощник по отмыванию",asset:"businessman",team:"mafia",move:"rook",ability:"Выстрел / телепортация"},
 truck:{name:"Бронированный грузовик",vehicle:"armored",team:"mafia",move:"bishop",ability:"Пулемёт по прямой"},
 agent:{name:"Спецагент мафии",asset:"swat",team:"mafia",move:"knight",ability:"Обмен местами"},
 thug:{name:"Боец мафии",asset:"businessman",team:"mafia",move:"pawn",ability:"Выстрел до 3 клеток"},
 commander:{name:"Командир полиции",asset:"police",team:"police",move:"king",ability:"Только обычный ход короля"},
 policeTruck:{name:"Броневик полиции с миниганом",vehicle:"police",team:"police",move:"queen",ability:"Миниган по прямой"},
 swat:{name:"Боец SWAT",asset:"swat",team:"police",move:"bishop",ability:"Тактический выстрел по диагонали"},
 cityCop:{name:"Городской полицейский",asset:"police",team:"police",move:"knight",ability:"Задержание"},
 pistolCop:{name:"Полицейский с пистолетом",asset:"police",team:"police",move:"rook",ability:"Выстрел до 2 клеток"},
 officer:{name:"Полицейский",asset:"police",team:"police",move:"pawn",ability:"Обычный ход"}
};
function idx(x,y){return y*SIZE+x}function xy(i){return{x:i%SIZE,y:Math.floor(i/SIZE)}}function inside(x,y){return x>=0&&x<SIZE&&y>=0&&y<SIZE}
function makeUnit(role,extra={}){return {role,team:defs[role].team,hp:1,...extra}}
function roleFor(p,team){if(team==="mafia")return ({king:"boss",queen:"wife",rook:"fixer",bishop:"truck",knight:"agent",pawn:"thug",rider:"agent",archer:"thug"})[p.type]||"thug";return ({king:"commander",queen:"policeTruck",rook:"pistolCop",bishop:"swat",knight:"cityCop",pawn:"officer",rider:"cityCop",archer:"pistolCop"})[p.type]||"officer"}
function build(d){
 units=Array(COUNT).fill(null);selected=-1;ability="";ended=false;turn="mafia";turnNo=0;backupCooldown=0;tapCount=0;
 winnerColor=d.winner||"white";forward=winnerColor==="white"?{x:0,y:-1}:winnerColor==="black"?{x:0,y:1}:winnerColor==="red"?{x:-1,y:0}:{x:1,y:0};
 for(let i=0;i<64;i++){const p=d.board?.[i];if(!p)continue;const team=p.team===winnerColor?"mafia":"police";const role=roleFor(p,team),x=i%8+1,y=Math.floor(i/8)+1;units[idx(x,y)]=makeUnit(role,{sourceType:p.type,sourceTeam:p.team})}
 const k=d.capturedIndex||0,kx=k%8+1,ky=Math.floor(k/8)+1;
 if(!units[idx(kx,ky)])units[idx(kx,ky)]=makeUnit("commander");
 else{const spot=findFreeNear(kx,ky);if(spot>=0)units[spot]=makeUnit("commander")}
 // Keep the winning king as the mafia boss; the captured king returns as the police commander in the modern era.
 if(!units.some(u=>u?.role==="boss")){const spot=findFreeNear(5,8);if(spot>=0)units[spot]=makeUnit("boss")}
 if(!units.some(u=>u?.role==="commander")){const spot=findFreeNear(5,2);if(spot>=0)units[spot]=makeUnit("commander")}
 active=true;show();render();const intro=$("#futureIntro");if(intro){intro.classList.remove("hidden");setTimeout(()=>intro.classList.add("hidden"),3200)}
}
function findFreeNear(x,y){for(let r=0;r<5;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const xx=x+dx,yy=y+dy;if(inside(xx,yy)&&!units[idx(xx,yy)])return idx(xx,yy)}return -1}
function show(){document.querySelector(".game")?.classList.add("hidden");document.querySelector(".learn")?.classList.add("hidden");document.querySelector(".history")?.classList.add("hidden");$("#futureMode")?.classList.remove("hidden");$("#futureToggle")?.classList.add("active")}
function hide(){document.querySelector(".game")?.classList.remove("hidden");document.querySelector(".learn")?.classList.remove("hidden");document.querySelector(".history")?.classList.remove("hidden");$("#futureMode")?.classList.add("hidden");$("#futureToggle")?.classList.remove("active")}
function hint(){const el=$("#futureHint");if(!el)return;el.textContent="Чтобы вызвать подкрепление, нажмите на королеву 4 раза подряд.";el.classList.add("visible");clearTimeout(hintTimer);hintTimer=setTimeout(()=>el.classList.remove("visible"),30000)}
function wifeTap(i){const now=Date.now();if(now-tapTimer>2500)tapCount=0;tapTimer=now;tapCount++;hint();if(tapCount===2){selected=-1;$("#futureStatus").textContent="Выбор королевы отменён. Нажмите ещё два раза для подкрепления."}if(tapCount>=4){tapCount=0;if(backupCooldown>0){$("#futureStatus").textContent="Подкрепление пока недоступно: подождите ещё "+backupCooldown+" хода(ов).";return}const w=xy(i),spots=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const x=w.x+dx,y=w.y+dy;if(inside(x,y)&&!units[idx(x,y)])spots.push(idx(x,y));if(spots.length===2)break}if(!spots.length){$("#futureStatus").textContent="Рядом с королевой нет места для грузовиков!";return}spots.forEach(s=>units[s]=makeUnit("truck",{reinforcement:true}));backupCooldown=5;selected=-1;$("#futureStatus").textContent="Подкрепление прибыло! Бронированные грузовики на месте.";render();}}
function rayClear(from,to){const a=xy(from),b=xy(to),dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y);let x=a.x+dx,y=a.y+dy;while(x!==b.x||y!==b.y){if(units[idx(x,y)])return false;x+=dx;y+=dy}return true}
function legal(from,to){if(from===to||!units[from]||units[from].stunned>0||units[to]?.team===units[from].team)return false;const p=units[from],m=defs[p.role].move,a=xy(from),b=xy(to),dx=b.x-a.x,dy=b.y-a.y,ax=Math.abs(dx),ay=Math.abs(dy);if(m==="king")return Math.max(ax,ay)===1;if(m==="knight")return ax*ay===2;if(m==="queen"||m==="rook"||m==="bishop"){const ok=m==="queen"?(dx===0||dy===0||ax===ay):m==="rook"?(dx===0||dy===0):(ax===ay);return ok&&rayClear(from,to)}if(m==="pawn"){const dir=p.team==="mafia"?forward:{x:-forward.x,y:-forward.y};if(units[to])return dir.x===0?(ax===1&&dy===dir.y):(ay===1&&dx===dir.x);return dx===dir.x&&dy===dir.y}return false}
function lineDirection(from,to,diagonal=false,max=9,forwardOnly=false,excludeForward=false){const a=xy(from),b=xy(to),dx=b.x-a.x,dy=b.y-a.y,ax=Math.abs(dx),ay=Math.abs(dy);if(diagonal?ax!==ay:!(dx===0||dy===0))return false;const dist=Math.max(ax,ay);if(!dist||dist>max)return false;const sx=Math.sign(dx),sy=Math.sign(dy);if(forwardOnly&&(sx!==forward.x||sy!==forward.y))return false;if(excludeForward&&sx===forward.x&&sy===forward.y)return false;return rayClear(from,to)}
function finishAction(){const acting=turn;selected=-1;ability="";turn=turn==="mafia"?"police":"mafia";turnNo++;if(backupCooldown>0)backupCooldown--;for(const u of units)if(u?.team===acting&&u.stunned>0)u.stunned--;render()}
function captureAt(to){const dead=units[to];if(!dead)return false;if(dead.role==="boss"||dead.role==="commander"){ended=true;const text=dead.role==="boss"?"Полиция победила! Босс мафии устранён.":"Мафия победила! Командир полиции выбыл.";$("#futureStatus").textContent=text;$("#futureResult").textContent=text;$("#futureResult").classList.remove("hidden")}units[to]=null;return true}
function doMove(from,to){if(!legal(from,to))return false;const moving=units[from];captureAt(to);units[to]=moving;units[from]=null;finishAction();return true}
function shoot(from,to,diagonal,max,forwardOnly=false,excludeForward=false){const p=units[from];if(!units[to]||units[to].team===p.team||!lineDirection(from,to,diagonal,max,forwardOnly,excludeForward)){return false}captureAt(to);finishAction();return true}
function useAbility(to){const from=selected,p=units[from];if(!p)return;let ok=false;
 if(p.role==="boss")ok=shoot(from,to,false,4,true);
 else if(p.role==="fixer"){if(ability==="teleport"){const target=units[to];if(target&&target.team==="police"&&!["boss","wife","commander"].includes(target.role)){units[to]=p;units[from]=target;finishAction();ok=true}}else ok=shoot(from,to,false,5,false,true)}
 else if(p.role==="truck")ok=shoot(from,to,false,4);
 else if(p.role==="agent"){if(units[to]?.team==="mafia"&&to!==from){[units[from],units[to]]=[units[to],units[from]];finishAction();ok=true}}
 else if(p.role==="thug")ok=shoot(from,to,false,3,true);
 else if(p.role==="policeTruck")ok=shoot(from,to,false,5);
 else if(p.role==="swat")ok=shoot(from,to,true,3);
 else if(p.role==="cityCop"){if(units[to]?.team==="mafia"&&Math.max(Math.abs(xy(to).x-xy(from).x),Math.abs(xy(to).y-xy(from).y))<=2){units[to].stunned=1;finishAction();ok=true}}
 else if(p.role==="pistolCop")ok=shoot(from,to,false,2);
 if(!ok)$("#futureStatus").textContent="Эта цель недоступна для выбранной способности.";return ok}
function clickCell(i){if(!active||ended)return;const p=units[i];if(p?.role==="wife"&&p.team==="mafia"&&turn==="mafia"&&!ability){wifeTap(i);if(tapCount===2||tapCount===0){selected=-1;render();return}selected=i;render();return}
 if(ability){useAbility(i);return}
 if(selected<0){if(p&&p.team===turn){selected=i;render()}return}
 if(selected===i){selected=-1;render();return}
 if(units[selected]?.team===turn&&p?.team===turn){selected=i;render();return}
 if(doMove(selected,i))return;
 if(p&&p.team===turn){selected=i;render();return}
 $("#futureStatus").textContent="Так сюда нельзя переместиться. Выбери подсвеченную клетку.";
}
function abilityButtons(){const p=units[selected],wrap=$("#futureAbilities");wrap.replaceChildren();if(!p||p.team!==turn)return;const add=(label,kind)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>{ability=kind;$("#futureStatus").textContent="Выбери цель способности на поле.";};wrap.append(b)};
 if(p.role==="boss")add("Выстрел вперёд","shoot");
 if(p.role==="fixer"){add("Стрелять вбок / назад","shoot");add("Телепортировать врага","teleport")}
 if(p.role==="truck")add("Пулемёт","shoot");
 if(p.role==="agent")add("Обмен местами","swap");
 if(p.role==="thug")add("Выстрел до 3 клеток","shoot");
 if(p.role==="policeTruck")add("Миниган","shoot");
 if(p.role==="swat")add("Выстрел SWAT","shoot");
 if(p.role==="cityCop")add("Задержать","cuff");
 if(p.role==="pistolCop")add("Пистолет","shoot");
}
function render(){const root=$("#futureBoard");if(!root)return;root.replaceChildren();for(let i=0;i<COUNT;i++){const c=document.createElement("button");c.type="button";c.className="future-cell "+((Math.floor(i/SIZE)+i%SIZE)%2?"road":"sidewalk");if(selected===i)c.classList.add("selected");const u=units[i];if(u){const d=defs[u.role],piece=document.createElement(d.vehicle?"span":"img");piece.className="future-piece "+u.team+(d.vehicle?" future-vehicle "+(d.vehicle==="police"?"police-vehicle":"armored-vehicle"):"");if(d.asset){piece.src=assets[d.asset];piece.alt=d.name;piece.loading="lazy";piece.draggable=false;}c.append(piece);c.title=d.name+(u.stunned?" · задержан":"")}c.setAttribute("aria-label",u?defs[u.role].name:"Городская клетка");c.onclick=()=>clickCell(i);root.append(c)}$("#futureTurn").textContent=turn==="mafia"?"Ход мафии":"Ход полиции";$("#futureMafiaCount").textContent=units.filter(u=>u?.team==="mafia").length;$("#futurePoliceCount").textContent=units.filter(u=>u?.team==="police").length;$("#futureStatus").textContent=$("#futureStatus").textContent||"Выбери свою фигуру.";abilityButtons()}
function startFromCapture(e){const d=e.detail;if(!d||!d.board)return;build(d)}
document.addEventListener("DOMContentLoaded",()=>{
 const panel=document.createElement("section");panel.id="futureMode";panel.className="future-panel hidden";panel.innerHTML='<div class="future-header"><div><p class="future-kicker">НОВАЯ ЭПОХА · ГОРОДСКОЙ КОНФЛИКТ</p><h2>Сотни лет спустя</h2><p>Победители стали мафией. Проигравшие — полицией.</p></div><button id="futureBack" type="button">Вернуться к шахматам</button></div><div id="futureHint" class="future-hint" role="status" aria-live="polite"></div><div class="future-score"><span>Мафия: <b id="futureMafiaCount">0</b></span><span>Полиция: <b id="futurePoliceCount">0</b></span><b id="futureTurn">Ход мафии</b></div><div class="future-city"><div class="future-skyline"><span>▥</span><span>▤</span><span>▥</span><span>▦</span><span>▤</span><span>▥</span></div><div id="futureIntro" class="future-intro"><strong>СОТНИ ЛЕТ СПУСТЯ</strong><span>Шахматная война стала городской войной…</span></div><div id="futureBoard" class="future-board"></div></div><div id="futureAbilities" class="future-abilities"></div><p id="futureStatus" class="future-status" aria-live="polite">Ожидание окончания шахматной партии…</p><div id="futureResult" class="future-result hidden"></div><p class="future-help">Выбери свою фигуру, затем клетку для хода. Особые способности появляются под полем. Королева мафии вызывает два броневика четырьмя быстрыми нажатиями. Командир полиции ходит только как обычный король.</p>';
 const game=document.querySelector(".game");if(game)game.after(panel);
 const tools=document.querySelector(".special-modes");if(tools){const b=document.createElement("button");b.id="futureToggle";b.type="button";b.textContent="Сотни лет спустя";b.title="Режим автоматически начинается после взятия короля";b.onclick=()=>{if(active)show();else $("#status").textContent="Этот режим начнётся автоматически, когда в партии будет взят король."};tools.append(b)}
 $("#futureBack").onclick=hide;
});
window.addEventListener("chess-king-captured",startFromCapture);
})();