/* Firebase Realtime Database transport for Chess Sandbox. */
(function(){
 const firebaseConfig={"apiKey":"AIzaSyCKf-2KZ-AO0sHU-Ozn9mISMD_ULGOXo7M","authDomain":"chess-sandbox-2bde7.firebaseapp.com","databaseURL":"https://chess-sandbox-2bde7-default-rtdb.europe-west1.firebasedatabase.app","projectId":"chess-sandbox-2bde7","storageBucket":"chess-sandbox-2bde7.firebasestorage.app","messagingSenderId":"1072218947200","appId":"1:1072218947200:web:2ccf3e48985e74691af065"};
 if(!window.firebase){console.error("Firebase SDK failed to load.");return}
 if(!firebase.apps.length)firebase.initializeApp(firebaseConfig);
 const auth=firebase.auth(),db=firebase.database();
 window.createFirebaseRoomSocket=function(code){
  const h={};let readyState=0,closed=false,refs=[],uid=null,metaRef,stateRef,playersRef,chatRef,playerRef,lastState=null,roomOwner=false,disconnectPlan=Promise.resolve(),disconnectPlanVersion=0;
  const api={get readyState(){return readyState},set onopen(f){h.open=f},get onopen(){return h.open},set onmessage(f){h.message=f},get onmessage(){return h.message},set onerror(f){h.error=f},get onerror(){return h.error},set onclose(f){h.close=f},get onclose(){return h.close},
   send(raw){let m;try{m=JSON.parse(raw)}catch{return} handle(m).catch(fail)},
   close(){if(closed)return;closed=true;readyState=3;refs.forEach(([r,e,fn])=>r.off(e,fn));refs=[];const leave=async()=>{if(playerRef&&uid){if(roomOwner&&metaRef&&playersRef){try{disconnectPlanVersion++;await disconnectPlan;await metaRef.onDisconnect().cancel();const players=(await playersRef.once("value")).val()||{};const next=Object.values(players).filter(p=>p&&p.uid&&p.uid!==uid).sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0)||String(a.uid).localeCompare(String(b.uid)))[0];if(next?.uid){await metaRef.transaction(v=>v&&v.owner===uid?{...v,owner:next.uid}:v)}else{await metaRef.transaction(v=>v&&v.owner===uid?null:v)}}catch(e){console.warn("Не удалось передать владение комнатой",e)}}try{await playerRef.remove()}catch(e){console.warn(e)}}};leave();if(h.close)h.close()}};
  function emit(m){if(!closed&&h.message)h.message({data:JSON.stringify(m)})}
  function fail(e){console.error(e);emit({type:"error",message:e?.message||"Ошибка Firebase"});if(h.error)h.error(e)}
  function listen(r,e,fn){r.on(e,fn,fail);refs.push([r,e,fn])}
  function scheduleOwnerDisconnect(){if(!roomOwner||!metaRef||!playersRef)return;const version=++disconnectPlanVersion;disconnectPlan=disconnectPlan.then(async()=>{if(closed||!roomOwner||version!==disconnectPlanVersion)return;const meta=(await metaRef.once("value")).val();if(!meta||meta.owner!==uid){roomOwner=false;disconnectPlanVersion++;return}const players=(await playersRef.once("value")).val()||{};const next=Object.values(players).filter(p=>p&&p.uid&&p.uid!==uid).sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0)||String(a.uid).localeCompare(String(b.uid)))[0];const disconnect=metaRef.onDisconnect();await disconnect.cancel();if(closed||!roomOwner||version!==disconnectPlanVersion)return;if(next?.uid)await disconnect.update({owner:next.uid});else await disconnect.remove()}).catch(fail)}
  async function join(m){
   uid=auth.currentUser?.uid;if(!uid)throw new Error("Не удалось выполнить анонимный вход Firebase.");
   const root=db.ref("chessSandboxRooms/"+code);metaRef=root.child("meta");stateRef=root.child("state");playersRef=root.child("players");chatRef=root.child("chat");
   let meta=(await metaRef.once("value")).val(),isOwner=false;
   const name=String(m.name||"Игрок").trim().slice(0,24)||"Игрок";
   if(!meta){if(m.createRoom!==true)throw new Error("Лобби с таким кодом не найдено. Проверь код у владельца.");const proposal={owner:uid,createdAt:firebase.database.ServerValue.TIMESTAMP,teamCount:[2,3,4].includes(m.teamCount)?m.teamCount:4,ai:m.ai||{white:"off",black:"off",green:"off",red:"off"}};
    const tx=await metaRef.transaction(v=>v||proposal);meta=tx.snapshot.val();isOwner=meta.owner===uid;
   }else isOwner=meta.owner===uid;
   const existing=(await playersRef.once("value")).val()||{},teams=["white","black","green","red"],limit=[2,3,4].includes(meta.teamCount)?meta.teamCount:4,counts=[0,0,0,0];
   Object.values(existing).forEach(p=>{const i=teams.indexOf(p.team);if(i>=0)counts[i]++});
   let ix=teams.indexOf(m.team);const ai=meta.ai||m.ai||{};const available=i=>i<limit&&(ai[teams[i]]||"off")==="off"&&counts[i]===0;if(existing[uid]&&teams.indexOf(existing[uid].team)>=0){ix=teams.indexOf(existing[uid].team)}else if(ix<0||ix>=limit||!available(ix)||(!isOwner&&counts[ix]>0)){ix=-1;for(let i=0;i<limit;i++)if(available(i)){ix=i;break}}if(ix<0)throw new Error("Все места игроков в этом лобби уже заняты. Попроси владельца изменить настройки.");
   const chosen=teams[ix];roomOwner=isOwner;playerRef=playersRef.child(uid);
   // Register cleanup before publishing presence, closing the disconnect race window.
   await playerRef.onDisconnect().remove();
   await playerRef.set({uid,name,team:chosen,owner:isOwner,joinedAt:firebase.database.ServerValue.TIMESTAMP});
   listen(metaRef,"value",s=>{const current=s.val();const nextOwner=!!current&&current.owner===uid;if(nextOwner!==roomOwner){roomOwner=nextOwner;if(nextOwner)scheduleOwnerDisconnect();else{disconnectPlanVersion++;disconnectPlan=disconnectPlan.then(()=>metaRef.onDisconnect().cancel()).catch(fail)}playerRef.update({owner:nextOwner}).catch(fail);emit({type:"ownership",owner:nextOwner})}});
   if(isOwner&&!(await stateRef.once("value")).exists())await stateRef.set({board:m.board||[],dead:[],active:"white",gameOver:false,teamCount:limit,ai:meta.ai||m.ai||{},epTarget:-1,castleRights:{whiteK:true,whiteQ:true,blackK:true,blackQ:true},snakeEnabled:false,snakeTeam:"white",snakeBody:[],snakePieces:[],restaurantEnabled:false,restaurantTeam:"white",restaurantPhase:"guards",restaurantNote:"Охрана закрывает вход: впереди две ладьи-охранника.",boardResetAt:0});
   listen(stateRef,"value",s=>{lastState=s.val();if(lastState){lastState.players=Object.values(window.__chessRoomPlayers||{});emit({type:"state",state:lastState})}});
   listen(playersRef,"value",s=>{window.__chessRoomPlayers=s.val()||{};if(roomOwner&&metaRef)scheduleOwnerDisconnect();if(lastState){lastState.players=Object.values(window.__chessRoomPlayers);emit({type:"state",state:lastState})}});
   listen(chatRef,"child_added",s=>{const x=s.val();if(x)emit({type:"chat",name:x.name||"Игрок",text:x.text||""})});
   const state=(await stateRef.once("value")).val()||{board:m.board||[],dead:[],active:"white"};
   state.players=Object.values((await playersRef.once("value")).val()||{});state.teamCount=meta.teamCount;state.ai=meta.ai||state.ai||{};
   emit({type:"joined",code,owner:isOwner,team:chosen,state});
  }
  async function handle(m){
   if(m.type==="join"){await join(m);return}if(readyState!==1||!uid)return;
   if(m.type==="move"||m.type==="edit"){const meta=(await metaRef.once("value")).val()||{},isOwner=meta.owner===uid;roomOwner=isOwner;if(m.type==="edit"&&!isOwner)throw Error("Изменять настройки и режимы комнаты может только владелец.");if(m.type==="move"&&isOwner)throw Error("Владелец комнаты должен отправлять изменения как edit.");const update={board:m.board,dead:m.dead,active:m.active,gameOver:!!m.gameOver,epTarget:m.epTarget??-1,castleRights:m.castleRights||{},capturedPieces:m.capturedPieces||[]};if(isOwner){Object.assign(update,{snakeEnabled:!!m.snakeEnabled,snakeTeam:m.snakeTeam||"white",snakeBody:m.snakeBody||[],snakePieces:m.snakePieces||[],restaurantEnabled:!!m.restaurantEnabled,restaurantTeam:m.restaurantTeam||"white",restaurantPhase:m.restaurantPhase||"guards",restaurantNote:m.restaurantNote||"",restaurantRaiders:m.restaurantRaiders||{},restaurantDefeatedGuards:m.restaurantDefeatedGuards||[]});if(Number.isFinite(m.boardResetAt))update.boardResetAt=m.boardResetAt}await stateRef.update(update)}
   else if(m.type==="config"){const meta=(await metaRef.once("value")).val()||{};if(meta.owner!==uid)throw Error("Настройки комнаты может менять только её владелец.");await metaRef.update({teamCount:m.teamCount,ai:m.ai});await stateRef.update({teamCount:m.teamCount,ai:m.ai})}
   else if(m.type==="chat"){const p=(await playerRef.once("value")).val()||{},text=String(m.text||"").trim().slice(0,500);if(text)await chatRef.push({uid,name:p.name||"Игрок",text,at:firebase.database.ServerValue.TIMESTAMP})}
  }
  auth.onAuthStateChanged(user=>{if(closed||!user||readyState!==0)return;uid=user.uid;readyState=1;if(h.open)h.open()});
  if(!auth.currentUser)auth.signInAnonymously().catch(fail);
  return api;
 };
})();