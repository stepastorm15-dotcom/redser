/* Separate create-lobby flow for Chess Sandbox. */
(()=>{
 const $=s=>document.querySelector(s);
 const teams=[["white","Белая"],["black","Чёрная"],["green","Зелёная"],["red","Красная"]];
 const levels=[["human","Глупый бот"],["strong","Обычный бот"],["genius","Умный бот"]];
 const nav=$('[data-mode="multi"]'),solo=$('[data-mode="solo"]'),oldJoin=$("#joinBtn");
 if(!nav||!oldJoin)return;
 nav.textContent="Создать лобби";
 const screen=document.createElement("section");
 screen.id="lobbyFlow";
 screen.className="lobby-flow hidden";
 screen.innerHTML=`
  <div class="lobby-card">
   <div class="lobby-top"><div><div class="lobby-kicker">CHESS SANDBOX · ОНЛАЙН</div><h2 id="lobbyTitle">Создать лобби</h2></div><button id="lobbyClose" type="button" aria-label="Закрыть">✕</button></div>
   <div id="lobbySetup">
    <p class="lobby-description">Выбери количество команд. Для каждой команды укажи, кто будет играть: живой игрок или бот.</p>
    <label class="lobby-count">Количество команд
     <select id="lobbyTeamCount"><option value="2">2 команды</option><option value="3">3 команды</option><option value="4" selected>4 команды</option></select>
    </label>
    <div id="lobbySlots" class="lobby-slots"></div>
    <button id="lobbyCreate" class="primary lobby-main-btn" type="button">Создать лобби</button>
    <p class="lobby-note">Ты автоматически займёшь первое место. Друзья смогут подключиться позже по коду комнаты.</p>
   </div>
   <div id="lobbyWaiting" class="hidden">
    <p class="lobby-description">Лобби создано. Отправь код друзьям и дождись, пока все места для игроков будут заняты.</p>
    <div class="lobby-code-box"><span>КОД ЛОББИ</span><strong id="lobbyCode">••••••</strong><button id="lobbyCopy" type="button">Копировать код</button></div>
    <div class="lobby-wait-state"><span class="lobby-pulse"></span><b id="lobbyWaitTitle">Ожидаем игроков…</b><small id="lobbyWaitCount">Подключено 1 игрок</small></div>
    <div id="lobbyRoster" class="lobby-roster"></div>
    <p class="lobby-note">Матч начнётся автоматически, когда все выбранные места игроков будут заняты. Боты уже считаются готовыми.</p>
   </div>
  </div>`;
 document.body.append(screen);
 let requiredHumans=1,botCount=0,roomCode="",observer=null,started=false;
 function renderSlots(){
  const count=Number($("#lobbyTeamCount").value),host=document.createElement("div");
  $("#lobbySlots").replaceChildren();
  teams.slice(0,count).forEach(([key,label],i)=>{
   const card=document.createElement("div");card.className="lobby-slot";
   const top=document.createElement("div");top.className="lobby-slot-head";
   const name=document.createElement("b");name.textContent=label+" команда";
   const who=document.createElement("span");who.textContent=i===0?"ТЫ · ВЛАДЕЛЕЦ":"МЕСТО "+(i+1);
   top.append(name,who);card.append(top);
   if(i===0){const fixed=document.createElement("div");fixed.className="lobby-fixed";fixed.textContent="👑 Ты будешь играть за эту команду";card.append(fixed)}
   else{
    const select=document.createElement("select");select.className="lobby-kind";select.dataset.team=key;
    select.innerHTML='<option value="player">👤 Игрок</option><option value="human">🤖 Глупый бот</option><option value="strong">🤖 Обычный бот</option><option value="genius">🤖 Умный бот</option>';
    card.append(select);
   }
   $("#lobbySlots").append(card);
  });
 }
 function openSetup(){
  started=false;$("#lobbySetup").classList.remove("hidden");$("#lobbyWaiting").classList.add("hidden");
  $("#lobbyTitle").textContent="Создать лобби";screen.classList.remove("hidden");
  $("#lobby").classList.add("hidden");renderSlots();
 }
 function closeFlow(){screen.classList.add("hidden");if(solo)solo.click()}
 function currentSelection(){
  const count=Number($("#lobbyTeamCount").value),ai={white:"off",black:"off",green:"off",red:"off"};
  let humans=1,bots=0;
  $("#lobbySlots").querySelectorAll(".lobby-kind").forEach(s=>{if(s.value==="player")humans++;else{ai[s.dataset.team]=s.value;bots++}});
  return {count,ai,humans,bots};
 }
 function countConnected(){
  const text=$("#players")?.textContent||"",part=text.split("Игроки:")[1]||"";
  if(!part.trim())return 0;
  return part.split(" · ").filter(x=>x.includes("(")).length;
 }
 function updateWaiting(){
  if(screen.classList.contains("hidden")||$("#lobbyWaiting").classList.contains("hidden")||started)return;
  const connected=countConnected(),total=requiredHumans+botCount;
  $("#lobbyWaitCount").textContent="Подключено игроков: "+connected+" из "+requiredHumans+" · ботов: "+botCount;
  const raw=$("#players")?.textContent||"";
  const playersPart=raw.split("Игроки:")[1]||"";
  $("#lobbyRoster").textContent=playersPart.trim()||"Ты · владелец комнаты";
  if(connected>=requiredHumans){
   started=true;$("#lobbyTitle").textContent="Все готовы!";
   $("#lobbyWaitTitle").textContent="Матч начинается";
   $("#status").textContent="Все места заняты. Матч начинается!";
   setTimeout(()=>screen.classList.add("hidden"),900);
  }
 }
 const previousNavClick=nav.onclick;nav.onclick=()=>{if(previousNavClick)previousNavClick.call(nav);openSetup()};
 $("#lobbyClose").onclick=closeFlow;
 $("#lobbyTeamCount").addEventListener("change",renderSlots);
 $("#lobbyCreate").onclick=()=>{
  const cfg=currentSelection();requiredHumans=cfg.humans;botCount=cfg.bots;
  $("#teamCount").value=String(cfg.count);
  for(const [team] of teams)$("#ai-"+team).value=cfg.ai[team];
  $("#roomCode").value="";
  $("#playerName").value=$("#playerName").value||"Игрок";
  $("#team").value="white";
  $("#lobbySetup").classList.add("hidden");$("#lobbyWaiting").classList.remove("hidden");
  $("#lobbyTitle").textContent="Ожидание игроков";
  $("#lobbyCode").textContent="Создаём…";
  $("#lobbyWaitTitle").textContent="Создаём комнату…";
  $("#lobbyRoster").textContent="Ты · владелец комнаты";
  oldJoin.click();
  roomCode=$("#roomCode").value;
  $("#lobbyCode").textContent=roomCode||"—";
  observer?.disconnect();
  observer=new MutationObserver(updateWaiting);
  observer.observe($("#players"),{childList:true,subtree:true,characterData:true});
  setTimeout(updateWaiting,300);
 };
 $("#lobbyCopy").onclick=async()=>{
  if(!roomCode)return;
  try{await navigator.clipboard.writeText(roomCode);$("#lobbyCopy").textContent="Скопировано!"}
  catch{$("#lobbyCopy").textContent="Код: "+roomCode}
 };
 const originalSolo=solo?.onclick;
 // The legacy join UI is intentionally kept out of this first create-lobby flow.
 const legacyLobby=$("#lobby");if(legacyLobby)legacyLobby.classList.add("hidden");
})();
