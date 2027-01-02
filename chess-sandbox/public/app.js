const $=s=>document.querySelector(s),symbols={white:{king:"♔",queen:"♕",rook:"♖",bishop:"♗",knight:"♘",pawn:"♙",rider:"⚔",archer:"➶",flagbearer:"⚑",darkKnight:"⚔",scp096:"",toymaker:"♛",chameleon:"◈",golem:"♟",eye:"◉",tower:"♜",crown:"♛",scales:"⚖",flower:"✿",potion:"⚗",trident:"♆",horn:"📯",portalMage:"◉",tree:"♣"},black:{king:"♚",queen:"♛",rook:"♜",bishop:"♝",knight:"♞",pawn:"♟",rider:"⚔",archer:"➶",flagbearer:"⚑",darkKnight:"⚔",scp096:"",toymaker:"♛",chameleon:"◈",golem:"♟",eye:"◉",tower:"♜",crown:"♛",scales:"⚖",flower:"✿",potion:"⚗",trident:"♆",horn:"📯",portalMage:"◉",tree:"♣"},green:{king:"♔",queen:"♕",rook:"♖",bishop:"♗",knight:"♘",pawn:"♙",rider:"⚔",archer:"➶",flagbearer:"⚑",darkKnight:"⚔",scp096:"",toymaker:"♛",chameleon:"◈",golem:"♟",eye:"◉",tower:"♜",crown:"♛",scales:"⚖",flower:"✿",potion:"⚗",trident:"♆",horn:"📯",portalMage:"◉",tree:"♣"},red:{king:"♔",queen:"♕",rook:"♖",bishop:"♗",knight:"♘",pawn:"♙",rider:"⚔",archer:"➶",flagbearer:"⚑",darkKnight:"⚔",scp096:"",toymaker:"♛",chameleon:"◈",golem:"♟",eye:"◉",tower:"♜",crown:"♛",scales:"⚖",flower:"✿",potion:"⚗",trident:"♆",horn:"📯",portalMage:"◉",tree:"♣",levi:"♟",cat:"🐈"}};let specialAim="",portalPhase=0,portalFrom=-1,portalTapIndex=-1,portalTapCount=0,portalTapAt=0,toyDuel=null,board=[],dead=new Set(),active="white",mode="solo",tool="move",selected=-1,room=null,owner=false,team="white",socket=null,arrows={},botEnabled=false,botThinking=false,botStyle="aware",roomAI={white:"off",black:"off",green:"off",red:"off"},roomTeamCount=4,roomPlayers=[],roomBotThinking=false,roomBotKey="",roomServerAI=false,moveHistory=[],lastMove=null,gameOver=false,epTarget=-1,flipped=false,soundEnabled=true,capturedPieces=[],capturedMarks=new Set(),undoStack=[],redoStack=[],castleRights={whiteK:true,whiteQ:true,blackK:true,blackQ:true},snakeEnabled=false,snakeTeam="white",snakeBody=[],snakePieces=[],restaurantRaiders={},restaurantBotLossPending=false,restaurantBotRiskRolled=false,restaurantDefeatedGuards=[],restaurantSelected=-1,leviAiming=false,catAiming=false,leviTapIndex=-1,leviTapCount=0,leviTapAt=0,restaurantEnabled=false,restaurantTeam="white",restaurantPhase="guards",restaurantNote="Охрана закрывает вход: впереди две ладьи-охранника.",boardResetAt=0;
function snapshot(){return {board:board.map(p=>p?{...p}:null),dead:[...dead],active,lastMove:lastMove?{...lastMove}:null,epTarget,castleRights:{...castleRights},gameOver,moveHistory:moveHistory.map(m=>({...m})),capturedPieces:capturedPieces.map(p=>({...p})),capturedMarks:[...capturedMarks],snakeEnabled,snakeTeam,snakeBody:[...snakeBody],snakePieces:snakePieces.map(p=>({...p})),restaurantEnabled,restaurantTeam,restaurantPhase,restaurantNote,restaurantRaiders:Object.fromEntries(Object.entries(restaurantRaiders).map(([k,p])=>[k,p?{...p}:p])),restaurantDefeatedGuards:[...restaurantDefeatedGuards],restaurantBotLossPending,restaurantBotRiskRolled}}
function saveUndo(){undoStack.push(snapshot());if(undoStack.length>100)undoStack.shift();redoStack=[]}
function saveLocalState(){if(mode==="multi")return;try{localStorage.setItem("chessSandboxSave",JSON.stringify({board,dead:[...dead],active,mode,lastMove,epTarget,castleRights,gameOver,moveHistory,capturedPieces,capturedMarks:[...capturedMarks],flipped,soundEnabled,restaurantEnabled,restaurantTeam,restaurantPhase,restaurantNote,restaurantRaiders:Object.fromEntries(Object.entries(restaurantRaiders).map(([k,p])=>[k,p?{...p}:p])),restaurantDefeatedGuards:[...restaurantDefeatedGuards],restaurantBotLossPending,restaurantBotRiskRolled}))}catch{}}
function restoreSnapshot(s){board=s.board.map(p=>p?{...p}:null);dead=new Set(s.dead);active=s.active;lastMove=s.lastMove;epTarget=s.epTarget;castleRights={...s.castleRights};gameOver=s.gameOver;moveHistory=s.moveHistory.map(m=>({...m}));capturedPieces=(s.capturedPieces||[]).map(p=>({...p}));capturedMarks=new Set(s.capturedMarks||[]);snakeEnabled=!!s.snakeEnabled;snakeTeam=s.snakeTeam||"white";snakeBody=[...(s.snakeBody||[])];snakePieces=(s.snakePieces||[]).map(p=>({...p}));restaurantEnabled=false;restaurantTeam=s.restaurantTeam||restaurantTeam;restaurantPhase=s.restaurantPhase||"guards";restaurantNote=s.restaurantNote||"Охрана закрывает вход: впереди две ладьи-охранника.";restaurantRaiders=Object.fromEntries(Object.entries(s.restaurantRaiders||{}).map(([k,p])=>[k,p?{...p}:p]));restaurantDefeatedGuards=[...(s.restaurantDefeatedGuards||[])];restaurantBotLossPending=!!s.restaurantBotLossPending;restaurantBotRiskRolled=!!s.restaurantBotRiskRolled;if(Array.isArray(s.capturedPieces))capturedPieces=s.capturedPieces.map(p=>({...p}));restaurantSelected=-1;const resetBtn=$("#resetBtn");if(resetBtn)resetBtn.disabled=mode==="multi"&&!owner;const restaurantBtn=$("#restaurantToggle");if(restaurantBtn){restaurantBtn.textContent="Вкусно — и точка: "+(restaurantEnabled?"вкл.":"выкл.");restaurantBtn.classList.toggle("active",restaurantEnabled)}renderRestaurant();const snakeBtn=$("#snakeToggle");if(snakeBtn){snakeBtn.textContent="Змейка: "+(snakeEnabled?"вкл.":"выкл.");snakeBtn.classList.toggle("active",snakeEnabled)}selected=-1;renderHistory();renderCaptured();sync();render()}
function undo(){if(mode==="multi"&&!owner){$("#status").textContent="Отменять ходы в онлайн-комнате может только владелец.";return}if(!undoStack.length)return;redoStack.push(snapshot());restoreSnapshot(undoStack.pop());$("#status").textContent="Последнее действие отменено"}
function redo(){if(mode==="multi"&&!owner){$("#status").textContent="Повтор доступен владельцу комнаты.";return}if(!redoStack.length)return;undoStack.push(snapshot());restoreSnapshot(redoStack.pop());$("#status").textContent="Действие восстановлено"}
function validPieceData(p){if(p===null)return true;if(!p||typeof p!=="object"||Array.isArray(p)||![ "king","queen","rook","bishop","knight","pawn","rider","archer","flagbearer","levi","cat","darkKnight","scp096","toymaker","chameleon","golem","eye","tower","crown","scales","flower","potion","trident","horn","portalMage","tree"].includes(p.type)||!["white","black","green","red"].includes(p.team))return false;if(p.type==="archer")return Number.isInteger(p.ammo??3)&&(p.ammo??3)>=0&&(p.ammo??3)<=3&&Number.isInteger(p.reload??0)&&(p.reload??0)>=0&&(p.reload??0)<=3;return Number.isInteger(p.frozen??0)&&(p.frozen??0)>=0&&(p.frozen??0)<=1&&Number.isInteger(p.boost??0)&&(p.boost??0)>=0&&(p.boost??0)<=1&&Number.isInteger(p.crownAura??0)&&(p.crownAura??0)>=0&&(p.crownAura??0)<=1&&typeof (p.shieldSpent??false)==="boolean"}function validBoardData(value){return Array.isArray(value)&&value.length===64&&value.every(validPieceData)}function nextOccupiedTeam(after){if(mode==="multi")return nextRoomActive(after);const order=["white","black","green","red"],occupied=new Set(board.filter(Boolean).map(p=>p.team));for(let step=1;step<=order.length;step++){const candidate=order[(order.indexOf(after)+step)%order.length];if(occupied.has(candidate))return candidate}return order[(order.indexOf(after)+1)%order.length]}
function initial(){let b=Array(64).fill(null),back=["rook","knight","bishop","queen","king","bishop","knight","rook"];for(let x=0;x<8;x++){b[x]={type:back[x],team:"black"};b[8+x]={type:"pawn",team:"black"};b[48+x]={type:"pawn",team:"white"};b[56+x]={type:back[x],team:"white"}}return b}function recordMove(from,to,p,captured,side){const sq=i=>String.fromCharCode(97+i%8)+(8-Math.floor(i/8));const names={cat:"Кот",levi:"Леви",darkKnight:"Чёрный Рыцарь",scp096:"SCP-096 Скромник",toymaker:"Игрушечник",chameleon:"Хамелеон",golem:"Голем",king:"Король",queen:"Ферзь",rook:"Ладья",bishop:"Слон",knight:"Конь",pawn:"Пешка",rider:"Всадник",archer:"Лучник",flagbearer:"Знаменосец",eye:"Око",tower:"Башня",crown:"Корона",scales:"Весы",flower:"Цветок",potion:"Зелье",trident:"Трезубец",horn:"Рог",portalMage:"Портальщик",tree:"Древо"};moveHistory.push({side,text:(names[p.type]||p.type)+" "+sq(from)+(captured?" × ":" → ")+sq(to)+(captured?" (взятие)":"")});renderHistory()}function renderHistory(){const el=$("#moveList");if(!el)return;el.replaceChildren();if(!moveHistory.length){const li=document.createElement("li");li.className="empty";li.textContent="Ходы появятся здесь.";el.append(li);return}moveHistory.forEach((m,i)=>{const li=document.createElement("li"),number=document.createElement("span");number.textContent=(i+1)+".";li.append(number,document.createTextNode(" "+String(m?.text??"")));el.append(li)})}function renderCaptured(){const el=$("#capturedTray");if(!el)return;el.replaceChildren();if(!capturedPieces.length){const empty=document.createElement("span");empty.className="empty";empty.textContent="Пока нет";el.append(empty);return}for(const p of capturedPieces){const piece=document.createElement("span"),validTeam=["white","black","green","red"].includes(p?.team)?p.team:"unknown",validType=Object.hasOwn(symbols[validTeam]||{},p?.type)?p.type:"unknown";piece.className="captured-piece "+validTeam;piece.title=validTeam+" "+validType;if(validType==="scp096"){const img=document.createElement("img");img.src="scp096-chess-piece.webp";img.alt="SCP-096";piece.append(img)}else if(validType==="rider"||validType==="archer"||["eye","tower","crown","scales","flower","potion","trident","horn","toymaker","chameleon","golem","portalMage"].includes(validType)){piece.classList.add("piece-sprite",validType,validTeam)}else piece.textContent=symbols[validTeam]?.[validType]||"�";el.append(piece)}}function renderRestaurant(){return;const spot=$("#restaurantSpot");if(!spot)return;const note=$("#restaurantNote");if(note)note.textContent=restaurantNote;spot.classList.toggle("hidden",!restaurantEnabled);spot.classList.toggle("restaurant-white",restaurantTeam==="white");spot.classList.toggle("restaurant-black",restaurantTeam==="black");spot.classList.toggle("restaurant-green",restaurantTeam==="green");spot.classList.toggle("restaurant-red",restaurantTeam==="red");spot.dataset.phase=restaurantPhase;const names={white:"белых",black:"чёрных",green:"зелёных",red:"красных"};const subtitle=spot.querySelector("small");if(subtitle)subtitle.textContent="Ресторан на стороне команды "+(names[restaurantTeam]||"владельца");let scene=spot.querySelector(".restaurant-cutscene");if(!scene){scene=document.createElement("div");scene.className="restaurant-cutscene";scene.setAttribute("aria-live","assertive");spot.append(scene)}const scenes={"raid-won":{icon:"🚓",title:"РЕЙД УДАЛСЯ!",desc:"Босс сдался. Полиция приехала, налётчиков вывели из ресторана."},"manager-arrested":{icon:"🚨",title:"НАЛЁТЧИК АРЕСТОВАН",desc:"Управляющий вызвал полицию. Рейд завершён поражением."},"raid-lost":{icon:"🛡️",title:"РЕЙД ОТБИТ",desc:"Все налётчики выбыли. Повара защитили ресторан."}};const cut=scenes[restaurantPhase];scene.classList.toggle("active",!!(restaurantEnabled&&cut));scene.innerHTML=cut?'<span class="police-car" aria-hidden="true">'+cut.icon+'</span><b>'+cut.title+'</b><small>'+cut.desc+'</small>':"";}
function restaurantCookAttack(){
 if(!restaurantEnabled||!["boss","police"].includes(restaurantPhase))return;
 const raidTeam=mode==="multi"?team:(selected>=0&&board[selected]?board[selected].team:$("#team").value);
 if(selected<0||!board[selected]||board[selected].team!==raidTeam){$("#status").textContent="Сначала выбери свою фигуру на доске — повар атакует именно её.";return}
 saveUndo();const victim=board[selected],hp=Math.max(0,Number.isFinite(victim.hp)?victim.hp:10),left=Math.max(0,hp-10);
 if(left===0){capturedPieces.push({...victim});board[selected]=null;restaurantNote="Повар ударил сковородкой на 10 HP! Фигура выбыла из рейда."}
 else{victim.hp=left;restaurantNote="Удар сковородкой: осталось "+left+" HP."}
 selected=-1;$("#status").textContent=restaurantNote;renderCaptured();render();sync();
}
function restaurantRaidAction(action){
 if(!restaurantEnabled)return;
 const raidTeam=mode==="multi"?team:$("#team").value;
 const capturedByType=type=>capturedPieces.filter(p=>p?.team===restaurantTeam&&p.type===type).length;
 if(action==="guards"){
  if(restaurantPhase!=="guards")return;
  if(capturedByType("rook")<2){restaurantNote="Вход закрыт! Нужно захватить обе ладьи-охранника ресторана.";$("#status").textContent=restaurantNote;renderRestaurant();return}
  restaurantPhase="order";restaurantNote="Охрана побеждена. Теперь можно заказать бургер и большую картошку.";
 }else if(action==="burger"){
  if(restaurantPhase!=="order")return;
  let restored=0;
  for(let n=capturedPieces.length-1;n>=0&&restored<2;n--){
   if(capturedPieces[n]?.team!==raidTeam)continue;
   const piece=capturedPieces.splice(n,1)[0],slot=board.findIndex((p,i)=>!p&&!dead.has(i));
   if(slot<0){capturedPieces.push(piece);break}
   board[slot]={...piece};restored++;
  }
  if(restored===0){restaurantNote="В корзине нет потерянных фигур твоей команды, которые можно вернуть.";$("#status").textContent=restaurantNote;renderRestaurant();return}
  restaurantPhase="table";restaurantNote="Заказ готов! Восстановлено фигур: "+restored+". Можно занять столик.";
 }else if(action==="table"){
  if(restaurantPhase!=="table")return;
  const candidates=board.map((p,i)=>p&&p.team===raidTeam&&!["king","queen"].includes(p.type)?i:-1).filter(i=>i>=0);
  if(candidates.length<3){restaurantNote="Для дополнительного обслуживания нужны три фигуры команды (король и ферзь не учитываются).";$("#status").textContent=restaurantNote;renderRestaurant();return}
  for(let n=0;n<3;n++){const pick=Math.floor(Math.random()*candidates.length),idx=candidates.splice(pick,1)[0];capturedPieces.push({...board[idx]});board[idx]=null}
  restaurantPhase="manager";restaurantNote="Столик занят. Три фигуры ушли в оплату. Теперь можно идти к управляющему.";
 }else if(action==="manager"){
  if(restaurantPhase!=="manager")return;
  if(capturedByType("queen")<1){restaurantNote="Управляющий ещё на месте. Сначала захвати ферзя ресторана.";$("#status").textContent=restaurantNote;renderRestaurant();return}
  restaurantPhase="police";restaurantNote="Управляющий побеждён — приехала полиция! Можно попытаться уйти или направиться к директору.";
 }else if(action==="police"){
  if(restaurantPhase!=="police")return;
  restaurantNote="Полиция перекрыла выход. Продолжай рейд и доберись до кабинета директора.";
  restaurantPhase="boss";
 }else if(action==="boss"){
  if(!["police","boss"].includes(restaurantPhase))return;
  if(capturedByType("king")<1){restaurantNote="Директор ещё в кабинете. Чтобы завершить рейд, захвати короля ресторана.";$("#status").textContent=restaurantNote;renderRestaurant();return}
  restaurantPhase="raid-won";restaurantNote="РЕЙД ЗАВЕРШЁН! Директор побеждён. Команда налётчиков победила и получает бесплатную картошку.";
  gameOver=true;$("#status").textContent=restaurantNote;
 }
 renderRestaurant();renderCaptured();sync();render();
}
function spawnRestaurantCooks(){
 if(Object.values(restaurantRaiders).some(p=>p?.type==="cook")||["boss","raid-won","manager-arrested","raid-lost"].includes(restaurantPhase))return;
 for(const index of [35,36,37])if(!restaurantRaiders[index])restaurantRaiders[index]={type:"cook",team:restaurantTeam,hp:50};
}
function restaurantCookTurn(raidingTeam= (restaurantTeam==="white"?"black":"white")){
 if(["raid-won","manager-arrested","raid-lost"].includes(restaurantPhase))return;
 const cooks=Object.entries(restaurantRaiders).filter(([,p])=>p?.type==="cook");
 for(const [key,cook] of cooks){
  const from=Number(key);if(restaurantRaiders[from]!==cook)continue;
  const raiders=Object.entries(restaurantRaiders).filter(([,p])=>p&&p.team===raidingTeam&&p.type!=="cook"&&p.type!=="boss"&&p.type!=="manager");
  if(!raiders.length)break;
  const targets=raiders.map(([k,p])=>({index:Number(k),piece:p}));
  targets.sort((a,b)=>Math.max(Math.abs(a.index%8-from%8),Math.abs(Math.floor(a.index/8)-Math.floor(from/8)))-Math.max(Math.abs(b.index%8-from%8),Math.abs(Math.floor(b.index/8)-Math.floor(from/8))));
  const target=targets[0],dx=Math.sign(target.index%8-from%8),dy=Math.sign(Math.floor(target.index/8)-Math.floor(from/8));
  if(Math.max(Math.abs(target.index%8-from%8),Math.abs(Math.floor(target.index/8)-Math.floor(from/8)))<=1){
   const hp=Math.max(0,(target.piece.hp??100)-10);target.piece.hp=hp;
   if(hp===0){capturedPieces.push({...target.piece});delete restaurantRaiders[target.index];if(restaurantSelected===target.index)restaurantSelected=-1;restaurantNote="Повар ударил на 10 HP: фигура выбыла из рейда."}
   else restaurantNote="Повар атаковал! У налётчика осталось "+hp+" HP.";
  }else{
   const goalCells=new Set();
   for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
    const gx=target.index%8+ox,gy=Math.floor(target.index/8)+oy;
    if(gx>=0&&gx<8&&gy>=0&&gy<9&&!(ox===0&&oy===0))goalCells.add(gy*8+gx);
   }
   const queue=[from],prev=new Map([[from,-1]]);let goal=-1;
   for(let q=0;q<queue.length&&goal<0;q++){
    const at=queue[q];if(goalCells.has(at)&&at!==from){goal=at;break}
    for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
     if(!ox&&!oy)continue;
     const x=at%8+ox,y=Math.floor(at/8)+oy,to=y*8+x;
     if(x<0||x>=8||y<0||y>=9||(y===3&&x!==3&&x!==4)||prev.has(to)||(restaurantRaiders[to]&&to!==target.index))continue;
     prev.set(to,at);queue.push(to);
    }
   }
   if(goal>=0){let step=goal;while(prev.get(step)!==from&&prev.get(step)!==-1)step=prev.get(step);if(prev.get(step)===from){delete restaurantRaiders[from];restaurantRaiders[step]=cook}}
  }
 }
 const raidersStillInside=Object.values(restaurantRaiders).some(p=>p&&p.team!==restaurantTeam&&p.type!=="cook"&&p.type!=="boss"&&p.type!=="manager");
 const raidersStillOnBoard=board.some(p=>p&&p.team===raidingTeam);
 if(!raidersStillInside&&!raidersStillOnBoard){
  restaurantPhase="raid-lost";restaurantSelected=-1;
  restaurantNote="Все налётчики выбыли. Повара защитили ресторан.";
  return;
 }
 if(!Object.values(restaurantRaiders).some(p=>p?.type==="cook")){
  if(!["boss","raid-won","manager-arrested","raid-lost"].includes(restaurantPhase)){
   restaurantPhase="boss";
   if(!restaurantRaiders[40])restaurantRaiders[40]={type:"boss",team:restaurantTeam,hp:100};
   restaurantNote="Все три повара побеждены! Босс вышел в кабинет. Его можно победить.";
  }
 }
}
function restaurantOrder(){
 if(!restaurantEnabled)return;
 const raidTeam=mode==="multi"?team:$("#team").value;
 if(restaurantSelected!==4||!restaurantRaiders[4]||restaurantRaiders[4].team!==raidTeam||["cook","boss","manager"].includes(restaurantRaiders[4].type)){
  $("#status").textContent="Чтобы заказать, поставь свою фигуру на клетку кассира и дважды нажми на неё.";return;
 }
 if(["raid-won","manager-arrested","raid-lost"].includes(restaurantPhase)){return}
 const available=capturedPieces.filter(p=>p?.team===raidTeam);
 const slotCount=board.filter((p,i)=>!p&&!dead.has(i)).length;
 const restoreCount=Math.min(2,available.length,slotCount);
 // Заказ доступен и без потерянных фигур: налётчик всё равно обменивается на еду.
 saveUndo();
 delete restaurantRaiders[restaurantSelected];restaurantSelected=-1;
 let restored=0;
 for(let n=capturedPieces.length-1;n>=0&&restored<restoreCount;n--){
  if(capturedPieces[n]?.team!==raidTeam)continue;
  const piece=capturedPieces.splice(n,1)[0],slot=board.findIndex((p,i)=>!p&&!dead.has(i));
  if(slot<0){capturedPieces.push(piece);break}
  board[slot]={...piece};restored++;
 }
 restaurantNote="Заказ «Вкусно — и точка» готов! Один налётчик обменян на бургер и большую картошку. Возвращено фигур: "+restored+".";
 restaurantCookTurn(raidTeam);active=raidTeam==="white"?"black":"white";
 $("#status").textContent=restaurantNote;renderCaptured();sync();render();
}
function restaurantCellClick(index){
 if(!restaurantEnabled)return;
 const raidTeam=mode==="multi"?team:$("#team").value;
 const guard=[27,28].includes(index)&&!restaurantDefeatedGuards.includes(index);
 if(selected>=0&&board[selected]&&board[selected].team===raidTeam){
  if(raidTeam===restaurantTeam){$("#status").textContent="В ресторан можно войти только с противоположной команды.";return}
  const row=Math.floor(selected/8),col=selected%8,edgeRow=(restaurantTeam==="white"||restaurantTeam==="green")?7:0;
  if(row!==edgeRow||![3,4].includes(col)||![27,28].includes(index)){
   $("#status").textContent="Вход в ресторан находится напротив клеток D/E у прохода.";return;
  }
  saveUndo();
  const attacker={...board[selected]};
  if(guard){restaurantDefeatedGuards.push(index);capturedPieces.push({type:"rook",team:restaurantTeam});restaurantNote="Охранник побеждён. Проход открыт."}
  restaurantRaiders[index]=attacker;board[selected]=null;selected=-1;restaurantSelected=index;
  spawnRestaurantCooks();if(!restaurantRaiders[7])restaurantRaiders[7]={type:"manager",team:restaurantTeam,hp:100};
  restaurantPhase=restaurantDefeatedGuards.length>=2?"inside":"guards";
  restaurantCookTurn(raidTeam);active=raidTeam==="white"?"black":"white";
  $("#status").textContent=restaurantNote||"Фигура вошла в ресторан.";
  sync();render();return;
 }
 if(restaurantSelected>=0){
  const from=restaurantSelected,dx=Math.abs(index%8-from%8),dy=Math.abs(Math.floor(index/8)-Math.floor(from/8));
  if(from===index){
   if(index===4){restaurantOrder();return}
   render();return
  }
  if(Math.max(dx,dy)!==1){$("#status").textContent="Внутри ресторана можно идти на одну клетку за ход.";return}if(Math.floor(index/8)===3&&![3,4].includes(index%8)){$("#status").textContent="Здесь сплошная стена. Проход только через D3–E3.";return}
  if(guard){$("#status").textContent="Сначала нужно победить охранника снаружи.";return}
  const mover=restaurantRaiders[from];if(!mover)return;
  if(restaurantRaiders[index]){
   const target=restaurantRaiders[index];
   if(target.team===mover.team)return;
   if(target.type==="boss"){
    if(restaurantPhase!=="boss"){restaurantNote="Кабинет босса пока закрыт.";$("#status").textContent=restaurantNote;renderRestaurant();return}
    saveUndo();
    target.hp=Math.max(0,(target.hp??100)-10);
    if(target.hp===0){
     delete restaurantRaiders[index];delete restaurantRaiders[from];restaurantSelected=-1;restaurantPhase="raid-won";restaurantNote="Босс побеждён! Полиция приехала, налётчиков вывели из ресторана. РЕЙД ВЫИГРАН!";
    }else{
     mover.hp=Math.max(0,(mover.hp??100)-10);
     if(mover.hp===0){capturedPieces.push({...mover});delete restaurantRaiders[from];restaurantSelected=-1;const survivors=Object.values(restaurantRaiders).some(p=>p&&p.team===raidTeam&&p.type!=="cook"&&p.type!=="boss"&&p.type!=="manager");const reserves=board.some(p=>p&&p.team===raidTeam);if(!survivors&&!reserves){restaurantPhase="raid-lost";restaurantNote="Босс контратаковал! Последний налётчик выбыл. РЕЙД ПРОИГРАН."}else restaurantNote="Босс контратаковал! Налётчик выбыл. У босса осталось "+target.hp+" HP."}
     else{restaurantSelected=from;restaurantNote="Налётчик нанёс боссу 10 урона. Босс: "+target.hp+" HP · налётчик: "+mover.hp+" HP."}
    }
    active=raidTeam==="white"?"black":"white";
    $("#status").textContent=restaurantNote;sync();render();return;
   }
   if(target.type==="manager"){
    saveUndo();
    delete restaurantRaiders[index];delete restaurantRaiders[from];restaurantSelected=-1;restaurantPhase="manager-arrested";restaurantNote="Управляющий вызвал полицию! Налётчик арестован. РЕЙД ПРОИГРАН.";$("#status").textContent=restaurantNote;sync();render();return;
   }
   if(target.type==="cook"){
    saveUndo();
    target.hp=Math.max(0,(target.hp??50)-10);
    if(target.hp===0){delete restaurantRaiders[index];restaurantNote="Повар побеждён! Осталось поваров: "+Object.values(restaurantRaiders).filter(p=>p?.type==="cook").length}
    else restaurantNote="Удар по повару! У него осталось "+target.hp+" HP.";
    restaurantSelected=-1;restaurantCookTurn(raidTeam);active=raidTeam==="white"?"black":"white";sync();render();return;
   }
   saveUndo();
   capturedPieces.push({...target});
  }else saveUndo();
  restaurantRaiders[index]=mover;delete restaurantRaiders[from];restaurantSelected=index;restaurantCookTurn(raidTeam);active=raidTeam==="white"?"black":"white";
  if(index===3||index===4||index===5){restaurantNote="Ты подошёл к кассе. Повторное нажатие на кассира оформит заказ."; }
  if(index===7){delete restaurantRaiders[index];restaurantSelected=-1;restaurantNote="Ты вошёл в кабинет управляющего. Он вызвал полицию — налётчик арестован! РЕЙД ПРОИГРАН.";restaurantPhase="manager-arrested";}
  sync();render();return;
 }
 if(restaurantRaiders[index]){if(restaurantRaiders[index].team===raidTeam&&restaurantRaiders[index].type!=="manager"&&restaurantRaiders[index].type!=="boss"&&restaurantRaiders[index].type!=="cook"){restaurantSelected=index;render()}return}
 if(selected>=0&&board[selected]&&board[selected].team===raidTeam){
  if(raidTeam===restaurantTeam){$("#status").textContent="В ресторан можно войти только с противоположной команды.";return}
  const row=Math.floor(selected/8),col=selected%8,edgeRow=(restaurantTeam==="white"||restaurantTeam==="green")?7:0;
  if(row!==edgeRow||![3,4].includes(col)||![27,28].includes(index)){
   $("#status").textContent="Вход в ресторан находится напротив клеток D/E у прохода.";return;
  }
  saveUndo();
  const attacker={...board[selected]};
  if(guard){restaurantDefeatedGuards.push(index);capturedPieces.push({type:"rook",team:restaurantTeam});restaurantNote="Охранник побеждён. Проход открыт."; }
  restaurantRaiders[index]=attacker;board[selected]=null;selected=-1;restaurantSelected=index;spawnRestaurantCooks();if(!restaurantRaiders[7])restaurantRaiders[7]={type:"manager",team:restaurantTeam,hp:100};restaurantPhase=restaurantDefeatedGuards.length>=2?"inside":"guards";
  restaurantCookTurn(raidTeam);active=raidTeam==="white"?"black":"white";
  $("#status").textContent=restaurantNote||"Фигура вошла в ресторан.";
  sync();render();return;
 }
 $("#status").textContent="Сначала выбери свою фигуру у входа или фигуру внутри ресторана.";
}
function restaurantTile(index){
 const r=Math.floor(index/8),c=index%8,guard=[27,28].includes(index)&&!restaurantDefeatedGuards.includes(index),occupant=restaurantRaiders[index];
 const kind=r===3?"wall":r===0?"front":r===4?"kitchen":r===5?"boss":r===2?"dining":"corridor";
 const el=document.createElement("button");el.type="button";const details=[];
 if(r===0&&c===0)details.push("brand-sign");
 if(r===2&&[0,1,6,7].includes(c))details.push("table");
 if(r===0&&[3,4,5].includes(c))details.push("counter-front");
 if(r===0&&c===3)details.push("cashier-station");
 if(r===0&&c===4)details.push("pickup-shelf");
 if(r===0&&c===7)details.push("manager-office");
 if(r===4&&c===3)details.push("prep-station");
 if(r===4&&c===4)details.push("grill-station");
 if(r===4&&c===5)details.push("drink-station");
 if(r===4&&c===0)details.push("storage-rack");
 if(r===7&&[3,7].includes(c))details.push("exit-door");
 if(r===5&&[0,1].includes(c))details.push("boss-office");
 if(r===3&&![3,4].includes(c))details.push("wall-segment");
 el.className="restaurant-cell "+(((r+c)%2)?"restaurant-dark":"restaurant-light")+" restaurant-"+kind+" restaurant-r"+r+" restaurant-c"+c+" "+details.join(" ")+(restaurantSelected===index?" restaurant-selected":"")+(occupant?" restaurant-occupied":"")+(guard?" restaurant-guard-cell":"");
 if(r===0&&c===0){const sign=document.createElement("span");sign.className="restaurant-brand";sign.textContent="Вкусно — и точка";el.append(sign)}
 const decorType=details.find(x=>["table","counter-front","cashier-station","pickup-shelf","manager-office","prep-station","grill-station","drink-station","storage-rack","exit-door","boss-office","wall-segment"].includes(x));
 if(decorType){const decor=document.createElement("span");decor.className="restaurant-decor decor-"+decorType;el.append(decor)}
 if(guard&&!occupant){const rook=document.createElement("span");rook.className="piece piece-rook white";rook.textContent=symbols.white.rook;el.append(rook)}
 if(occupant){
  let actor;
  if(["cook","manager","boss"].includes(occupant.type)){actor=document.createElement("span");actor.className="restaurant-actor actor-"+occupant.type;actor.setAttribute("aria-label",occupant.type)}
  else{actor=document.createElement("span");actor.className="piece piece-"+occupant.type+(occupant.type==="levi"?" levi-piece":"")+" "+occupant.team;if(occupant.type==="levi")actor.innerHTML='<img src="https://i.ibb.co/0yjj9PM6/Evil-Gotham-Chess-Bot-Icon-No-BG.png" alt="Леви">';else actor.textContent=symbols[occupant.team]?.[occupant.type]||"";actor.setAttribute("aria-label",occupant.type)}
  if(occupant.hp!=null){actor.title=occupant.hp+" HP";actor.dataset.hp=String(occupant.hp);actor.style.setProperty("--hp",Math.max(0,Math.min(100,occupant.hp))+"%")}el.append(actor)
 }
 const label=occupant?(occupant.type==="cook"?"Повар":occupant.type==="boss"?"Директор":occupant.type==="manager"?"Управляющий":occupant.type):guard?"Охрана":details.join(", ")||"Клетка ресторана";
 el.setAttribute("role","gridcell");el.setAttribute("aria-label",label+(occupant?.hp?" · "+occupant.hp+" HP":""));el.onclick=()=>restaurantCellClick(index);return el
}function makeChessSquare(i,view,checkIndex){const s=document.createElement("button"),piece=board[i];s.className="sq "+((Math.floor(i/8)+i%8)%2?"dark":"light")+(dead.has(i)?" dead":"")+(capturedMarks.has(i)?" captured-mark":"")+(piece?.type==="levi"&&piece.flying?" levi-flying":"")+(piece?.type==="darkKnight"?" dark-knight-anchor"+(piece.flying?" dark-knight-flying":"")+(piece.eating?" dark-knight-eating":"")+(piece.slashing?" dark-knight-slashing":""):"")+(darkKnightAiming&&selected>=0&&darkKnightSwordTargets(selected).includes(i)?" dark-knight-target":"")+(selected===i?" selected":"")+(leviAiming&&selected>=0&&leviLaserTargets(selected).includes(i)?" levi-target":"")+(catAiming&&selected>=0&&catLaserTargets(selected).includes(i)?" cat-target":"")+(lastMove&&(lastMove.from===i||lastMove.to===i)?" last-move":"")+(checkIndex===i?" check-square":"")+(selected>=0&&i!==selected&&board[selected]&&legal(selected,i,board[selected])?" legal-target":"");const coveredAnchor=darkKnightAnchorAt(i),coveredByKnight=coveredAnchor>=0&&coveredAnchor!==i;if(coveredByKnight)s.classList.add("dark-knight-covered");const squareName=String.fromCharCode(97+i%8)+(8-Math.floor(i/8)),pieceNames={portalMage:"Портальщик",cat:"Кот",levi:"Леви",darkKnight:"Чёрный Рыцарь",toymaker:"Игрушечник",chameleon:"Хамелеон",golem:"Голем",king:"король",queen:"ферзь",rook:"ладья",bishop:"слон",knight:"конь",pawn:"пешка",rider:"всадник",archer:"лучник",flagbearer:"флагоносец",eye:"Око",tower:"Башня",crown:"Корона",scales:"Весы",flower:"Цветок",potion:"Зелье",trident:"Трезубец",horn:"Рог"},teamNames={white:"белая",black:"чёрная",green:"зелёная",red:"красная"};s.innerHTML=piece?(piece.type==="levi"?'<span aria-hidden="true" class="piece levi-piece"><img src="https://i.ibb.co/0yjj9PM6/Evil-Gotham-Chess-Bot-Icon-No-BG.png" alt="Леви"></span>':piece.type==="cat"?'<span aria-hidden="true" class="piece cat-piece"><img src="https://images.chesscomfiles.com/uploads/v1/images_users/tiny_mce/PedroPinhata/phpnFcAXH.png" alt="Кот"></span>':piece.type==="darkKnight"?'<span aria-hidden="true" class="piece dark-knight-piece"><img src="https://deltarune.wiki/images/Knight_battle_idle.gif" alt="Чёрный Рыцарь"></span>':piece.type==="scp096"?'<span aria-hidden="true" class="piece scp096-piece" title="SCP-096 · Скромник"><img src="scp096-chess-piece.webp" alt=""></span>':(piece.type==="rider"||piece.type==="archer"||["eye","tower","crown","scales","flower","potion","trident","horn","toymaker","chameleon","golem","portalMage","tree"].includes(piece.type))?'<span aria-hidden="true" class="piece-sprite '+piece.type+' '+piece.team+'"></span>':'<span aria-hidden="true" class="piece piece-'+piece.type+' '+piece.team+'">'+(symbols[piece.team]?.[piece.type]||"")+"</span>"):"";s.dataset.square=squareName;s.tabIndex=view===0?0:-1;s.setAttribute("role","gridcell");s.title=squareName+(piece?.type==="pawn"&&piece.pawnPowers?.length?" · наследие: "+piece.pawnPowers.join(", "):"");s.setAttribute("aria-label",squareName+(piece?", "+teamNames[piece.team]+" "+pieceNames[piece.type]:"")+(dead.has(i)?", отключённая клетка":""));s.setAttribute("aria-pressed",selected===i?"true":"false");s.setAttribute("aria-rowindex",String(Math.floor(i/8)+1));s.setAttribute("aria-colindex",String(i%8+1));if(mode==="overchess"&&piece?.type==="king"){const badge=document.createElement("small");badge.className="king-capture-badge";badge.textContent="!";badge.title="Короля можно взять";s.append(badge)}if(piece?.type==="pawn"&&piece.pawnPowers?.length){const badge=document.createElement("small");badge.className="pawn-power-badge";badge.textContent=piece.pawnPowers.map(t=>({knight:"♘",bishop:"♗",rook:"♖",queen:"♕"}[t]||"")).join("");s.append(badge)}
s.onclick=()=>clickSquare(coveredByKnight&&(tool==="move"||tool==="erase")?coveredAnchor:i);return s}
function render(){renderRestaurant();const el=$("#board"),focusedSquare=el.contains(document.activeElement)?document.activeElement.dataset.square:null;el.innerHTML="";const checkIndex=mode==="chess"?board.findIndex(p=>p?.type==="king"&&p.team===active&&inCheck(board,active)):-1,restaurantVisual=false,restaurantAtTop=false;el.classList.toggle("restaurant-expanded",restaurantVisual);el.classList.toggle("flipped",flipped);if(restaurantVisual&&restaurantAtTop)for(let n=71;n>=0;n--)el.append(restaurantTile(n));for(let view=0;view<64;view++){const i=flipped?63-view:view;el.append(makeChessSquare(i,view,checkIndex))}if(restaurantVisual&&!restaurantAtTop)for(let n=0;n<72;n++)el.append(restaurantTile(n));if(snakeEnabled&&snakeBody.length>1&&!restaurantVisual){const route=[];const visualIndex=i=>flipped?63-i:i;const toPoint=i=>{const v=visualIndex(i);return{x:v%8+.5,y:Math.floor(v/8)+.5}};for(let j=0;j<snakeBody.length;j++){const target=snakeBody[j];if(j===0){const p=toPoint(target);route.push(p.x+","+p.y);continue}const start=snakeBody[j-1],queue=[start],came=new Map([[start,-1]]);let found=false;for(let h=0;h<queue.length&&!found;h++){const at=queue[h],x=at%8,y=Math.floor(at/8);for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||nx>7||ny<0||ny>7)continue;const next=ny*8+nx;if(came.has(next)||dead.has(next))continue;const occupant=board[next];if(occupant&&occupant.team!==snakeTeam&&next!==target)continue;came.set(next,at);if(next===target){found=true;break}queue.push(next)}}let segment=[];if(found){let at=target;while(at!==-1){segment.push(at);at=came.get(at)}segment.reverse()}else{segment=[start];let x=start%8,y=Math.floor(start/8),tx=target%8,ty=Math.floor(target/8);while(x!==tx){x+=Math.sign(tx-x);segment.push(y*8+x)}while(y!==ty){y+=Math.sign(ty-y);segment.push(y*8+x)}}for(let k=1;k<segment.length;k++){const p=toPoint(segment[k]);route.push(p.x+","+p.y)}}const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 8 8");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("class","snake-path-overlay");const path=document.createElementNS("http://www.w3.org/2000/svg","polyline");path.setAttribute("points",route.join(" "));path.setAttribute("class","snake-path-line");svg.append(path);el.prepend(svg)}if(focusedSquare)el.querySelector('[data-square="'+focusedSquare+'"]')?.focus({preventScroll:true});$("#turnLabel").textContent="Ход "+({white:"белых",black:"чёрных",green:"зелёных",red:"красных"}[active]);$("#archerInfo").textContent="Лучники: "+board.map((p,i)=>p?.type==="archer"?String.fromCharCode(97+i%8)+(8-Math.floor(i/8))+": "+(p.ammo??3)+"/3"+(p.reload?" · перезарядка "+p.reload:""):"").filter(Boolean).join(" · ")||"Лучников нет";renderCaptured();saveLocalState()}
function sync(){if(socket?.readyState!==1||mode!=="multi")return;const payload={board,dead:[...dead],active,gameOver,epTarget,castleRights,snakeEnabled,snakeTeam,snakeBody,snakePieces,restaurantEnabled,restaurantTeam,restaurantPhase,restaurantNote,restaurantRaiders,restaurantDefeatedGuards,capturedPieces,boardResetAt};socket.send(JSON.stringify(owner?{type:"edit",...payload}:{type:"move",...payload}))}function snakeStart(){
 if(mode==="multi"&&!owner){$("#status").textContent="Режим змейки может включить владелец комнаты.";return}
 const side=mode==="multi"?team:$("#team").value;
 const all=board.map((p,i)=>p?.team===side?{...p,index:i}:null).filter(Boolean);
 const king=all.find(p=>p.type==="king");if(!king){alert("Для змейки на доске нужен король выбранной команды.");return}
 if(all.length<2){alert("Для змейки нужно хотя бы две фигуры одной команды.");return}
 const ordered=[king],remaining=all.filter(p=>p.index!==king.index);
 while(remaining.length){const tail=ordered[ordered.length-1];remaining.sort((a,b)=>Math.max(Math.abs(a.index%8-tail.index%8),Math.abs(Math.floor(a.index/8)-Math.floor(tail.index/8)))-Math.max(Math.abs(b.index%8-tail.index%8),Math.abs(Math.floor(b.index/8)-Math.floor(tail.index/8))));ordered.push(remaining.shift())}
 saveUndo();snakeTeam=side;snakeBody=ordered.map(p=>p.index);snakePieces=ordered.map(p=>{const copy={...p};delete copy.index;return copy});snakeEnabled=true;selected=-1;$("#snakeToggle").textContent="Змейка: вкл.";$("#snakeToggle").classList.add("active");$("#status").textContent="Змейка активна · зелёная лента соединяет фигуры на их местах. Голова движется по клеткам.";sync();render()
}
function snakeStep(to){
 if(!snakeEnabled||!snakeBody.length)return false;
 const head=snakeBody[0],dx=to%8-head%8,dy=Math.floor(to/8)-Math.floor(head/8);
 if(Math.max(Math.abs(dx),Math.abs(dy))>1||(!dx&&!dy))return false;
 if(dead.has(to))return true;
 const captured=board[to],ownBody=snakeBody.includes(to);
 if(captured&&captured.team!==snakeTeam&&captured.type==="king")return true;
 saveUndo();
 let next,parts=snakePieces.map(p=>({...p}));
 if(captured&&captured.team!==snakeTeam){next=[to,...snakeBody];parts.push({...captured,team:snakeTeam});capturedPieces.push({...captured})}
 else if(ownBody){const segment=snakeBody.indexOf(to);next=[to,...snakeBody.filter(sq=>sq!==to)];parts=[parts[segment],...parts.filter((p,i)=>i!==segment)]}
 else{next=[to,...snakeBody.slice(0,-1)]}
 const oldBody=[...snakeBody];for(const sq of oldBody)board[sq]=null;
 snakeBody=next;snakePieces=parts.slice(0,snakeBody.length);
 snakeBody.forEach((sq,i)=>{board[sq]={...snakePieces[i],team:snakeTeam}});
 lastMove={from:head,to};selected=-1;$("#status").textContent=captured&&captured.team!==snakeTeam?"Змейка выросла: съедена вражеская фигура.":"Змейка прошла по своей территории.";sync();render();return true
}
function catLaserTargets(from){const out=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let x=from%8+dx,y=Math.floor(from/8)+dy;while(x>=0&&x<8&&y>=0&&y<8){out.push(y*8+x);x+=dx;y+=dy}}return out}
function showCatLasers(from){const el=$("#board");if(!el)return;const pos=i=>{const v=flipped?63-i:i;return{x:v%8+.5,y:Math.floor(v/8)+.5}};const p=pos(from),svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 8 8");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("class","cat-laser-flash");for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let x=from%8+dx,y=Math.floor(from/8)+dy;while(x>=0&&x<8&&y>=0&&y<8){const q=pos(y*8+x),line=document.createElementNS("http://www.w3.org/2000/svg","line");line.setAttribute("x1",String(p.x));line.setAttribute("y1",String(p.y-.2));line.setAttribute("x2",String(q.x));line.setAttribute("y2",String(q.y));line.setAttribute("class","cat-laser-beam");svg.append(line);x+=dx;y+=dy}}el.append(svg);setTimeout(()=>svg.remove(),600)}
function fireCatLaser(from){const p=board[from];if(!p||p.type!=="cat")return false;saveUndo();let removed=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let x=from%8+dx,y=Math.floor(from/8)+dy;while(x>=0&&x<8&&y>=0&&y<8){const at=y*8+x,target=board[at];if(target?.type==="darkKnight")break;if(target&&target.team!==p.team&&target.type!=="cat"&&target.type!=="darkKnight"){capturedPieces.push({...target});if(target.type==="levi"&&target.flying&&target.crushedUnder)board[at]={...target.crushedUnder};else board[at]=null;removed++}x+=dx;y+=dy}}catAiming=false;leviAiming=false;selected=-1;moveHistory.push({side:p.team,text:"Кот выпустил четыре зелёных лазера одновременно (уничтожено: "+removed+")"});renderHistory();if((mode==="chess"||mode==="overchess")){tickArcherReload(board,p.team);active=nextOccupiedTeam(p.team);finishTurn()}else if(mode==="multi")active=nextRoomActive(p.team);$("#status").textContent="Кот выпустил четыре лазера! Союзники не пострадали. Уничтожено врагов: "+removed+".";sync();render();showCatLasers(from);if((mode==="chess"||mode==="overchess")&&botEnabled&&active==="black")setTimeout(botMove,350);return true}
function leviLaserTargets(from){
 const out=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let x=from%8+dx,y=Math.floor(from/8)+dy;while(x>=0&&x<8&&y>=0&&y<8){const at=y*8+x;if(board[at]?.type!=="king"&&board[at]?.type!=="darkKnight")out.push(at);x+=dx;y+=dy}}return out;
}
function showLeviLaser(from,to){const boardEl=$("#board");if(!boardEl)return;const pos=i=>{const v=flipped?63-i:i;return{x:v%8+.5,y:Math.floor(v/8)+.5}};const p=pos(from),q=pos(to),svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 8 8");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("class","levi-laser-flash");const eyes=document.createElementNS("http://www.w3.org/2000/svg","g");eyes.setAttribute("class","levi-laser-eyes");for(const offset of [-.075,.075]){const eye=document.createElementNS("http://www.w3.org/2000/svg","circle");eye.setAttribute("cx",String(p.x+offset));eye.setAttribute("cy",String(p.y-.22));eye.setAttribute("r",".055");eyes.append(eye)}const beam=document.createElementNS("http://www.w3.org/2000/svg","line");beam.setAttribute("x1",String(p.x));beam.setAttribute("y1",String(p.y-.22));beam.setAttribute("x2",String(q.x));beam.setAttribute("y2",String(q.y));beam.setAttribute("class","levi-laser-beam");svg.append(beam,eyes);boardEl.append(svg);setTimeout(()=>svg.remove(),520)}
function fireLeviLaser(from,to){
 const p=board[from];if(!p||p.type!=="levi"||!leviLaserTargets(from).includes(to))return false;
 const firingTeam=p.team,dx=Math.sign(to%8-from%8),dy=Math.sign(Math.floor(to/8)-Math.floor(from/8));if((mode==="chess"||mode==="overchess")){const preview=board.slice();let px=from%8+dx,py=Math.floor(from/8)+dy;while(px>=0&&px<8&&py>=0&&py<8){const at=py*8+px;if(preview[at]?.type==="darkKnight")break;if(preview[at]?.type!=="king"&&preview[at]?.type!=="cat")preview[at]=null;if(at===to)break;px+=dx;py+=dy}if(preview.some(q=>q?.type==="king"&&q.team===firingTeam)&&inCheck(preview,firingTeam)){$("#status").textContent="Такой выстрел оставит своего короля под шахом.";return false}}saveUndo();let x=from%8+dx,y=Math.floor(from/8)+dy,removed=0;
 while(x>=0&&x<8&&y>=0&&y<8){const at=y*8+x;if(board[at]?.type==="darkKnight")break;if(board[at]&&board[at].type!=="king"&&board[at].type!=="cat"){const victim=board[at];capturedPieces.push({...victim});if(victim.type==="levi"&&victim.flying&&victim.crushedUnder)board[at]={...victim.crushedUnder};else board[at]=null;removed++}if(at===to)break;x+=dx;y+=dy}
 leviAiming=false;selected=-1;lastMove={from,to};{const sq=i=>String.fromCharCode(97+i%8)+(8-Math.floor(i/8));moveHistory.push({side:firingTeam,text:"Леви "+sq(from)+" ⚡ "+sq(to)+" (лазер, уничтожено: "+removed+")"});renderHistory()}if((mode==="chess"||mode==="overchess")){tickArcherReload(board,firingTeam);active=nextOccupiedTeam(firingTeam);finishTurn()}else if(mode==="multi"){active=nextRoomActive(firingTeam)}$("#status").textContent="Леви выстрелил лазером! Уничтожено фигур: "+removed+". Короли неуязвимы для лазера.";sync();render();showLeviLaser(from,to);if((mode==="chess"||mode==="overchess")&&botEnabled&&active==="black")setTimeout(botMove,350);return true;
}
let darkKnightTapIndex=-1,darkKnightTapAt=0,darkKnightTapCount=0,darkKnightAiming=false;
function darkKnightCells(anchor){const row=Math.floor(anchor/8),col=anchor%8;return row<7&&col<7?[anchor,anchor+1,anchor+8,anchor+9]:[]}function darkKnightAnchorAt(index){for(const anchor of [index,index-1,index-8,index-9])if(anchor>=0&&board[anchor]?.type==="darkKnight"&&darkKnightCells(anchor).includes(index))return anchor;return -1}function darkKnightCanOccupy(anchor,oldAnchor=-1){const cells=darkKnightCells(anchor);if(cells.length!==4)return false;const old=new Set(darkKnightCells(oldAnchor));return cells.every(index=>old.has(index)||!board[index]||index===anchor&&board[index]?.team!==board[oldAnchor]?.team)}function darkKnightSwordTargets(from){if(!board[from])return[];const row=Math.floor(from/8),col=from%8,out=[];for(const y of [row-2,row-1,row+2,row+3])if(y>=0&&y<8)for(let x=col;x<=col+1;x++)out.push(y*8+x);return out}function fireDarkKnightSword(from,to){const p=board[from];if(!p||p.type!=="darkKnight"||!darkKnightSwordTargets(from).includes(to))return false;saveUndo();p.slashing=true;setTimeout(()=>{p.slashing=false;sync();render()},1400);let eaten=0;for(const at of darkKnightSwordTargets(from)){const target=board[at];if(target&&target.team!==p.team&&target.type!=="king"&&target.type!=="cat"&&target.type!=="levi"&&target.type!=="darkKnight"){capturedPieces.push({...target});board[at]=null;eaten++}}darkKnightAiming=false;selected=from;moveHistory.push({side:p.team,text:"Чёрный Рыцарь ударил мечом вверх и вниз (поражено фигур: "+eaten+")"});renderHistory();if((mode==="chess"||mode==="overchess")){tickArcherReload(board,p.team);active=nextOccupiedTeam(p.team);finishTurn()}else if(mode==="multi")active=nextRoomActive(p.team);$("#status").textContent="Чёрный Рыцарь ударил мечом вверх и вниз! Поражено фигур: "+eaten+". Он остался на месте.";sync();render();if((mode==="chess"||mode==="overchess")&&botEnabled&&active==="black")setTimeout(botMove,350);return true}
function leviReaction(kind){const host=$("#board");if(!host)return;host.querySelector(".levi-reaction-scene")?.remove();const scene=document.createElement("div");scene.className="levi-reaction-scene "+kind;if(kind==="scream"){scene.innerHTML='<div class="levi-reaction-bubble">NO! DON&#39;T DO THIS!<br>THINK ABOUT IT!</div><img class="levi-reaction-levi levi-shout" src="https://i.ibb.co/0yjj9PM6/Evil-Gotham-Chess-Bot-Icon-No-BG.png" alt="Levi shouting">';}else{scene.innerHTML='<div class="levi-reaction-bubble">YAY! I&#39;M SO HAPPY!</div><span class="levi-hug-hearts">💖 💗 💖</span><img class="levi-reaction-levi levi-hugging" src="https://i.ibb.co/0yjj9PM6/Evil-Gotham-Chess-Bot-Icon-No-BG.png" alt="Levi hugging the cat"><img class="levi-reaction-cat" src="https://images.chesscomfiles.com/uploads/v1/images_users/tiny_mce/PedroPinhata/phpnFcAXH.png" alt="Cat being hugged"><span class="levi-hug-tears">🥹</span>';}host.append(scene);setTimeout(()=>scene.remove(),kind==="scream"?2500:3400)}
function leviFinalRevenge(attackerTeam,leviAt){const boardEl=$("#board");const kingFrom=board.findIndex(q=>q?.type==="king"&&q.team===attackerTeam);if(kingFrom<0){leviReaction("scream");$("#status").textContent="Леви не нашёл короля для мести!";return}saveUndo();gameOver=true;selected=-1;leviAiming=false;catAiming=false;boardEl?.classList.add("levi-revenge-active");const lr=Math.floor(leviAt/8),lc=leviAt%8,kr=Math.floor(kingFrom/8),kc=kingFrom%8;const x1=lc+.5,y1=lr+.5,x2=kc+.5,y2=kr+.5;const scene=document.createElement("div");scene.className="levi-final-scene";const halo=document.createElement("div");halo.className="levi-revenge-halo";halo.style.left=((lc+.5)/8*100)+"%";halo.style.top=(lr/8*100)+"%";halo.innerHTML="";scene.append(halo);const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 8 8");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("class","levi-final-revenge");const beam=document.createElementNS("http://www.w3.org/2000/svg","line");beam.setAttribute("x1",String(x1));beam.setAttribute("y1",String(y1));beam.setAttribute("x2",String(x2));beam.setAttribute("y2",String(y2));beam.setAttribute("class","levi-final-beam");svg.append(beam);scene.append(svg);boardEl?.append(scene);$("#status").textContent="Леви надевает нимб... но уже целится в короля!";setTimeout(()=>{const burned=new Set([leviAt,kingFrom]);const steps=Math.max(Math.abs(kc-lc),Math.abs(kr-lr))*20;for(let n=1;n<steps;n++){const x=x1+(x2-x1)*n/steps,y=y1+(y2-y1)*n/steps,c=Math.floor(x),r=Math.floor(y);if(c>=0&&c<8&&r>=0&&r<8)burned.add(r*8+c)}for(const at of burned){if(board[at])capturedPieces.push({...board[at]});board[at]=null}sync();render();const status=$("#status");if(status)status.textContent="Леви с нимбом всё-таки испепелил короля!";setTimeout(()=>{scene.remove();boardEl?.classList.remove("levi-revenge-active")},700)},3600)}
function scp096AfterMove(){
 const dirs={white:[0,-1],black:[0,1],green:[1,0],red:[-1,0]};
 const hunters=board.map((p,i)=>p?.type==="scp096"?i:-1).filter(i=>i>=0);
 for(const from of hunters){
  const hunter=board[from];if(!hunter)continue;
  let target=-1;
  if(hunter.targetId)target=board.findIndex(p=>p&&p.huntId===hunter.targetId);
  if(target<0){
   hunter.targetId=null;
   const [dx,dy]=dirs[hunter.team]||[0,-1];
   let best=Infinity;
   for(let at=0;at<64;at++){
    const p=board[at];if(!p||p.team===hunter.team)continue;
    const vx=at%8-from%8,vy=Math.floor(at/8)-Math.floor(from/8),forward=vx*dx+vy*dy,side=Math.abs(vx*dy-vy*dx);
    if(forward<=0||side>forward)continue;
    const distance=Math.max(Math.abs(vx),Math.abs(vy));
    if(distance<best){best=distance;target=at}
   }
   if(target>=0){const p=board[target];p.huntId=p.huntId||("scp096-target-"+hunter.team+"-"+from+"-"+Date.now());hunter.targetId=p.huntId}
  }
  if(target<0)continue;
  const tx=target%8,ty=Math.floor(target/8),queue=[from],came=new Map([[from,-1]]);
  let found=false;
  for(let n=0;n<queue.length&&!found;n++){
   const at=queue[n],x=at%8,y=Math.floor(at/8);
   for(const [dx,dy] of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]){
    const nx=x+dx,ny=y+dy;if(nx<0||nx>7||ny<0||ny>7)continue;
    const next=ny*8+nx;
    if(came.has(next)||dead.has(next))continue;
    if(board[next]&&next!==target)continue;
    came.set(next,at);
    if(next===target){found=true;break}
    queue.push(next);
   }
  }
  if(!found)continue;
  let step=target;
  while(came.get(step)!==from&&came.get(step)!==-1)step=came.get(step);
  if(step===target){
   const victim=board[target];
   if(victim)capturedPieces.push({...victim});
   board[target]=hunter;board[from]=null;
   hunter.targetId=null;
   $("#status").textContent="SCP-096 догнал и уничтожил свою цель!";
  }else{
   board[step]=hunter;board[from]=null;
   $("#status").textContent="SCP-096 делает шаг к своей цели…";
  }
 }
}

function toyMiniCanMove(from,to,piece,side,cells){
 if(from===to||cells[to]?.side===side)return false;
 const fx=from%5,fy=Math.floor(from/5),tx=to%5,ty=Math.floor(to/5),dx=tx-fx,dy=ty-fy,ax=Math.abs(dx),ay=Math.abs(dy);
 const type=side==="toy"?"queen":piece.type;
 const clear=()=>{const sx=Math.sign(dx),sy=Math.sign(dy);let x=fx+sx,y=fy+sy;while(x!==tx||y!==ty){if(cells[y*5+x])return false;x+=sx;y+=sy}return true};
 if(["queen","toymaker","darkKnight","scp096"].includes(type))return (dx===0||dy===0||ax===ay)&&clear();
 if(["rook","levi","cat"].includes(type))return (dx===0||dy===0)&&clear();
 if(type==="bishop")return ax===ay&&clear();
 if(type==="knight")return ax*ay===2;
 if(["king","eye","tower","golem"].includes(type))return Math.max(ax,ay)===1;
 if(["pawn","archer","rider"].includes(type))return ax+ay===1;
 return Math.max(ax,ay)===1;
}
function startToyDuel(from,to){
 const attacker={...board[from]},toy={...board[to]};
 toyDuel={from,to,attacker,toy,cells:Array(25).fill(null),turn:"toy",toyMoves:0,attackerMoves:0,selected:-1};
 toyDuel.cells[4]={side:"toy",piece:toy};toyDuel.cells[20]={side:"attacker",piece:attacker};
 saveUndo();
 let modal=$("#toyDuelModal");
 if(!modal){modal=document.createElement("section");modal.id="toyDuelModal";modal.className="toy-duel-overlay";modal.innerHTML='<div class="toy-duel-panel"><div class="toy-duel-head"><div><small>МИНИ-БИТВА · 5 × 5</small><h2>Игрушечник против нападающего</h2><p id="toyDuelStatus"></p></div></div><div id="toyDuelBoard" class="toy-duel-board" role="grid"></div><div class="toy-duel-foot">У каждого по три хода. Игрушечник ходит как ферзь.</div></div>';document.body.append(modal)}
 modal.classList.remove("hidden");renderToyDuel();
}
function renderToyDuel(){
 if(!toyDuel)return;const boardEl=$("#toyDuelBoard"),status=$("#toyDuelStatus");if(!boardEl)return;
 status.textContent=(toyDuel.turn==="toy"?"Ход Игрушечника":"Ход нападающего")+" · Игрушечник "+toyDuel.toyMoves+"/3 · Нападающий "+toyDuel.attackerMoves+"/3";
 boardEl.replaceChildren();
 toyDuel.cells.forEach((cell,i)=>{const b=document.createElement("button");b.type="button";b.className="toy-duel-cell "+((Math.floor(i/5)+i%5)%2?"dark":"light")+(toyDuel.selected===i?" selected":"");if(cell){const mark=cell.side==="toy"?"♛":({king:"♚",queen:"♛",rook:"♜",bishop:"♝",knight:"♞",pawn:"♟",rider:"⚔",archer:"➶",toymaker:"♛",chameleon:"◈",golem:"♟",scp096:"S",levi:"L",cat:"C",darkKnight:"♞"}[cell.piece.type]||"●");b.textContent=mark;b.classList.add(cell.side)}b.onclick=()=>toyDuelClick(i);boardEl.append(b)});
}
function toyDuelClick(i){
 if(!toyDuel)return;const d=toyDuel,cell=d.cells[i],side=d.turn;
 if(d.selected<0){if(cell&&cell.side===side){d.selected=i;renderToyDuel()}return}
 if(d.selected===i){d.selected=-1;renderToyDuel();return}
 const from=d.selected,moving=d.cells[from];if(!moving||moving.side!==side)return;
 if(!toyMiniCanMove(from,i,moving.piece,side,d.cells)){d.selected=-1;renderToyDuel();return}
 const victim=d.cells[i];d.cells[i]=moving;d.cells[from]=null;d.selected=-1;
 if(victim){finishToyDuel(side);return}
 if(side==="toy")d.toyMoves++;else d.attackerMoves++;
 if(d.toyMoves>=3&&d.attackerMoves>=3){finishToyDuel("draw");return}
 d.turn=side==="toy"?"attacker":"toy";renderToyDuel();
}
function finishToyDuel(winner){
 const d=toyDuel;if(!d)return;
 if(winner==="toy"){capturedPieces.push({...d.attacker});board[d.from]=null;board[d.to]=d.toy;$("#status").textContent="Игрушечник победил в мини-битве и отбил нападение!"}
 else if(winner==="attacker"){capturedPieces.push({...d.toy});board[d.from]=d.attacker;board[d.to]=null;$("#status").textContent="Нападающий победил: Игрушечник взят!"}
 else{$("#status").textContent="Мини-битва закончилась ничьей. Обе фигуры остались на местах."}
 const acting=d.attacker.team;toyDuel=null;$("#toyDuelModal")?.classList.add("hidden");selected=-1;active=nextOccupiedTeam(acting);if((mode==="chess"||mode==="overchess"))finishTurn();renderCaptured();sync();render();if((mode==="chess"||mode==="overchess")&&botEnabled&&active==="black")setTimeout(botMove,350);
}

function specialAbilityTarget(to){
 const from=selected,p=board[from],type=p?.type;if(!p||!specialAim)return false;
 const x=i=>i%8,y=i=>Math.floor(i/8),line=(a,b)=>{if(x(a)!==x(b)&&y(a)!==y(b))return false;const dx=Math.sign(x(b)-x(a)),dy=Math.sign(y(b)-y(a));for(let cx=x(a)+dx,cy=y(a)+dy;cx!==x(b)||cy!==y(b);cx+=dx,cy+=dy)if(board[cy*8+cx])return false;return true};
 const adjacent=(a,b)=>Math.max(Math.abs(x(a)-x(b)),Math.abs(y(a)-y(b)))===1;
 const fail=msg=>{$("#status").textContent=msg;return true};
 if(type==="eye"||type==="potion"){
  const max=type==="eye"?4:3;if(!board[to]||board[to].team===p.team||!line(from,to)||Math.abs(x(from)-x(to))+Math.abs(y(from)-y(to))>max)return fail(type==="eye"?"Око выбирает врага по прямой на расстоянии до четырёх клеток.":"Зелье летит по прямой максимум на три клетки.");
  saveUndo();board[to].frozen=1;board[to].markedBy=type==="eye"?p.team:null;$("#status").textContent=type==="eye"?"Око отметило врага — тот пропустит следующий ход.":"Зелье попало! Враг пропустит следующий ход.";
 }else if(type==="trident"){
  if(!board[to]||board[to].team===p.team||!line(from,to)||Math.abs(x(from)-x(to))+Math.abs(y(from)-y(to))>2)return fail("Трезубец поражает врага по прямой на расстоянии одной-двух клеток.");
  saveUndo();capturedPieces.push({...board[to]});board[to]=null;$("#status").textContent="Трезубец метнул молнию и поразил цель!";
 }else if(type==="scales"){
  if(!board[to]||board[to].team!==p.team||!adjacent(from,to))return fail("Весы меняются местами только с соседней союзной фигурой.");
  saveUndo();board[from]=board[to];board[to]=p;$("#status").textContent="Весы поменяли фигуры местами.";
 }else if(type==="flower"){
  if(board[to]||dead.has(to)||!adjacent(from,to))return fail("Цветок возвращает потерянную фигуру на соседнюю свободную клетку.");
  const n=capturedPieces.findIndex(q=>q.team===p.team&&!["king","flower"].includes(q.type));if(n<0)return fail("У команды пока нет потерянных фигур для восстановления.");
  saveUndo();board[to]={...capturedPieces.splice(n,1)[0]};$("#status").textContent="Цветок вернул союзную фигуру на доску!";
 }else return false;
 specialAim="";selected=-1;renderCaptured();sync();render();return true;
}
function castAura(from,type){
 const p=board[from];if(!p||p.type!==type)return false;saveUndo();let count=0;
 for(let i=0;i<64;i++)if(board[i]?.team===p.team&&i!==from&&Math.max(Math.abs(i%8-from%8),Math.abs(Math.floor(i/8)-Math.floor(from/8)))===1){if(type==="horn")board[i].boost=1;else board[i].crownAura=1;count++}
 $("#status").textContent=type==="horn"?"Рог прозвучал: соседние союзники ускорены!":"Корона усилила соседние фигуры!";
 specialAim="";selected=-1;sync();render();return true;
}
function towerShielded(index){
 const p=board[index];if(!p)return false;
 for(let i=0;i<64;i++)if(board[i]?.type==="tower"&&board[i].team===p.team&&!p.shieldSpent&&Math.max(Math.abs(i%8-index%8),Math.abs(Math.floor(i/8)-Math.floor(index/8)))===1)return true;
 return false;
}
function clickSquare(i){if(gameOver&&(mode==="chess"||mode==="overchess"))return;
if(portalPhase===1){if(i!==selected&&board[i]&&board[i].team===board[selected]?.team&&board[i].type!=="portalMage"){portalFrom=i;portalPhase=2;$("#status").textContent="Выбери пустую клетку для телепорта или союзную фигуру для обмена местами.";render();return}$("#status").textContent="Сначала выбери союзную фигуру для портала.";return}
if(portalPhase===2){if(i===portalFrom){portalPhase=0;portalFrom=-1;$("#status").textContent="Портал отменён.";render();return}if(!board[i]&&!dead.has(i)){saveUndo();board[i]=board[portalFrom];board[portalFrom]=null;lastMove={from:portalFrom,to:i};$("#status").textContent="Портальщик переместил союзную фигуру через портал!";}else if(board[i]?.team===board[portalFrom]?.team){saveUndo();[board[i],board[portalFrom]]=[board[portalFrom],board[i]];$("#status").textContent="Союзные фигуры поменялись местами через портал!";}else{$("#status").textContent="Выбери пустую клетку или союзную фигуру.";return}portalPhase=0;portalFrom=-1;selected=-1;sync();render();return}
if(board[i]?.type==="portalMage"&&selected===i){const now=Date.now();if(portalTapIndex===i&&now-portalTapAt<1200)portalTapCount++;else portalTapCount=1;portalTapIndex=i;portalTapAt=now;if(portalTapCount>=2){portalTapCount=0;portalPhase=1;$("#status").textContent="Портальщик открыл портал! Выбери союзную фигуру.";render();return}}else if(board[i]?.type!=="portalMage"){portalTapIndex=-1;portalTapCount=0;}
if(specialAim&&selected>=0&&i!==selected){if(specialAbilityTarget(i))return}
if(specialAim&&selected>=0&&i===selected){if(specialAim==="horn"||specialAim==="crown"){castAura(i,specialAim);return}specialAim="";$("#status").textContent="Способность отменена.";render();return}
if(tool==="move"&&board[i]?.type==="darkKnight"&&(selected===i||selected<0)){
 const now=Date.now();if(darkKnightTapIndex===i&&now-darkKnightTapAt<1200)darkKnightTapCount++;else{darkKnightTapIndex=i;darkKnightTapCount=1}darkKnightTapAt=now;
 if(darkKnightTapCount>=3){const p=board[i];saveUndo();p.flying=!p.flying;if(!p.flying&&p.crushedUnder){capturedPieces.push({...p.crushedUnder});p.crushedUnder=null}darkKnightTapCount=0;darkKnightAiming=false;selected=i;$("#status").textContent=p.flying?"Чёрный Рыцарь взлетел! Нажми на клетку для перелёта. Три нажатия — посадка.":"Чёрный Рыцарь приземлился.";sync();render();return}
}else if(board[i]?.type!=="darkKnight"){darkKnightTapIndex=-1;darkKnightTapCount=0}
if(selected>=0&&board[selected]?.type==="darkKnight"&&board[selected].flying&&i!==selected&&tool==="move"){
 const p=board[selected];if(board[i]?.type==="cat"||board[i]?.type==="levi"||board[i]?.type==="darkKnight"){$("#status").textContent="Чёрный Рыцарь не может поглотить эту фигуру.";return}
 saveUndo();board[selected]=p.crushedUnder?{...p.crushedUnder}:null;p.crushedUnder=board[i]?{...board[i]}:null;board[i]=p;lastMove={from:selected,to:i};selected=i;$("#status").textContent="Чёрный Рыцарь переместился по воздуху.";sync();render();return
}
if(tool==="move"&&selected>=0&&board[selected]?.type==="darkKnight"&&darkKnightAiming&&i!==selected){if(darkKnightSwordTargets(selected).includes(i)){fireDarkKnightSword(selected,i);return}darkKnightAiming=false;if(board[i]&&(mode==="multi"?(board[i].team===team):((mode!=="chess"&&mode!=="overchess")||board[i].team===active))&&!(botEnabled&&active==="black")){selected=i;catAiming=false;leviAiming=false;render();return}render();return}
if(tool==="move"&&selected>=0&&board[selected]?.type==="darkKnight"&&i!==selected&&board[i]&&(mode==="multi"?(board[i].team===team):((mode!=="chess"&&mode!=="overchess")||board[i].team===active))&&!(botEnabled&&active==="black")){selected=i;darkKnightAiming=false;catAiming=false;leviAiming=false;render();return}
if(tool==="move"&&selected>=0&&board[selected]?.type==="darkKnight"&&i!==selected&&!darkKnightCanOccupy(i,selected)){$("#status").textContent="Чёрному Рыцарю нужны четыре свободные клетки (2×2).";return}
if(tool==="move"&&selected>=0&&board[selected]?.type!=="darkKnight"&&darkKnightAnchorAt(i)>=0){$("#status").textContent="Эта клетка занята Чёрным Рыцарём.";return}
if(tool==="move"&&board[i]?.type==="levi"&&(selected===i||selected<0)){
 const now=Date.now();if(leviTapIndex===i&&now-leviTapAt<1100)leviTapCount++;else{leviTapIndex=i;leviTapCount=1}leviTapAt=now;
 if(leviTapCount>=3){const p=board[i];saveUndo();if(p.flying){if(p.crushedUnder){capturedPieces.push({...p.crushedUnder});p.crushedUnder=null}p.flying=false;$("#status").textContent="Леви приземлился и раздавил фигуру под собой!";}else{p.flying=true;$("#status").textContent="Леви взлетел! Выбери любую клетку для полёта. Ещё три нажатия — приземление.";}leviTapCount=0;selected=i;leviAiming=false;catAiming=false;sync();render();return}
}else if(board[i]?.type!=="levi"){leviTapIndex=-1;leviTapCount=0}
if(selected>=0&&board[selected]?.type==="levi"&&board[selected].flying&&i!==selected&&tool==="move"){
 const p=board[selected];if(board[i]?.type==="cat"||board[i]?.type==="darkKnight"){$("#status").textContent="Леви не может раздавить эту особую фигуру.";return}
 saveUndo();board[selected]=p.crushedUnder?{...p.crushedUnder}:null;p.crushedUnder=board[i]?{...board[i]}:null;board[i]=p;lastMove={from:selected,to:i};selected=i;leviAiming=false;$("#status").textContent="Леви парит над "+String.fromCharCode(97+i%8)+(8-Math.floor(i/8))+". Нажми на него три раза, чтобы приземлиться.";sync();render();return
}
if(tool==="move"&&selected>=0&&board[selected]?.type==="cat"&&catAiming&&catLaserTargets(selected).includes(i)){fireCatLaser(selected);return}if(tool==="move"&&selected>=0&&board[selected]?.type==="levi"&&leviAiming&&leviLaserTargets(selected).includes(i)){fireLeviLaser(selected,i);return}if(snakeEnabled&&tool==="move"&&(mode!=="multi"||team===snakeTeam)){if(snakeStep(i))return}if(mode==="multi"&&active!==team){$("#status").textContent="Сейчас ход другой команды.";return}if(mode==="multi"&&!owner&&tool!=="move")return;if(tool==="square"){if(darkKnightAnchorAt(i)>=0){$("#status").textContent="Клетка занята Чёрным Рыцарём.";return}saveUndo();dead.has(i)?dead.delete(i):dead.add(i);sync();render();return}if(tool==="erase"){saveUndo();board[i]=null;sync();render();return}if(tool==="place"){if(darkKnightAnchorAt(i)>=0){$("#status").textContent="Эта клетка занята Чёрным Рыцарём.";return}if($("#piece").value==="darkKnight"&&!darkKnightCanOccupy(i)){$("#status").textContent="Чёрному Рыцарю нужны четыре свободные клетки (2×2).";return}saveUndo();if($("#piece").value==="tree"){for(let n=0;n<64;n++)if(board[n]?.team===$("#team").value)board[n]=null;}board[i]={type:$("#piece").value,team:$("#piece").value==="tree"?"black":$("#team").value};if(board[i].type==="tree")window.dispatchEvent(new Event("tree-appeared"));if(board[i].type==="archer"){board[i].ammo=3;board[i].reload=0;}sync();render();return}if(selected>=0&&board[selected]?.type==="levi"&&leviAiming){if(leviLaserTargets(selected).includes(i)){fireLeviLaser(selected,i);return}else if(i!==selected){$("#status").textContent="Выбери красную точку на линии лазера.";return}}if(selected<0){if(board[i]?.type==="scp096"&&tool==="move"){$("#status").textContent="Скромник действует самостоятельно и сам преследует ближайшую вражескую фигуру перед собой.";return}if(board[i]?.frozen>0){$("#status").textContent="Эта фигура оглушена и пропустит ход.";return}if(board[i]&&(mode==="multi"?(board[i].team===team):((mode!=="chess"&&mode!=="overchess")||board[i].team===active))&&!(botEnabled&&active==="black")){selected=i;catAiming=false;leviAiming=false;render()}return}if(selected===i){if(["eye","tower","crown","scales","flower","potion","trident","horn"].includes(board[i]?.type)){const t=board[i].type;if(t==="tower"){const n=board.filter((q,j)=>q&&q.team===board[i].team&&j!==i&&Math.max(Math.abs(j%8-i%8),Math.abs(Math.floor(j/8)-Math.floor(i/8)))===1).length;$("#status").textContent="Башня защищает "+n+" соседних союзников от первого удара.";}else{specialAim=t;$("#status").textContent=({eye:"Око: выбери врага по прямой до четырёх клеток.",crown:"Корона усилит соседних союзников.",scales:"Весы: выбери соседнюю союзную фигуру для обмена.",flower:"Цветок: выбери соседнюю пустую клетку для возвращения потерянной фигуры.",potion:"Зелье: выбери врага по прямой до трёх клеток.",trident:"Трезубец: выбери врага по прямой на одну-две клетки.",horn:"Рог усилит соседних союзников."})[t];}render();return}if(board[i]?.type==="darkKnight"){darkKnightAiming=!darkKnightAiming;catAiming=false;leviAiming=false;$("#status").textContent=darkKnightAiming?"Меч Чёрного Рыцаря: выбери клетку слева или справа (до трёх клеток).":"Режим меча отменён. Три нажатия — взлёт."}else if(board[i]?.type==="levi"){leviAiming=!leviAiming;catAiming=false;$("#status").textContent=leviAiming?"Леви целится: выбери красную точку для лазера.":"Прицеливание отменено."}else if(board[i]?.type==="cat"){catAiming=!catAiming;$("#status").textContent=catAiming?"Кот целится: выбери линию, все четыре лазера выстрелят одновременно.":"Прицеливание отменено."}else{leviAiming=false;catAiming=false;selected=-1}render();return}const p=board[selected];if(p?.type==="tree"){const dx=Math.abs(i%8-selected%8),dy=Math.abs(Math.floor(i/8)-Math.floor(selected/8));if(Math.max(dx,dy)!==1||dead.has(i)||board[i]?.team===p.team){$("#status").textContent="Древо размножается только на соседнюю свободную клетку или клетку врага.";return}saveUndo();const victim=board[i];if(victim)capturedPieces.push({...victim});board[i]={type:"tree",team:p.team};selected=-1;$("#status").textContent=victim?"Древо поглотило вражескую фигуру и создало копию!":"Древо создало копию!";sync();renderCaptured();render();return}if(p){if(board[i]?.team!==p.team&&towerShielded(i)){const victim=board[i];if(!victim.shieldSpent){victim.shieldSpent=true;$("#status").textContent="Башня приняла удар на себя! Союзная фигура спасена.";selected=-1;sync();render();return}}if(board[i]?.type==="levi"&&p.type!=="levi"&&p.team!==board[i].team){leviFinalRevenge(p.team,i);return}if((board[i]?.type==="darkKnight"&&(p.type==="cat"||p.type==="levi"))||(p.type==="darkKnight"&&(board[i]?.type==="cat"||board[i]?.type==="levi"))){$("#status").textContent="Кот и Леви не могут атаковать Чёрного Рыцаря, а он не нападает на них.";selected=-1;render();return}if(p.type==="levi"&&board[i]?.type==="king"){selected=-1;$("#status").textContent="Леви не может уничтожать королей.";render();return}if(p.type==="levi"&&board[i]?.type==="cat"){$("#status").textContent="Леви не может победить Кота!";selected=-1;render();return}if(p.type==="levi"&&(mode!=="chess"&&mode!=="overchess")&&!pseudoLegal(selected,i,p)){selected=-1;render();return}if(p.type==="darkKnight"&&(mode!=="chess"&&mode!=="overchess")&&!pseudoLegal(selected,i,p)){$("#status").textContent="Чёрный Рыцарь ходит как ферзь.";selected=-1;render();return}if((mode==="chess"||mode==="overchess")&&(p.team!==active||!legal(selected,i,p))){selected=-1;render();return}if(p.type==="toymaker"&&board[i]){$("#status").textContent="Игрушечник не может брать другие фигуры — он только передвигается как король.";selected=-1;render();return}saveUndo();if((mode==="chess"||mode==="overchess")&&(p.type==="pawn"||p.type==="rider"||p.type==="archer")&&(Math.floor(i/8)===0||Math.floor(i/8)===7)){const choice=(prompt("Превратить фигуру в: ферзь, ладья, слон или конь?","ферзь")||"ферзь").toLowerCase();p.type=({ферзь:"queen",ладья:"rook",слон:"bishop",конь:"knight"})[choice]||"queen";delete p.ammo;delete p.reload}const from=selected,captured=board[i];if(captured){capturedPieces.push({...captured});capturedMarks.add(i);if(mode==="overchess"&&p.type==="pawn"&&["knight","bishop","rook","queen"].includes(captured.type))p.pawnPowers=[...new Set([...(p.pawnPowers||[]),captured.type])];}if(p.type==="darkKnight"&&captured){p.eating=true;setTimeout(()=>{p.eating=false;sync();render()},900)}lastMove={from,to:i};if((mode==="chess"||mode==="overchess")){recordMove(from,i,p,captured,active);if((p.type==="pawn"||p.type==="rider"||p.type==="archer")&&i===epTarget&&from%8!==i%8&&!captured){const victim=i+(p.team==="white"?8:-8);if(board[victim]){capturedPieces.push({...board[victim]});capturedMarks.add(victim)}board[victim]=null;dead.add(victim)}if(p.type==="king"&&Math.abs(i-from)===2){const rookFrom=(p.team==="white"?56:0)+(i>from?7:0),rookTo=i>from?i-1:i+1;board[rookTo]=board[rookFrom];board[rookFrom]=null}epTarget=(p.type==="pawn"||p.type==="rider"||p.type==="archer")&&Math.abs(Math.floor(i/8)-Math.floor(from/8))===2?(from+i)/2:-1;if(p.type==="king"){castleRights[p.team+"K"]=false;castleRights[p.team+"Q"]=false}if(p.type==="rook"){if(from===56)castleRights.whiteQ=false;if(from===63)castleRights.whiteK=false;if(from===0)castleRights.blackQ=false;if(from===7)castleRights.blackK=false}if(captured?.type==="rook"){if(i===56)castleRights.whiteQ=false;if(i===63)castleRights.whiteK=false;if(i===0)castleRights.blackQ=false;if(i===7)castleRights.blackK=false}}board[i]=p;board[from]=null;if(p.boost>0)p.boost=0;if(p.crownAura>0)p.crownAura=0;for(const q of board)if(q?.team===p.team&&q.frozen>0)q.frozen--;selected=-1;scp096AfterMove();if(mode==="overchess"&&captured?.type==="king"){gameOver=true;$("#status").textContent="Король взят! Победила команда "+({white:"белых",black:"чёрных",green:"зелёных",red:"красных"}[p.team]||p.team)+"."}if((mode==="chess"||mode==="overchess")){tickArcherReload(board,p.team);active=nextOccupiedTeam(p.team);finishTurn()}else{tickArcherReload(board,p.team);active=nextOccupiedTeam(p.team)}sync();if((mode==="chess"||mode==="overchess")&&botEnabled&&active==="black")setTimeout(botMove,350)}render();if(captured?.type==="king"){window.dispatchEvent(new CustomEvent("chess-king-captured",{detail:{winner:p.team,loser:captured.team,capturedIndex:i,capturedKing:{...captured},board:board.map(q=>q?{...q}:null)}}))}if(board.some(q=>q?.type==="levi")&&board.some(q=>q?.type==="cat"))leviReaction("hug")}function pawnPowerAllows(a,b,p,power){
 const dx=b%8-a%8,dy=Math.floor(b/8)-Math.floor(a/8),x=Math.abs(dx),y=Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy);
 if(power==="knight")return x*y===2;
 if(power==="rook"&&dx!==0&&dy!==0)return false;
 if(power==="bishop"&&x!==y)return false;
 if(power==="queen"&&dx!==0&&dy!==0&&x!==y)return false;
 if(!["rook","bishop","queen"].includes(power))return false;
 let cx=a%8+sx,cy=Math.floor(a/8)+sy;
 while(cx!==b%8||cy!==Math.floor(b/8)){if(board[cy*8+cx])return false;cx+=sx;cy+=sy}
 return true;
}
function pseudoLegal(a,b,p){
  const dx=b%8-a%8,dy=Math.floor(b/8)-Math.floor(a/8),x=Math.abs(dx),y=Math.abs(dy);
  const forward=p.team==="white"?{x:0,y:-1}:p.team==="black"?{x:0,y:1}:p.team==="green"?{x:1,y:0}:{x:-1,y:0};
  if(a===b)return false;
  if(p.type==="toymaker")return !board[b]&&Math.max(x,y)===1;if(p.type==="tree")return Math.max(x,y)===1;
  if(board[b]?.team===p.team)return false;
  if(p.boost>0){const f=p.team==="white"?{x:0,y:-1}:p.team==="black"?{x:0,y:1}:p.team==="green"?{x:1,y:0}:{x:-1,y:0};if(dx===2*f.x&&dy===2*f.y&&!board[a+f.y*8+f.x]&&!board[b])return true;}if(p.crownAura>0&&Math.max(x,y)===2&&(!dx||!dy||x===y)&&!board[a+Math.sign(dx)+Math.sign(dy)*8]&&!board[b])return true;
  const clear=(sx,sy)=>{let cx=a%8+sx,cy=Math.floor(a/8)+sy;while(cx!==b%8||cy!==Math.floor(b/8)){const at=cy*8+cx;if(board[at]&&!(p.type==="darkKnight"&&darkKnightCells(a).includes(at)))return false;if(darkKnightAnchorAt(at)>=0&&darkKnightAnchorAt(at)!==a)return false;cx+=sx;cy+=sy}return true};
  switch(p.type){
    case"knight":return x*y===2;
    case"rider":{
      if(x*y===2)return true;
      const one=dx===forward.x&&dy===forward.y;
      const home=p.team==="white"?6:p.team==="black"?1:p.team==="green"?1:6;
      const axis=p.team==="white"||p.team==="black"?Math.floor(a/8):a%8;
      const two=dx===2*forward.x&&dy===2*forward.y;
      return (one&&!board[b])||(two&&axis===home&&!board[b]&&!board[a+forward.y*8+forward.x]);
    }
    case"eye":case"tower":case"crown":case"scales":case"flower":case"potion":case"trident":case"horn":case"portalMage":return Math.max(x,y)===1;case"king":return Math.max(x,y)===1||(x===2&&dy===0&&canCastle(a,b,p));
    case"pawn":case"archer":{
      const one=dx===forward.x&&dy===forward.y;
      const home=p.team==="white"?6:p.team==="black"?1:p.team==="green"?1:6;
      const axis=p.team==="white"||p.team==="black"?Math.floor(a/8):a%8;
      const two=dx===2*forward.x&&dy===2*forward.y;
      const capture=x===1&&y===1&&dx!==0&&dy!==0;
      const forwardCapture=(p.team==="white"||p.team==="black")?x===1&&dy===forward.y:dx===forward.x&&y===1;
      const normal=(one&&!board[b])||(two&&axis===home&&!board[b]&&!board[a+forward.y*8+forward.x])||(forwardCapture&&(!!board[b]||b===epTarget));
      if(normal)return true;
      if(p.type==="pawn"&&mode==="overchess"&&(p.pawnPowers||[]).some(power=>pawnPowerAllows(a,b,p,power)))return true;
      return false;
    }
    case"rook":case"levi":case"cat":return (dx===0||dy===0)&&clear(Math.sign(dx),Math.sign(dy));
    case"bishop":return x===y&&clear(Math.sign(dx),Math.sign(dy));
    case"queen":case"darkKnight":case"scp096":return (dx===0||dy===0||x===y)&&clear(Math.sign(dx),Math.sign(dy));
    case"golem":return Math.max(x,y)<=2&&Math.max(x,y)>0&&(!dx||!dy||x===y)&&clear(Math.sign(dx),Math.sign(dy));
    case"chameleon":{let hasNeighbor=false;for(let n=0;n<64;n++){const q=board[n];if(!q||n===a||q.type==="chameleon"||Math.max(Math.abs(n%8-a%8),Math.abs(Math.floor(n/8)-Math.floor(a/8)))!==1)continue;hasNeighbor=true;const own=p.type;p.type=q.type==="toymaker"?"king":q.type;const ok=pseudoLegal(a,b,p);p.type=own;if(ok)return true}return !hasNeighbor&&Math.max(x,y)===1;}
    default:return false;
  }
}
function canCastle(from,to,p){
  if((mode!=="chess"&&mode!=="overchess")||!["white","black"].includes(p.team)||Math.floor(from/8)!==(p.team==="white"?7:0))return false;
  const kingSide=to>from,rookFrom=(p.team==="white"?56:0)+(kingSide?7:0),right=castleRights[p.team+(kingSide?"K":"Q")];
  const rook=board[rookFrom];if(!right||!rook||rook.type!=="rook"||rook.team!==p.team)return false;
  const step=kingSide?1:-1;
  for(let f=from+step;f!==rookFrom;f+=step)if(board[f])return false;
  const enemy=p.team==="white"?"black":"white";
  for(let f=from;f!==to+step;f+=step)if(isAttacked(board,f,enemy))return false;
  return true;
}
function isAttacked(pos,target,bySide){
  const live=board;board=pos;const tx=target%8,ty=Math.floor(target/8);let attacked=false;
  for(let from=0;from<64&&!attacked;from++){
    const p=board[from];if(!p||p.team!==bySide)continue;
    const dx=tx-from%8,dy=ty-Math.floor(from/8),x=Math.abs(dx),y=Math.abs(dy);
    const forward=p.team==="white"?{x:0,y:-1}:p.team==="black"?{x:0,y:1}:p.team==="green"?{x:1,y:0}:{x:-1,y:0};
    if(p.type==="pawn"){attacked=(p.team==="white"||p.team==="black")?x===1&&dy===forward.y:dx===forward.x&&y===1;continue}
    if(p.type==="rider"){attacked=x*y===2||((p.team==="white"||p.team==="black")?x===1&&dy===forward.y:dx===forward.x&&y===1);continue}
    if(p.type==="king"){attacked=Math.max(x,y)===1;continue}
    if(p.type==="archer"){
      if((p.ammo??3)<=0||p.reload>0)continue;
      const step=forward.y*8+forward.x;
      for(let to=from+step;to>=0&&to<64;to+=step){
        if(p.team==="green"&&to%8===0||p.team==="red"&&to%8===7)break;
        if(pos[to]){attacked=to===target;break}
      }
      continue;
    }
    attacked=pseudoLegal(from,target,p);
  }
  board=live;return attacked;
}
function inCheck(pos,side){
  const king=pos.findIndex(p=>p?.type==="king"&&p.team===side);
  if(king<0)return false;
  const teams=mode==="multi"?["white","black","green","red"].filter(t=>t!==side):["white","black","green","red"].filter(t=>t!==side&&pos.some(p=>p?.team===t));
  return teams.some(enemy=>isAttacked(pos,king,enemy));
}
function legal(a,b,p){
  if(p.type==="darkKnight"&&(board[b]?.type==="cat"||board[b]?.type==="levi"||board[b]?.type==="darkKnight"))return false;
  const occupiedKnight=darkKnightAnchorAt(b);if(occupiedKnight>=0&&occupiedKnight!==a)return false;
  if(p.type==="darkKnight"&&!darkKnightCanOccupy(b,a))return false;
  if((board[b]?.type==="darkKnight")&&(p.type==="cat"||p.type==="levi"))return false;
  if(board[b]?.type==="king"&&p.type==="levi")return false;if(board[b]?.type==="cat"&&p.type==="levi")return false;if(board[b]?.type==="levi"&&p.type==="cat")return false;
  if(board[b]?.type==="levi"&&p.type!=="king")return false;
  if(mode==="chess"&&board[b]?.type==="king")return false;
  if(!pseudoLegal(a,b,p))return false;
  if(mode==="overchess")return true;if(mode!=="chess")return true;
  const next=board.slice();next[b]=p;next[a]=null;if((p.type==="pawn"||p.type==="rider"||p.type==="archer")&&b===epTarget&&a!==b&&!board[b]){const f=p.team==="white"?{x:0,y:-1}:p.team==="black"?{x:0,y:1}:p.team==="green"?{x:1,y:0}:{x:-1,y:0};next[b-f.y*8-f.x]=null;}
  const hasKing=next.some(q=>q?.type==="king"&&q.team===p.team);
  return (!hasKing||!inCheck(next,p.team))&&(p.type!=="king"||Math.abs(b-a)!==2||canCastle(a,b,p));
}
let futureMateStarted=false;
window.addEventListener("future-era-request",()=>{
  let eraBoard=board.map(p=>p?{...p}:null);
  let kingTeams=[...new Set(eraBoard.filter(p=>p?.type==="king").map(p=>p.team))];
  if(kingTeams.length<2){eraBoard=initial();kingTeams=["white","black"]}
  const winner=kingTeams.includes("white")?"white":kingTeams[0];
  const loser=kingTeams.find(t=>t!==winner)||"black";
  const capturedIndex=eraBoard.findIndex(p=>p?.type==="king"&&p.team===loser);
  window.dispatchEvent(new CustomEvent("chess-checkmate",{detail:{board:eraBoard,winner,capturedIndex:capturedIndex>=0?capturedIndex:4,loser}}));
});
function startFutureAfterMate(loser){
  if(mode!=="chess"||futureMateStarted||restaurantEnabled)return;
  const kingIndex=board.findIndex(p=>p?.type==="king"&&p.team===loser);
  const winner=board[lastMove?.to]?.team||nextOccupiedTeam(loser);
  if(!["white","black","green","red"].includes(winner)||winner===loser||kingIndex<0)return;
  futureMateStarted=true;
  window.dispatchEvent(new CustomEvent("chess-checkmate",{detail:{board:board.map(p=>p?{...p}:null),winner,capturedIndex:kingIndex,loser}}));
}
function finishTurn(){
 if(gameOver)return;
 const side=active;
 if(board.some(q=>q?.team===side&&q.frozen>0)){for(const q of board)if(q?.team===side&&q.frozen>0)q.frozen=0;active=nextOccupiedTeam(side);$("#status").textContent="Команда пропускает ход: фигуры оглушены!";if(mode==="overchess")return;finishTurn();return}
 const moves=movesFor(board,side);
 if(mode==="overchess"){$("#status").textContent=moves.length?"Ход "+({white:"белых",black:"чёрных",green:"зелёных",red:"красных"}[side]||side)+". Шах и мат отключены — победа только после взятия короля.":"У команды "+side+" сейчас нет ходов.";return}
 if(!moves.length&&restaurantEnabled)$("#status").textContent=restaurantNote||"Продолжай рейд в ресторане.";
 else if(!moves.length){gameOver=true;const names={white:"белых",black:"чёрных",green:"зелёных",red:"красных"};const mate=inCheck(board,side);$("#status").textContent=mate?"Мат! Нет ходов у "+names[side]+" команды.":"Пат! Нет доступных ходов у "+names[side]+" команды.";if(mate)startFutureAfterMate(side)}
 else if(inCheck(board,side))$("#status").textContent="Шах "+({white:"белому",black:"чёрному",green:"зелёному",red:"красному"}[side]||"")+" королю!";
 else $("#status").textContent=botEnabled?"Против бота · твой ход":"Ход "+({white:"белых",black:"чёрных",green:"зелёных",red:"красных"}[side]||side);
}
const pieceValue={pawn:100,knight:320,bishop:335,rook:500,queen:900,king:20000,rider:350,archer:240,darkKnight:1800,toymaker:900,chameleon:420,golem:600,portalMage:500};
function archerShotTarget(pos,from,side){
  const step=side==="white"?-8:side==="black"?8:side==="green"?1:-1;
  for(let to=from+step;to>=0&&to<64;to+=step){
    if(side==="green"&&to%8===0||side==="red"&&to%8===7)break;
    if(pos[to])return to;
  }
  return -1;
}
function tickArcherReload(pos,side){
  for(const p of pos)if(p?.type==="archer"&&(!side||p.team===side)&&p.reload>0){p.reload--;if(p.reload===0)p.ammo=3}
}
function movesFor(pos,side,ep=epTarget,rights=castleRights){
  const liveBoard=board,liveEp=epTarget,liveRights=castleRights;
  board=pos;epTarget=ep;castleRights=rights;const out=[];
  for(let from=0;from<64;from++)if(board[from]?.team===side&&!dead.has(from)){
    const p=board[from];
    for(let to=0;to<64;to++)if(!dead.has(to)&&legal(from,to,p))out.push({from,to,kind:"move"});
    if(p.type==="archer"&&(p.ammo??3)>0&&!(p.reload>0)){
      const to=archerShotTarget(pos,from,side);
      if(to>=0&&pos[to]?.type!=="king"){
        const after=pos.slice();after[to]=null;
        if((mode!=="chess"&&mode!=="overchess")||!inCheck(after,side))out.push({from,to,kind:"shoot"});
      }
    }
  }
  board=liveBoard;epTarget=liveEp;castleRights=liveRights;return out;
}
function applyBotMove(state,m){
  const next=state.board.map(p=>p?{...p}:null),p={...next[m.from]};
  let nextEp=-1;const rights={...state.castleRights};
  if(m.kind==="shoot"){
    next[m.to]=null;p.ammo=Math.max(0,(p.ammo??3)-1);if(p.ammo===0)p.reload=3;
    next[m.from]=p;
    return {board:next,epTarget:state.epTarget,castleRights:rights};
  }
  const captured=next[m.to];
  if(mode==="overchess"&&p.type==="pawn"&&["knight","bishop","rook","queen"].includes(captured?.type))p.pawnPowers=[...new Set([...(p.pawnPowers||[]),captured.type])];
  if((p.type==="pawn"||p.type==="rider"||p.type==="archer")&&m.to===state.epTarget&&m.from%8!==m.to%8&&!captured)next[m.to+(p.team==="white"?8:-8)]=null;
  if(p.type==="king"&&Math.abs(m.to-m.from)===2){
    const rookFrom=(p.team==="white"?56:0)+(m.to>m.from?7:0),rookTo=m.to>m.from?m.to-1:m.to+1;
    next[rookTo]=next[rookFrom];next[rookFrom]=null;
  }
  if(p.type==="king"){rights[p.team+"K"]=false;rights[p.team+"Q"]=false}
  if(p.type==="rook"){
    if(m.from===56)rights.whiteQ=false;if(m.from===63)rights.whiteK=false;
    if(m.from===0)rights.blackQ=false;if(m.from===7)rights.blackK=false;
  }
  if(captured?.type==="rook"){
    if(m.to===56)rights.whiteQ=false;if(m.to===63)rights.whiteK=false;
    if(m.to===0)rights.blackQ=false;if(m.to===7)rights.blackK=false;
  }
  if((p.type==="pawn"||p.type==="rider"||p.type==="archer")&&Math.abs(Math.floor(m.to/8)-Math.floor(m.from/8))===2)nextEp=(m.from+m.to)/2;
  next[m.to]=p;next[m.from]=null;
  if((p.type==="pawn"||p.type==="rider"||p.type==="archer")&&(Math.floor(m.to/8)===0||Math.floor(m.to/8)===7))next[m.to].type="queen";
  tickArcherReload(next,p.team);
  return {board:next,epTarget:nextEp,castleRights:rights};
}
function evaluate(pos){
  let score=0,blackKing=false,whiteKing=false;
  for(let i=0;i<64;i++){const p=pos[i];if(!p)continue;const sign=p.team==="black"?1:-1;score+=sign*(pieceValue[p.type]||0);
    if(p.type==="king"){if(sign===1)blackKing=true;else whiteKing=true}
    const file=i%8,rank=Math.floor(i/8),center=3.5-Math.abs(3.5-file)+3.5-Math.abs(3.5-rank);
    if(p.type!=="king")score+=sign*center*(p.type==="knight"||p.type==="bishop"?7:3);
    if(p.type==="pawn"){score+=sign*(p.team==="black"?rank:7-rank)*5;if(p.pawnPowers?.length)score+=sign*p.pawnPowers.reduce((v,t)=>v+({knight:150,bishop:130,rook:180,queen:260}[t]||0),0);}
    if(p.type==="rider")score+=sign*center*5;
    if(p.type==="archer"){
      score+=sign*((p.ammo??3)*24-(p.reload??0)*13);
      const target=archerShotTarget(pos,i,p.team);
      if(target>=0){
        const targetValue=pieceValue[pos[target].type]||100;
        score+=sign*(pos[target].team===p.team?-targetValue:targetValue)*.13;
      }
    }
  }
  if(!blackKing)return -25000;if(!whiteKing)return 25000;return score;
}
function moveOrderScore(pos,m){const target=pos[m.to],victim=target?(pieceValue[target.type]||100):0;const mover=pos[m.from],promotion=mover&&(mover.type==="pawn"||mover.type==="rider"||mover.type==="archer")&&(Math.floor(m.to/8)===0||Math.floor(m.to/8)===7)?800:0;const center=3.5-Math.abs(3.5-m.to%8)+3.5-Math.abs(3.5-Math.floor(m.to/8));return victim*10-(pieceValue[mover?.type]||0)*.08+promotion+center*2+(m.kind==="shoot"?15:0)}
function search(state,depth,side,alpha,beta){
  if(depth===0)return evaluate(state.board);
  const moves=movesFor(state.board,side,state.epTarget,state.castleRights);
  if(!moves.length)return evaluate(state.board)+(inCheckWithState(state,side)?(side==="white"?-30000:30000):0);
  moves.sort((a,b)=>moveOrderScore(state.board,b)-moveOrderScore(state.board,a));
  if(side==="black"){let best=-Infinity;for(const m of moves){const nextSide=m.kind==="shoot"?"black":"white";const value=search(applyBotMove(state,m),depth-1,nextSide,alpha,beta);best=Math.max(best,value);alpha=Math.max(alpha,best);if(beta<=alpha)break}return best}
  let best=Infinity;for(const m of moves){const nextSide=m.kind==="shoot"?"white":"black";const value=search(applyBotMove(state,m),depth-1,nextSide,alpha,beta);best=Math.min(best,value);beta=Math.min(beta,best);if(beta<=alpha)break}return best;
}
function inCheckWithState(state,side){
  const liveBoard=board,liveEp=epTarget,liveRights=castleRights;
  board=state.board;epTarget=state.epTarget;castleRights=state.castleRights;
  const result=inCheck(state.board,side);
  board=liveBoard;epTarget=liveEp;castleRights=liveRights;return result;
}
function restaurantBotTurn(){
 if(!botEnabled||!restaurantEnabled||(mode!=="chess"&&mode!=="overchess")||restaurantTeam!=="white"||active!=="black"||["raid-won","manager-arrested","raid-lost"].includes(restaurantPhase))return false;
 const level=$("#botLevel")?.value||"genius",risk={human:.82,strong:.27,genius:.01}[level]??.01;
 const ready=board.findIndex((p,i)=>p?.team==="black"&&Math.floor(i/8)===4&&[3,4].includes(i%8));
 const current=Object.entries(restaurantRaiders).filter(([,p])=>p?.team==="black"&&!["cook","boss","manager"].includes(p.type));
 if(!current.length&&ready<0){
  // Пока на шахматной доске остались чёрные фигуры, обычный ИИ должен довести их до входа.
  // Поражение фиксируем только когда больше некому продолжать рейд.
  if(board.some(p=>p?.team==="black"))return false;
  restaurantPhase="raid-lost";restaurantBotLossPending=false;restaurantNote="Все налётчики бота выбыли. Повара защитили ресторан — рейд провален.";active="white";sync();render();$("#status").textContent=restaurantNote;return true;
 }
 botThinking=true;
 const scheduledBoard=board,scheduledRaiders=restaurantRaiders;
 setTimeout(()=>{
  // Не применяем отложенный ход, если игрок успел выключить режим, сменить игру или начать новую позицию.
  if(!botEnabled||!restaurantEnabled||(mode!=="chess"&&mode!=="overchess")||active!=="black"||gameOver||board!==scheduledBoard||restaurantRaiders!==scheduledRaiders){botThinking=false;return}
  const live=Object.entries(restaurantRaiders).filter(([,p])=>p?.team==="black"&&!["cook","boss","manager"].includes(p.type));
  const entryCell=ready>=0?([27,28].find(cell=>!restaurantRaiders[cell])??-1):-1;
  if(ready>=0&&entryCell>=0&&board[ready]?.team==="black"){
   saveUndo();const attacker={...board[ready]};board[ready]=null;
   if(!restaurantDefeatedGuards.includes(entryCell)){restaurantDefeatedGuards.push(entryCell);capturedPieces.push({type:"rook",team:"white"});restaurantNote="Бот победил охранника и вошёл в ресторан."}
   restaurantRaiders[entryCell]=attacker;if(!restaurantBotRiskRolled){restaurantBotRiskRolled=true;restaurantBotLossPending=Math.random()<risk}spawnRestaurantCooks();if(!restaurantRaiders[7])restaurantRaiders[7]={type:"manager",team:"white",hp:100};
   restaurantPhase=restaurantDefeatedGuards.length>=2?"inside":"guards";
  }else if(live.length){
   const injured=live.filter(([,p])=>(p.hp??100)<=50);const candidates=injured.length?injured:live;const [key,actor]=candidates.sort((a,b)=>injured.length?(a[1].hp??100)-(b[1].hp??100):(b[1].hp??100)-(a[1].hp??100))[0],from=Number(key);
   const shouldBuy=(actor.hp??100)<=50;
   let targetIndex=shouldBuy?4:-1;
   const cooks=Object.entries(restaurantRaiders).filter(([,p])=>p?.type==="cook");
   if(targetIndex<0&&cooks.length){
    targetIndex=Number(cooks.sort((a,b)=>Math.max(Math.abs(Number(a[0])%8-from%8),Math.abs(Math.floor(Number(a[0])/8)-Math.floor(from/8)))-Math.max(Math.abs(Number(b[0])%8-from%8),Math.abs(Math.floor(Number(b[0])/8)-Math.floor(from/8))))[0][0]);
   }else if(targetIndex<0)targetIndex=40;
   const dist=(a,b)=>Math.max(Math.abs(a%8-b%8),Math.abs(Math.floor(a/8)-Math.floor(b/8)));
   if(restaurantBotLossPending){targetIndex=7;restaurantNote=level==="genius"?"Бот «Играет как Леви» выбрал рискованный тактический манёвр.":level==="human"?"Бот («Автор сайта») допустил серьёзную ошибку.":"Бот выбрал рискованный маршрут."}
   if(from===4&&shouldBuy){
    saveUndo();let restored=0;
    for(let i=0;i<capturedPieces.length&&restored<2;){if(capturedPieces[i]?.team==="black"){const slot=board.findIndex((p,n)=>!p&&!dead.has(n));if(slot<0)break;board[slot]={...capturedPieces[i]};capturedPieces.splice(i,1);restored++}else i++}
    delete restaurantRaiders[from];restaurantNote="Бот обменял одного налётчика на бургер и большую картошку. Возвращено фигур: "+restored+".";
   }else if(dist(from,targetIndex)<=1&&restaurantRaiders[targetIndex]&&targetIndex!==from){
    const target=restaurantRaiders[targetIndex];
    if(target.type==="manager"){saveUndo();delete restaurantRaiders[from];restaurantBotLossPending=false;restaurantPhase="manager-arrested";restaurantNote="Бот выбрал опасный путь и был пойман управляющим."}
    else if(target.type==="cook"){saveUndo();target.hp=Math.max(0,(target.hp??50)-10);if(target.hp===0){delete restaurantRaiders[targetIndex]}restaurantNote="Бот атаковал повара. У повара осталось "+target.hp+" HP."}
    else if(target.type==="boss"&&restaurantPhase==="boss"){saveUndo();target.hp=Math.max(0,(target.hp??100)-10);actor.hp=Math.max(0,(actor.hp??100)-10);if(target.hp===0){delete restaurantRaiders[targetIndex];delete restaurantRaiders[from];restaurantPhase="raid-won";restaurantNote="Бот победил босса! РЕЙД УДАЛСЯ."}else if(actor.hp===0){capturedPieces.push({...actor});delete restaurantRaiders[from];restaurantNote="Босс победил фигуру бота. У босса осталось "+target.hp+" HP."}else restaurantNote="Бот атаковал босса. Босс: "+target.hp+" HP."}
   }else if(targetIndex===7){saveUndo();delete restaurantRaiders[from];restaurantBotLossPending=false;restaurantPhase="manager-arrested";restaurantNote="Бот попался управляющему и проиграл рейд."}
   else{
    const goals=targetIndex===4?[targetIndex]:Array.from({length:72},(_,i)=>i!==7&&dist(i,targetIndex)===1);
    const queue=[from],prev=new Map([[from,-1]]);let goal=-1;
    for(let q=0;q<queue.length&&goal<0;q++){const at=queue[q];if(goals.includes(at)){goal=at;break}
     for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=at%8+dx,y=Math.floor(at/8)+dy,to=y*8+x;if(x<0||x>7||y<0||y>8||(y===3&&x!==3&&x!==4)||prev.has(to)||to===7||(restaurantRaiders[to]&&to!==targetIndex))continue;prev.set(to,at);queue.push(to)}
    }
    if(goal>=0&&goal!==from){let step=goal;while(prev.get(step)!==from&&prev.get(step)!==-1)step=prev.get(step);if(prev.get(step)===from){saveUndo();delete restaurantRaiders[from];restaurantRaiders[step]=actor;restaurantNote="Бот продвигается по ресторану."}}
   }
   if(!Object.values(restaurantRaiders).some(p=>p?.type==="cook")&&!["raid-won","manager-arrested","raid-lost"].includes(restaurantPhase)){restaurantPhase="boss";if(!restaurantRaiders[40])restaurantRaiders[40]={type:"boss",team:"white",hp:100}}
  }
  if(!["raid-won","manager-arrested","raid-lost"].includes(restaurantPhase)&&Object.values(restaurantRaiders).some(p=>p?.type==="cook"))restaurantCookTurn("black");
  const botRaidersRemain=Object.values(restaurantRaiders).some(p=>p?.team==="black"&&!["cook","boss","manager"].includes(p.type));
  const botCanStillEnter=board.some(p=>p?.team==="black");
  if(!["raid-won","manager-arrested","raid-lost"].includes(restaurantPhase)&&!botRaidersRemain&&!botCanStillEnter){restaurantPhase="raid-lost";restaurantBotLossPending=false;restaurantNote="Все налётчики бота выбыли. Повара защитили ресторан — рейд провален."}
  restaurantSelected=-1;active="white";botThinking=false;sync();render();if(["raid-won","manager-arrested","raid-lost"].includes(restaurantPhase))$("#status").textContent=restaurantNote;
 },450);
 return true;
}
function botUseSpecialAbility(){
 const xy=i=>[i%8,Math.floor(i/8)],clear=(a,b)=>{const [x,y]=xy(a),[u,v]=xy(b),dx=Math.sign(u-x),dy=Math.sign(v-y);if(x!==u&&y!==v)return false;for(let cx=x+dx,cy=y+dy;cx!==u||cy!==v;cx+=dx,cy+=dy)if(board[cy*8+cx])return false;return true};
 const enemy=board.map((p,i)=>p?.team==="white"?i:-1).filter(i=>i>=0),ally=board.map((p,i)=>p?.team==="black"?i:-1).filter(i=>i>=0);
 const actions=[];
 for(const from of ally){const p=board[from],[x,y]=xy(from),adj=ally.filter(i=>i!==from&&Math.max(Math.abs(i%8-x),Math.abs(Math.floor(i/8)-y))===1);
  if(p.type==="trident")for(const to of enemy)if(clear(from,to)&&Math.abs(to%8-x)+Math.abs(Math.floor(to/8)-y)<=2&&board[to].type!=="king")actions.push({from,to,score:(pieceValue[board[to].type]||180)+60,kind:"trident"});
  if(p.type==="potion"||p.type==="eye")for(const to of enemy)if(clear(from,to)&&Math.abs(to%8-x)+Math.abs(Math.floor(to/8)-y)<=(p.type==="eye"?4:3)&&!board[to].frozen)actions.push({from,to,score:(pieceValue[board[to].type]||100)*.7+80,kind:p.type});
  if(p.type==="tower"&&adj.some(i=>!board[i].shieldSpent))actions.push({from,to:from,score:0,kind:"tower"});
  if((p.type==="crown"||p.type==="horn")&&adj.some(i=>!board[i].boost&&!board[i].crownAura))actions.push({from,to:from,score:adj.length*35,kind:p.type});
  if(p.type==="flower"&&capturedPieces.some(q=>q.team==="black"&&!["king","flower"].includes(q.type))&&Array.from({length:64},(_,i)=>i).some(i=>!board[i]&&Math.max(Math.abs(i%8-x),Math.abs(Math.floor(i/8)-y))===1))actions.push({from,to:from,score:220,kind:"flower"});
  if(p.type==="scales"&&adj.some(i=>(pieceValue[p.type]||0)<(pieceValue[board[i].type]||0)))actions.push({from,to:adj.sort((a,b)=>(pieceValue[board[b].type]||0)-(pieceValue[board[a].type]||0))[0],score:100,kind:"scales"});
 }
 actions.sort((a,b)=>b.score-a.score);const best=actions[0],level=$("#botLevel")?.value||"genius",chance={genius:1,strong:.72,human:.2}[level]??1;if(!best||best.score<100||Math.random()>chance)return false;
 saveUndo();const p=board[best.from];
 if(best.kind==="trident"){capturedPieces.push({...board[best.to]});board[best.to]=null;$("#status").textContent="Бот атакует трезубцем на расстоянии!";}
 else if(best.kind==="eye"||best.kind==="potion"){board[best.to].frozen=1;$("#status").textContent=best.kind==="eye"?"Око бота оглушило твою фигуру!":"Бот бросил зелье — фигура оглушена!";}
 else if(best.kind==="scales"){const q=board[best.to];board[best.to]=p;board[best.from]=q;$("#status").textContent="Весы бота поменяли союзные фигуры местами.";}
 else if(best.kind==="flower"){const [x,y]=xy(best.from);let spot=-1;for(let i=0;i<64;i++)if(!board[i]&&Math.max(Math.abs(i%8-x),Math.abs(Math.floor(i/8)-y))===1){spot=i;break}const n=capturedPieces.findIndex(q=>q.team==="black"&&!["king","flower"].includes(q.type));if(spot>=0&&n>=0)board[spot]={...capturedPieces.splice(n,1)[0]};$("#status").textContent="Цветок бота вернул союзную фигуру!";}
 else if(best.kind==="crown"||best.kind==="horn"){for(const i of ally)if(i!==best.from&&Math.max(Math.abs(i%8-best.from%8),Math.abs(Math.floor(i/8)-Math.floor(best.from/8)))===1)board[i][best.kind==="crown"?"crownAura":"boost"]=1;$("#status").textContent=best.kind==="crown"?"Корона бота усилила соседей!":"Рог бота ускорил соседей!";}
 else return false;
 active="white";botThinking=false;sync();renderCaptured();render();finishTurn();return true;
}
function botMove(){
  if(!botEnabled||(mode!=="chess"&&mode!=="overchess")||active!=="black"||botThinking||gameOver)return;
  if(restaurantBotTurn())return;
  const gameMode=mode,style=$("#botStyle")?.value||botStyle;botStyle=style;
  if(gameMode==="overchess"&&style==="classic")mode="chess";
  // ИИ умеет применять лазер Леви, если линия выгодна и не задевает собственные важные фигуры.
  const leviShots=[];
  for(let from=0;from<64;from++)if(board[from]?.type==="levi"&&board[from].team==="black"){
    for(const to of leviLaserTargets(from)){
      let x=from%8+Math.sign(to%8-from%8),y=Math.floor(from/8)+Math.sign(Math.floor(to/8)-Math.floor(from/8)),score=0;
      while(x>=0&&x<8&&y>=0&&y<8){const at=y*8+x,p=board[at];if(p&&p.type!=="king")score+=(p.team==="black"?-1:1)*({pawn:1,knight:3,bishop:3,rook:5,queen:9,levi:7,rider:3,archer:2,flagbearer:2}[p.type]||2);if(at===to)break;x+=Math.sign(to%8-from%8);y+=Math.sign(Math.floor(to/8)-Math.floor(from/8))}
      if(score>=5){const preview=board.slice();let px=from%8+Math.sign(to%8-from%8),py=Math.floor(from/8)+Math.sign(Math.floor(to/8)-Math.floor(from/8));while(px>=0&&px<8&&py>=0&&py<8){const at=py*8+px;if(preview[at]?.type!=="king")preview[at]=null;if(at===to)break;px+=Math.sign(to%8-from%8);py+=Math.sign(Math.floor(to/8)-Math.floor(from/8))}if(!preview.some(q=>q?.type==="king"&&q.team==="black")||!inCheck(preview,"black"))leviShots.push({from,to,score})}
    }
  }
  if(style!=="classic"&&leviShots.length){
    leviShots.sort((a,b)=>b.score-a.score);
    const levelNow=$("#botLevel")?.value||"genius",chance={genius:1,strong:.7,human:.18}[levelNow]??1;
    if(Math.random()<chance){fireLeviLaser(leviShots[0].from,leviShots[0].to);return}
  }
  if(style!=="classic"&&botUseSpecialAbility())return;
  botThinking=true;const level=$("#botLevel")?.value||"genius",settings={genius:{depth:3,blunder:0},strong:{depth:2,blunder:.13},human:{depth:1,blunder:.82}}[level]||{depth:3,blunder:.01};
  const root={board:board.slice(),epTarget,castleRights:{...castleRights}},moves=movesFor(root.board,"black",root.epTarget,root.castleRights),ranked=[];moves.sort((a,b)=>moveOrderScore(root.board,b)-moveOrderScore(root.board,a));let rootAlpha=-Infinity;
  for(const m of moves){const state=applyBotMove(root,m);let score=search(state,settings.depth-1,m.kind==="shoot"?"black":"white",rootAlpha,Infinity);if(restaurantEnabled&&restaurantTeam==="white"){const entryDist=pos=>{let best=99;for(let i=0;i<64;i++)if(pos[i]?.team==="black")for(const e of [35,36])best=Math.min(best,Math.max(Math.abs(i%8-e%8),Math.abs(Math.floor(i/8)-Math.floor(e/8))));return best};score+=(entryDist(root.board)-entryDist(state.board))*120;if(root.board[m.from]?.team==="black"&&(m.to===35||m.to===36))score+=1200;}ranked.push({m,state,score});rootAlpha=Math.max(rootAlpha,score)}
  if(!ranked.length){
    mode=gameMode;botThinking=false;
    if(restaurantEnabled){active="white";$("#status").textContent="У бота нет шахматных ходов, но рейд продолжается. Твой ход." ;sync();render();return}
    const botMated=inCheck(board,"black");$("#status").textContent=botMated?"Мат! Белые победили.":"У бота нет доступных ходов";gameOver=true;if(botMated)startFutureAfterMate("black");return
  }
  ranked.sort((a,b)=>b.score-a.score);
  let choice=ranked[0];
  if(ranked.length>1&&Math.random()<settings.blunder){const pool=ranked.slice(1,Math.min(ranked.length,level==="genius"?4:7));choice=pool[Math.floor(Math.random()*pool.length)]||choice}
  mode=gameMode;
  if(choice.m.kind==="shoot"){
    saveUndo();
    const sq=i=>String.fromCharCode(97+i%8)+(8-Math.floor(i/8));
    if(root.board[choice.m.to])capturedPieces.push({...root.board[choice.m.to]});moveHistory.push({side:"black",text:"Лучник "+sq(choice.m.from)+" ⇢ "+sq(choice.m.to)+" (выстрел)"});
    renderHistory();
    lastMove={from:choice.m.from,to:choice.m.to};board=choice.state.board;epTarget=choice.state.epTarget;castleRights=choice.state.castleRights;
    botThinking=false;
    $("#status").textContent="Бот стреляет лучником и продолжает ход.";
    render();
    setTimeout(botMove,180);
    return;
  }
  saveUndo();if(root.board[choice.m.to])capturedPieces.push({...root.board[choice.m.to]});recordMove(choice.m.from,choice.m.to,root.board[choice.m.from],root.board[choice.m.to],"black");
  lastMove={from:choice.m.from,to:choice.m.to};board=choice.state.board;epTarget=choice.state.epTarget;castleRights=choice.state.castleRights;active="white";botThinking=false;if(gameMode==="overchess"&&style==="aware"&&!board.some(q=>q?.type==="king"&&q.team==="white")){gameOver=true;$("#status").textContent="Король взят! Умный бот победил."}else finishTurn();
  const labels={genius:"Гений · играет как Леви",strong:"Нормальный",human:"Глупый — автор сайта"};
  if(!gameOver)$("#status").textContent="Бот («"+(style==="classic"?"Классический · ищет мат": "Знает наследие · берёт короля")+" · "+labels[level]+"») сделал ход. Твой ход.";render();
}
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{const requested=b.dataset.mode;mode=requested==="battle"?"chess":requested;if(requested==="overchess")$("#botStyle").value="aware";else if(requested==="chess"||requested==="battle")$("#botStyle").value="classic";if((mode==="chess"||mode==="overchess"))futureMateStarted=false;if(requested==="battle"){botEnabled=true;active="white";gameOver=false;botThinking=false;selected=-1}else if(botEnabled){botEnabled=false;botThinking=false}$("#botBtn").textContent=botEnabled?"Завершить битву":"Начать битву";document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("active",x.dataset.mode===(botEnabled&&(mode==="chess"||mode==="overchess")?"battle":mode)));$("#lobby").classList.toggle("hidden",mode!=="multi");$("#status").textContent=mode==="multi"?"Онлайн-режим":mode==="overchess"?"Шахматы с наследием · бери короля":(mode==="chess"||mode==="overchess")?(botEnabled?"Битва против ИИ · ты играешь белыми":"Классические шахматы"):"Локальная песочница";tool="move";document.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("active",x.dataset.tool==="move"));updateRoomPermissions();render();if((mode==="chess"||mode==="overchess")&&botEnabled&&active==="black")setTimeout(botMove,350)});document.querySelectorAll("[data-tool]").forEach(b=>b.onclick=()=>{tool=b.dataset.tool;selected=-1;document.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("active",x===b))});$("#turnBtn").onclick=()=>{const previous=active;tickArcherReload(board,previous);active=nextOccupiedTeam(previous);sync();render()};
$("#botBtn").onclick=()=>{botEnabled=!botEnabled;botThinking=false;botStyle=$("#botStyle")?.value||"aware";if(botEnabled)futureMateStarted=false;$("#botBtn").textContent=botEnabled?"Завершить битву":"Начать битву";if(botEnabled){if(mode!=="overchess")mode="chess";active="white";gameOver=false;selected=-1;$("#lobby").classList.add("hidden");$("#status").textContent="Битва против ИИ · ты играешь белыми";}else{$("#status").textContent="Классические шахматы"}document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("active",x.dataset.mode===(botEnabled?"battle":mode)));render()};$("#shootBtn").onclick=()=>{
  if(selected<0||board[selected]?.type!=="archer"){alert("Сначала выбери лучника.");return}
  const p=board[selected];
  if((mode==="chess"||mode==="overchess")&&(gameOver||p.team!==active||(botEnabled&&active==="black"))){alert("Сейчас нельзя использовать эту фигуру.");return}
  if(mode==="multi"&&!owner&&p.team!==team){alert("Можно стрелять только своим лучником.");return}
  if(p.reload>0||p.ammo<=0){alert("Лучник перезаряжается.");return}
  const step=p.team==="white"?-8:p.team==="black"?8:p.team==="green"?1:-1;
  let target=selected+step;
  while(target>=0&&target<64&&!(p.team==="green"&&target%8===0)&&!(p.team==="red"&&target%8===7)&&!board[target])target+=step;
  if(target<0||target>=64||(p.team==="green"&&target%8===0)||(p.team==="red"&&target%8===7)){alert("На линии огня нет цели.");return}
  if(board[target]?.type==="king"&&(mode==="chess"||mode==="overchess")){alert("Короля нельзя брать: нужно поставить мат.");return}
  const next=board.slice();
  next[target]=null;
  if((mode==="chess"||mode==="overchess")&&inCheck(next,p.team)){alert("Этот выстрел оставит твоего короля под шахом.");return}
  saveUndo();if(board[target])capturedPieces.push({...board[target]})
  const captured=board[target];lastMove={from:selected,to:target};
  if(captured){board[target]=null;dead.add(target)}
  p.ammo--;
  if(p.ammo===0)p.reload=3;
  if((mode==="chess"||mode==="overchess")){
    const sq=i=>String.fromCharCode(97+i%8)+(8-Math.floor(i/8));
    moveHistory.push({side:active,text:"Лучник "+sq(selected)+" ⇢ "+sq(target)+" (выстрел"+(captured?", взятие":"")+")"});
    renderHistory();
  }
  try{
    const C=window.AudioContext||window.webkitAudioContext;
    if(soundEnabled&&C){const c=new C(),o=c.createOscillator(),g=c.createGain();o.type="sawtooth";o.frequency.setValueAtTime(520,c.currentTime);o.frequency.exponentialRampToValueAtTime(110,c.currentTime+.18);g.gain.setValueAtTime(.08,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.2);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.21)}
  }catch{}
  selected=-1;sync();render();
};$("#snakeToggle")?.addEventListener("click",()=>{if(snakeEnabled){snakeEnabled=false;snakeBody=[];snakePieces=[];$("#snakeToggle").textContent="Змейка: выкл.";$("#snakeToggle").classList.remove("active");$("#status").textContent="Режим змейки выключен";sync();render()}else snakeStart()});$("#resetBtn").onclick=()=>{
  if(mode==="multi"&&!owner){$("#status").textContent="Сбросить доску может только владелец комнаты.";return}
  if((mode==="chess"||mode==="overchess")&&!botEnabled&&!confirm("Сбросить доску и начать с пустого поля?"))return;
  boardResetAt=Date.now();sync();const el=$("#board");if(el){el.classList.remove("board-throw","board-arrive");void el.offsetWidth;el.classList.add("board-throw")}
  $("#resetBtn").disabled=true;
  setTimeout(()=>{
    snakeEnabled=false;snakeBody=[];snakePieces=[];futureMateStarted=false;restaurantEnabled=false;restaurantRaiders={};restaurantDefeatedGuards=[];restaurantPhase="guards";restaurantNote="Охрана закрывает вход: впереди две ладьи-охранника.";renderRestaurant();
    undoStack=[];redoStack=[];board=Array(64).fill(null);dead.clear();capturedPieces=[];arrows={};selected=-1;leviAiming=false;lastMove=null;active="white";botThinking=false;gameOver=false;epTarget=-1;castleRights={whiteK:true,whiteQ:true,blackK:true,blackQ:true};moveHistory=[];renderHistory();renderCaptured();
    if(el){el.classList.remove("board-throw");render();void el.offsetWidth;el.classList.add("board-arrive");setTimeout(()=>el.classList.remove("board-arrive"),520)}else render();
    $("#resetBtn").disabled=false;$("#status").textContent="Новая пустая доска. Расставляй фигуры!";sync();
  },420);
};window.addEventListener("chess-room-leave",()=>{socket?.close();socket=null;room=null;owner=false;roomPlayers=[];roomBotThinking=false;roomBotKey="";$("#roomLabel").textContent="";$("#roomInfo").textContent="";history.replaceState(null,"",location.pathname);updateRoomPermissions()});$("#joinBtn").onclick=()=>{let code=$("#roomCode").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8)||Math.random().toString(36).slice(2,8).toUpperCase();$("#roomCode").value=code;socket?.close();const wsOverride=document.querySelector('meta[name="chess-ws-url"]')?.content?.trim();const createRoom=window.__chessLobbyCreate===true;if(!window.createFirebaseRoomSocket){$("#status").textContent="Firebase не загрузился. Обнови страницу и проверь подключение.";return}socket=window.createFirebaseRoomSocket(code);const roomSocket=socket;roomSocket.onopen=()=>{if(socket!==roomSocket)return;roomSocket.send(JSON.stringify({type:"join",code,name:$("#playerName").value||"Игрок",team:$("#team").value,teamCount:Number($("#teamCount")?.value||4),ai:{white:$("#ai-white")?.value||"off",black:$("#ai-black")?.value||"off",green:$("#ai-green")?.value||"off",red:$("#ai-red")?.value||"off"},board:initial(),createRoom}))};window.__chessLobbyCreate=false;roomSocket.onmessage=e=>{if(socket!==roomSocket)return;let m;try{m=JSON.parse(e.data)}catch{return}if(typeof m.owner==="boolean")owner=m.owner;if(m.type==="ownership"){const names={white:"белых",black:"чёрных",green:"зелёных",red:"красных"};$("#status").textContent="Ты в команде "+(names[team]||team)+(owner?" · теперь владелец комнаты":"");updateRoomPermissions();window.dispatchEvent(new CustomEvent("chess-room-ownership",{detail:{owner,team}}))}if(m.type==="joined"){room=m.code;owner=m.owner;team=m.team;$("#status").textContent="Ты в команде "+({white:"белых",black:"чёрных",green:"зелёных",red:"красных"}[team]||team)+(owner?" · владелец комнаты":"");$("#roomLabel").textContent="Комната "+room;$("#roomInfo").innerHTML="Ссылка-приглашение: "+location.origin+location.pathname+"?room="+room;history.replaceState(null,"","?room="+room);apply(m.state);if(owner&&!board.some(p=>p?.type==="levi")){const rows=team==="white"?[5,4,3,2,1,0]:team==="black"?[2,3,4,5,6,7]:[3,4,2,5,1,6,0,7];let spawn=-1;for(const row of rows){spawn=board.findIndex((p,i)=>!p&&!dead.has(i)&&Math.floor(i/8)===row);if(spawn>=0)break}if(spawn>=0){board[spawn]={type:"levi",team};$("#status").textContent+=" · Леви появился на стороне владельца";sync();render()}}window.dispatchEvent(new CustomEvent("chess-room-joined",{detail:{code:m.code,owner:m.owner,team:m.team,state:m.state}}))}if(m.type==="state"||m.type==="room")apply(m.state);if(m.type==="chat")$("#messages").insertAdjacentHTML("beforeend","<div><b>"+safe(m.name)+":</b> "+safe(m.text)+"</div>");while($("#messages").children.length>80)$("#messages").firstElementChild.remove();$("#messages").scrollTop=$("#messages").scrollHeight;if(m.type==="error"){window.dispatchEvent(new CustomEvent("chess-room-error",{detail:{message:m.message||"Не удалось подключиться к комнате."}}));alert(m.message)}};roomSocket.onerror=()=>{if(socket===roomSocket)$("#status").textContent="Ошибка соединения. Проверь адрес сервера и попробуй снова"};roomSocket.onclose=()=>{if(socket===roomSocket)$("#status").textContent="Соединение закрыто"}};function updateRoomPermissions(){const locked=mode==="multi"&&!owner;for(const selector of ["#resetBtn","#snakeToggle","#restaurantToggle","#teamCount","#ai-white","#ai-black","#ai-green","#ai-red","#undoBtn","#redoBtn","#team","#piece","#clearDeadBtn"]){const control=$(selector);if(control)control.disabled=locked}document.querySelectorAll(".tools [data-tool]").forEach(control=>{control.disabled=locked&&control.dataset.tool!=="move"})}function apply(s){if(!s)return;updateRoomPermissions();if(Number.isFinite(s.boardResetAt)&&s.boardResetAt>boardResetAt){boardResetAt=s.boardResetAt;const resetBoard=$("#board");if(resetBoard){resetBoard.classList.remove("board-arrive","board-throw");void resetBoard.offsetWidth;resetBoard.classList.add("board-throw");setTimeout(()=>{resetBoard.classList.remove("board-throw");render();resetBoard.classList.add("board-arrive");setTimeout(()=>resetBoard.classList.remove("board-arrive"),520)},420)}}board=s.board||board;dead=new Set(s.dead||[]);active=s.active||active;gameOver=!!s.gameOver;roomServerAI=!!s.serverAI;roomAI={...roomAI,...(s.ai||{})};roomTeamCount=[2,3,4].includes(s.teamCount)?s.teamCount:roomTeamCount;roomPlayers=s.players||roomPlayers;snakeEnabled=!!s.snakeEnabled;snakeTeam=s.snakeTeam||snakeTeam;snakeBody=Array.isArray(s.snakeBody)?s.snakeBody:snakeBody;snakePieces=Array.isArray(s.snakePieces)?s.snakePieces:snakePieces;restaurantEnabled=false;restaurantTeam=s.restaurantTeam||restaurantTeam;restaurantPhase=s.restaurantPhase||"guards";restaurantNote=s.restaurantNote||"Охрана закрывает вход: впереди две ладьи-охранника.";restaurantRaiders={...(s.restaurantRaiders||{})};restaurantDefeatedGuards=[...(s.restaurantDefeatedGuards||[])];if(Array.isArray(s.capturedPieces))capturedPieces=s.capturedPieces.map(p=>({...p}));restaurantSelected=-1;const restaurantBtn=$("#restaurantToggle");if(restaurantBtn){restaurantBtn.textContent="Вкусно — и точка: "+(restaurantEnabled?"вкл.":"выкл.");restaurantBtn.classList.toggle("active",restaurantEnabled);restaurantBtn.disabled=mode==="multi"&&!owner}renderRestaurant();const snakeBtn=$("#snakeToggle");if(snakeBtn){snakeBtn.textContent="Змейка: "+(snakeEnabled?"вкл.":"выкл.");snakeBtn.classList.toggle("active",snakeEnabled)}epTarget=Number.isInteger(s.epTarget)?s.epTarget:-1;if(s.castleRights&&typeof s.castleRights==="object")castleRights={...castleRights,...s.castleRights};if([2,3,4].includes(s.teamCount))$("#teamCount").value=String(s.teamCount);for(const t of ["white","black","green","red"]){const control=$("#ai-"+t);if(control&&s.ai&&["off","human","strong","genius"].includes(s.ai[t]||"off"))control.value=s.ai[t]||"off";if(control)control.disabled=!owner}const aiNames={off:"игрок",human:"ИИ: глупый",strong:"ИИ: нормальный",genius:"ИИ: умный"};const teamNames={white:"белые",black:"чёрные",green:"зелёные",red:"красные"};$("#players").textContent="Команды: "+["white","black","green","red"].slice(0,s.teamCount||4).map(t=>teamNames[t]+" ("+aiNames[s.ai?.[t]||"off"]+")").join(" · ")+" | Игроки: "+(s.players||[]).map(p=>p.name+" ("+p.team+(p.owner?", владелец":"")+")").join(" · ");$("#teamCount").disabled=!owner;render();scheduleRoomAI()}function nextRoomActive(after){const order=["white","black","green","red"].slice(0,roomTeamCount);const activeTeams=new Set(roomPlayers.map(p=>p.team));for(const t of order)if(roomAI[t]&&roomAI[t]!=="off")activeTeams.add(t);for(let step=1;step<=order.length;step++){const t=order[(order.indexOf(after)+step+order.length)%order.length];if(activeTeams.has(t))return t}return after}
function scheduleRoomAI(){if(roomServerAI||mode!=="multi"||!owner||socket?.readyState!==1||roomBotThinking||!roomAI[active]||roomAI[active]==="off")return;const side=active,key=room+"|"+side+"|"+epTarget+"|"+JSON.stringify(castleRights)+"|"+board.map(p=>p?p.team+":"+p.type+":"+(p.ammo??0)+":"+(p.reload??0):"-").join(",")+"|"+[...dead].sort((a,b)=>a-b).join(",");if(key===roomBotKey)return;roomBotKey=key;roomBotThinking=true;setTimeout(()=>{if(mode!=="multi"||!owner||socket?.readyState!==1||active!==side||roomAI[side]==="off"){roomBotThinking=false;return}const root={board:board.map(p=>p?{...p}:null),epTarget,castleRights:{...castleRights}},moves=movesFor(root.board,side,root.epTarget,root.castleRights);if(!moves.length){roomBotThinking=false;$("#status").textContent="У ИИ команды "+side+" нет доступных ходов. Владелец может передать ход вручную.";return}const value={pawn:100,knight:320,bishop:335,rook:500,queen:900,king:20000,rider:350,archer:240};const ranked=moves.map(m=>{const target=root.board[m.to],capture=target&&target.team!==side?(value[target.type]||100):0;const fromX=m.from%8,toX=m.to%8,fromY=Math.floor(m.from/8),toY=Math.floor(m.to/8),progress=({white:fromY-toY,black:toY-fromY,green:toX-fromX,red:fromX-toX}[side]||0)*3;return {m,score:capture*2+progress+Math.random()*18}}).sort((a,b)=>b.score-a.score);const level=roomAI[side],pool=level==="human"?ranked:level==="strong"?ranked.slice(0,Math.min(4,ranked.length)):ranked.slice(0,Math.min(2,ranked.length));const choice=pool[Math.floor(Math.random()*pool.length)]||ranked[0];saveUndo();const moving=root.board[choice.m.from],captured=root.board[choice.m.to];if(captured&&captured.team!==side)capturedPieces.push({...captured});if(choice.m.kind==="shoot"){dead.add(choice.m.to);const sq=i=>String.fromCharCode(97+i%8)+(8-Math.floor(i/8));moveHistory.push({side,text:"Лучник "+sq(choice.m.from)+" ⇢ "+sq(choice.m.to)+" (выстрел)"});renderHistory()}else recordMove(choice.m.from,choice.m.to,moving,captured,side);lastMove={from:choice.m.from,to:choice.m.to};const next=applyBotMove(root,choice.m);board=next.board;epTarget=next.epTarget;castleRights=next.castleRights;if(choice.m.kind!=="shoot")active=nextRoomActive(side);roomBotThinking=false;$("#status").textContent="ИИ («"+({human:"глупый",strong:"нормальный",genius:"умный"}[level]||"игрок")+"») сделал ход за "+({white:"белых",black:"чёрных",green:"зелёных",red:"красных"}[side])+".";sync();render();},350)}
// Cloudflare rooms advertise serverAI so the browser does not race the server's bot turns.
// Room turns are now generated by the Durable Object alarm, including when the owner disconnects.
// A separate Worker origin receives the room code as its final path segment.
function sendRoomConfig(){if(mode!=="multi"||!owner||socket?.readyState!==1)return;socket.send(JSON.stringify({type:"config",teamCount:Number($("#teamCount").value||4),ai:{white:$("#ai-white").value,black:$("#ai-black").value,green:$("#ai-green").value,red:$("#ai-red").value}}))}$("#teamCount").addEventListener("change",sendRoomConfig);for(const t of ["white","black","green","red"])$("#ai-"+t).addEventListener("change",sendRoomConfig);function safe(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}$("#sendChat").onclick=()=>{if(socket?.readyState===1&&$("#chatInput").value.trim()){socket.send(JSON.stringify({type:"chat",text:$("#chatInput").value}));$("#chatInput").value=""}};
$("#chatInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("#sendChat").click()});$("#roomCode").addEventListener("keydown",e=>{if(e.key==="Enter")$("#joinBtn").click()});document.addEventListener("keydown",e=>{if(e.key==="Escape"){selected=-1;render()}if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)&&document.activeElement?.classList.contains("sq")){e.preventDefault();const i=Number([...document.querySelectorAll(".sq")].indexOf(document.activeElement));const delta={ArrowUp:-8,ArrowDown:8,ArrowLeft:flipped?1:-1,ArrowRight:flipped?-1:1}[e.key];const next=i+delta;if(next>=0&&next<64&&Math.floor(next/8)===Math.floor(i/8)+(e.key==="ArrowUp"?-1:e.key==="ArrowDown"?1:0))document.querySelectorAll(".sq")[next]?.focus()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();undo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){e.preventDefault();redo()}});

$("#undoBtn").onclick=undo;$("#redoBtn").onclick=redo;$("#flipBtn").onclick=()=>{flipped=!flipped;try{localStorage.setItem("chessSandboxFlipped",flipped?"1":"0")}catch{}render()};$("#soundBtn").onclick=()=>{soundEnabled=!soundEnabled;$("#soundBtn").textContent="Звук: "+(soundEnabled?"вкл.":"выкл.");try{localStorage.setItem("chessSandboxSound",soundEnabled?"1":"0")}catch{}};$("#clearDeadBtn").onclick=()=>{saveUndo();dead.clear();sync();render()};
$("#copyInviteBtn").onclick=async()=>{if(!room)return;const url=location.origin+location.pathname+"?room="+encodeURIComponent(room);try{await navigator.clipboard.writeText(url);$("#copyInviteBtn").textContent="Ссылка скопирована"}catch{$("#roomInfo").textContent="Ссылка: "+url}};
$("#exportBtn").onclick=()=>{const data={version:2,board,dead:[...dead],active,lastMove,epTarget,castleRights,moveHistory,capturedPieces,exportedAt:new Date().toISOString()};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="chess-sandbox-board.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("#importBtn").onclick=()=>{try{const data=JSON.parse(prompt("Вставь JSON доски, экспортированный из Chess Sandbox:",""));if(!data||!Array.isArray(data.board)||data.board.length!==64||!validBoardData(data.board))throw Error("Формат доски не распознан");saveUndo();board=data.board.map(p=>p?{...p}:null);dead=new Set(Array.isArray(data.dead)?data.dead.filter(i=>Number.isInteger(i)&&i>=0&&i<64):[]);active=["white","black","green","red"].includes(data.active)?data.active:"white";lastMove=data.lastMove||null;epTarget=Number.isInteger(data.epTarget)?data.epTarget:-1;castleRights=data.castleRights||castleRights;moveHistory=Array.isArray(data.moveHistory)?data.moveHistory:[];capturedPieces=Array.isArray(data.capturedPieces)?data.capturedPieces:[];renderHistory();sync();render();$("#status").textContent="Доска импортирована"}catch(e){if(e.name!=="SyntaxError")alert(e.message||"Не удалось импортировать доску")}};board=initial();try{const saved=JSON.parse(localStorage.getItem("chessSandboxSave")||"null");if(saved&&validBoardData(saved.board)){board=saved.board;dead=new Set((saved.dead||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<64));active=["white","black","green","red"].includes(saved.active)?saved.active:"white";lastMove=saved.lastMove||null;epTarget=Number.isInteger(saved.epTarget)?saved.epTarget:-1;castleRights=saved.castleRights||castleRights;gameOver=!!saved.gameOver;moveHistory=Array.isArray(saved.moveHistory)?saved.moveHistory:[];capturedPieces=Array.isArray(saved.capturedPieces)?saved.capturedPieces:[];capturedMarks=new Set(saved.capturedMarks||[]);restaurantEnabled=false;restaurantTeam=saved.restaurantTeam||"white";restaurantPhase=saved.restaurantPhase||"guards";restaurantNote=saved.restaurantNote||restaurantNote;restaurantRaiders=Object.fromEntries(Object.entries(saved.restaurantRaiders||{}).map(([k,p])=>[k,p?{...p}:p]));restaurantDefeatedGuards=Array.isArray(saved.restaurantDefeatedGuards)?saved.restaurantDefeatedGuards:[];restaurantBotLossPending=!!saved.restaurantBotLossPending;restaurantBotRiskRolled=!!saved.restaurantBotRiskRolled;if(["solo","chess","overchess"].includes(saved.mode))mode=saved.mode}}catch{}try{flipped=localStorage.getItem("chessSandboxFlipped")==="1";soundEnabled=localStorage.getItem("chessSandboxSound")!=="0";$("#soundBtn").textContent="Звук: "+(soundEnabled?"вкл.":"выкл.")}catch{}renderRestaurant();$("#snakeToggle").textContent="Змейка: "+(snakeEnabled?"вкл.":"выкл.");$("#snakeToggle").classList.toggle("active",snakeEnabled);render();renderHistory();renderCaptured();let invite=new URLSearchParams(location.search).get("room");if(invite){$("#roomCode").value=invite;document.querySelector('[data-mode="multi"]').click()}

// Install prompt and live network indicator.
let pendingInstallPrompt=null;
const installBtn=$("#installBtn"),networkStatus=$("#networkStatus");
function updateNetworkStatus(){if(!networkStatus)return;const online=navigator.onLine;networkStatus.textContent=online?"● Онлайн":"● Офлайн";networkStatus.classList.toggle("offline",!online);networkStatus.title=online?"Соединение с сетью доступно":"Нет сети: доступна только закэшированная локальная игра";}
window.addEventListener("online",updateNetworkStatus);window.addEventListener("offline",updateNetworkStatus);updateNetworkStatus();
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();pendingInstallPrompt=event;if(installBtn)installBtn.classList.remove("hidden")});
if(installBtn){installBtn.addEventListener("click",async()=>{if(!pendingInstallPrompt)return;pendingInstallPrompt.prompt();await pendingInstallPrompt.userChoice;pendingInstallPrompt=null;installBtn.classList.add("hidden")})}
window.addEventListener("appinstalled",()=>{if(installBtn)installBtn.classList.add("hidden");if(networkStatus)networkStatus.title="Chess Sandbox установлена"});
