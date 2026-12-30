import { DurableObject } from "cloudflare:workers";

const TEAMS = ["white", "black", "green", "red"];
const TYPES = new Set(["king", "queen", "rook", "bishop", "knight", "pawn", "rider", "archer", "flagbearer"]);
const EMPTY_AI = () => ({ white:"off", black:"off", green:"off", red:"off" });
const validAI = v => !!v && TEAMS.every(t => ["off","human","strong","genius"].includes(v[t] || "off"));
const validBoard = b => Array.isArray(b) && b.length === 64 && b.every(p => {
  if (p === null) return true;
  if (!p || typeof p !== "object" || Array.isArray(p) || !TYPES.has(p.type) || !TEAMS.includes(p.team)) return false;
  if (p.type === "archer") return Number.isInteger(p.ammo ?? 3) && (p.ammo ?? 3) >= 0 && (p.ammo ?? 3) <= 3 && Number.isInteger(p.reload ?? 0) && (p.reload ?? 0) >= 0 && (p.reload ?? 0) <= 3;
  return !("ammo" in p) && !("reload" in p);
});
const validDead = d => Array.isArray(d) && d.length <= 64 && d.every(i => Number.isInteger(i) && i >= 0 && i < 64) && new Set(d).size === d.length;
const copyBoard = b => b.map(p => p ? {...p} : null);
function rightsFor(b) {
  const r={whiteK:false,whiteQ:false,blackK:false,blackQ:false};
  for (const [t,y] of [["white",7],["black",0]]) {
    const k=b[y*8+4],l=b[y*8],q=b[y*8+7];
    r[t+"K"]=k?.type==="king"&&k.team===t&&q?.type==="rook"&&q.team===t;
    r[t+"Q"]=k?.type==="king"&&k.team===t&&l?.type==="rook"&&l.team===t;
  }
  return r;
}
function nextTeam(r,after) {
  const order=TEAMS.slice(0,r.teamCount), occupied=new Set(r.players.map(p=>p.team));
  for(const t of order) if(r.ai[t] && r.ai[t]!=="off") occupied.add(t);
  for(let n=1;n<=order.length;n++){const t=order[(order.indexOf(after)+n+order.length)%order.length];if(occupied.has(t))return t}
  return after;
}
function kingSafe(b,team,dead) {
  const k=b.findIndex(p=>p?.team===team&&p.type==="king"); if(k<0)return true;
  const kx=k%8,ky=Math.floor(k/8);
  for(let i=0;i<64;i++){
    const p=b[i];if(!p||p.team===team)continue;
    const x=i%8,y=Math.floor(i/8),dx=kx-x,dy=ky-y,ax=Math.abs(dx),ay=Math.abs(dy);
    if((p.type==="pawn"||p.type==="rider")&&ax===1&&dy===(p.team==="white"?-1:1))return false;
    if(p.type==="knight"&&ax*ay===2)return false;
    if(p.type==="king"&&Math.max(ax,ay)===1)return false;
    if(p.type==="archer"&&dx===0&&Math.sign(dy)===(p.team==="white"?-1:1)&&(p.ammo??3)>0&&(p.reload??0)===0){
      let clear=true;for(let yy=y+(p.team==="white"?-1:1);yy!==ky;yy+=p.team==="white"?-1:1){const j=yy*8+x;if(b[j]||dead.includes(j)){clear=false;break}}if(clear)return false;
    }
    const line=p.type==="rook"?(dx===0||dy===0):p.type==="bishop"?ax===ay:p.type==="queen"?(dx===0||dy===0||ax===ay):false;
    if(line&&(dx||dy)){const sx=Math.sign(dx),sy=Math.sign(dy);let xx=x+sx,yy=y+sy,clear=true;while(xx!==kx||yy!==ky){const j=yy*8+xx;if(b[j]||dead.includes(j)){clear=false;break}xx+=sx;yy+=sy}if(clear)return false}
  }
  return true;
}
function validateMove(oldB,newB,dead,team,ep,rights) {
  const changed=[];for(let i=0;i<64;i++)if(JSON.stringify(oldB[i])!==JSON.stringify(newB[i]))changed.push(i);
  if(changed.length<2||changed.length>4)return null;
  let shot=-1;
  for(const i of changed){const a=oldB[i],z=newB[i];if(a?.team===team&&a.type==="archer"&&(a.ammo??3)>0&&(a.reload??0)===0&&z?.team===team&&z.type==="archer"&&(z.ammo??3)===(a.ammo??3)-1)shot=i}
  if(shot>=0){if(changed.length!==2)return null;const step=team==="white"?-8:8;let target=shot+step;while(target>=0&&target<64&&!oldB[target])target+=step;if(target<0||target>=64||!changed.includes(target)||newB[target]!==null||!kingSafe(newB,team,dead))return null;return {shot:true}}
  const from=changed.find(i=>oldB[i]?.team===team&&newB[i]===null);if(from===undefined)return null;
  const p=oldB[from],candidates=changed.filter(i=>i!==from&&newB[i]?.team===team&&oldB[i]?.team!==team);
  const to=candidates.find(i=>newB[i]?.type===p.type)??candidates[0];if(to===undefined||dead.includes(from)||dead.includes(to)||oldB[to]?.team===team)return null;
  const fx=from%8,fy=Math.floor(from/8),tx=to%8,ty=Math.floor(to/8),dx=tx-fx,dy=ty-fy,ax=Math.abs(dx),ay=Math.abs(dy),forward=team==="white"?-1:1,home=team==="white"?6:1,target=oldB[to];
  const clear=()=>{let x=fx+Math.sign(dx),y=fy+Math.sign(dy);while(x!==tx||y!==ty){const j=y*8+x;if(oldB[j]||dead.includes(j))return false;x+=Math.sign(dx);y+=Math.sign(dy)}return true};
  let legal=false;
  const castle=p.type==="king"&&ay===0&&ax===2&&from===(team==="white"?60:4)&&!!rights?.[team+(dx>0?"K":"Q")]&&changed.length===4;
  if(p.type==="knight")legal=ax*ay===2;
  else if(p.type==="king")legal=Math.max(ax,ay)===1||castle;
  else if(p.type==="rook")legal=(dx===0||dy===0)&&clear();
  else if(p.type==="bishop")legal=ax===ay&&clear();
  else if(p.type==="queen")legal=(dx===0||dy===0||ax===ay)&&clear();
  else if(["pawn","rider","archer"].includes(p.type)){
    legal=(p.type==="rider"&&ax*ay===2)||(dx===0&&!target&&dy===forward)||(dx===0&&!target&&dy===2*forward&&fy===home&&!oldB[from+forward*8]&&!dead.includes(from+forward*8))||(ax===1&&dy===forward&&target&&target.team!==team);
    if(!legal&&ax===1&&dy===forward&&!target&&changed.length===3){const v=changed.find(i=>i!==from&&i!==to);legal=!!ep&&ep.target===to&&ep.victim===v&&ep.team!==team&&oldB[v]?.type==="pawn"&&oldB[v]?.team===ep.team&&newB[v]===null}
  }
  if(!legal)return null;
  const extras=changed.filter(i=>i!==from&&i!==to),arrived=newB[to];
  if(castle){
    const rookFrom=(team==="white"?56:0)+(dx>0?7:0),rookTo=dx>0?to-1:to+1,step=dx>0?1:-1;
    if(target||!extras.includes(rookFrom)||!extras.includes(rookTo)||oldB[rookFrom]?.type!=="rook"||oldB[rookFrom]?.team!==team||newB[rookFrom]!==null||oldB[rookTo]!==null||newB[rookTo]?.type!=="rook"||newB[rookTo]?.team!==team)return null;
    for(let i=from+step;i!==rookFrom;i+=step)if(oldB[i]||dead.includes(i))return null;
    const transit=copyBoard(oldB),middle=from+step;transit[from]=null;transit[middle]={...p};
    if(!kingSafe(oldB,team,dead)||!kingSafe(transit,team,dead)||!kingSafe(newB,team,dead))return null;
    return {from,to,p,castle:true,rookFrom};
  }
  if(extras.length===1){const v=extras[0];if(!["pawn","rider","archer"].includes(p.type)||oldB[v]?.team===team||newB[v]!==null)return null}
  else if(extras.length!==0)return null;
  if(p.type==="archer"){
    const oldAmmo=p.ammo??3,oldReload=p.reload??0,expectedAmmo=oldReload===1?3:oldAmmo,expectedReload=Math.max(0,oldReload-1);
    if((arrived.ammo??3)!==expectedAmmo||(arrived.reload??0)!==expectedReload)return null;
  }
  const promotion=["pawn","rider","archer"].includes(p.type)&&(ty===0||ty===7);
  if(promotion){if(!["queen","rook","bishop","knight"].includes(arrived?.type)||arrived.team!==team)return null}
  else if(arrived?.type!==p.type||arrived?.team!==team)return null;
  if(!kingSafe(newB,team,dead))return null;
  return {from,to,p};
}
const VALUE={pawn:100,knight:320,bishop:335,rook:500,queen:900,king:20000,rider:350,archer:240,flagbearer:0};
function clearLine(board,from,to,dead){const fx=from%8,fy=Math.floor(from/8),tx=to%8,ty=Math.floor(to/8),sx=Math.sign(tx-fx),sy=Math.sign(ty-fy);let x=fx+sx,y=fy+sy;while(x!==tx||y!==ty){const i=y*8+x;if(board[i]||dead.includes(i))return false;x+=sx;y+=sy}return true}
function aiLegal(board,from,to,team,dead,ep){
  const p=board[from],target=board[to];if(!p||p.team!==team||dead.includes(from)||dead.includes(to)||target?.team===team||target?.type==="king"||from===to)return false;
  const fx=from%8,fy=Math.floor(from/8),tx=to%8,ty=Math.floor(to/8),dx=tx-fx,dy=ty-fy,ax=Math.abs(dx),ay=Math.abs(dy),forward=team==="white"?-1:1,home=team==="white"?6:1;
  let ok=false;
  if(p.type==="knight")ok=ax*ay===2;
  else if(p.type==="king")ok=Math.max(ax,ay)===1;
  else if(p.type==="rook")ok=(dx===0||dy===0)&&clearLine(board,from,to,dead);
  else if(p.type==="bishop")ok=ax===ay&&clearLine(board,from,to,dead);
  else if(p.type==="queen")ok=(dx===0||dy===0||ax===ay)&&clearLine(board,from,to,dead);
  else if(["pawn","rider","archer"].includes(p.type)){
    ok=(p.type==="rider"&&ax*ay===2)||(dx===0&&!target&&dy===forward)||(dx===0&&!target&&dy===2*forward&&fy===home&&!board[from+forward*8]&&!dead.includes(from+forward*8))||(ax===1&&dy===forward&&target&&target.team!==team);
    if(!ok&&ax===1&&dy===forward&&!target&&ep?.target===to&&ep.team!==team&&ep.victim===to+(team==="white"?8:-8)&&board[ep.victim]?.type==="pawn"&&board[ep.victim]?.team===ep.team)ok=true;
  }
  if(!ok)return false;
  const next=copyBoard(board);
  if(["pawn","rider","archer"].includes(p.type)&&to===ep?.target&&fx!==tx&&!target)next[ep.victim]=null;
  next[to]={...p};next[from]=null;
  if(["pawn","rider","archer"].includes(p.type)&&(ty===0||ty===7))next[to].type="queen";
  return kingSafe(next,team,dead);
}
function aiMoves(room,team){
  const b=room.board||Array(64).fill(null),dead=room.dead||[],out=[];
  for(let from=0;from<64;from++)if(b[from]?.team===team&&!dead.includes(from)){
    const p=b[from];
    for(let to=0;to<64;to++)if(aiLegal(b,from,to,team,dead,room.enPassant))out.push({kind:"move",from,to});
    if(p.type==="archer"&&(p.ammo??3)>0&&(p.reload??0)===0){
      const step=team==="white"?-8:8;let to=from+step;while(to>=0&&to<64&&!b[to])to+=step;
      if(to>=0&&to<64&&b[to]?.type!=="king"){
        const after=copyBoard(b);after[to]=null;
        if(kingSafe(after,team,dead))out.push({kind:"shoot",from,to});
      }
    }
  }
  return out;
}
function makeAIMove(room,move){
  const b=copyBoard(room.board||Array(64).fill(null)),p={...b[move.from]},team=p.team;if(!room.castleRights)room.castleRights=rightsFor(b);
  if(move.kind==="shoot"){
    b[move.to]=null;p.ammo=Math.max(0,(p.ammo??3)-1);if(p.ammo===0)p.reload=3;b[move.from]=p;
    room.board=b;room.dead=[...new Set([...(room.dead||[]),move.to])];return;
  }
  const captured=b[move.to];
  if(["pawn","rider","archer"].includes(p.type)&&move.to===room.enPassant?.target&&move.from%8!==move.to%8&&!captured)b[room.enPassant.victim]=null;
  if(p.type==="king"){room.castleRights[team+"K"]=false;room.castleRights[team+"Q"]=false}
  if(p.type==="rook"){const row=team==="white"?7:0;if(move.from===row*8)room.castleRights[team+"Q"]=false;if(move.from===row*8+7)room.castleRights[team+"K"]=false}
  if(captured?.type==="rook"){const row=captured.team==="white"?7:0;if(move.to===row*8)room.castleRights[captured.team+"Q"]=false;if(move.to===row*8+7)room.castleRights[captured.team+"K"]=false}
  room.enPassant=["pawn","rider","archer"].includes(p.type)&&Math.abs(move.to-move.from)===16?{target:(move.from+move.to)/2,victim:move.to,team}:null;
  b[move.to]=p;b[move.from]=null;if(["pawn","rider","archer"].includes(p.type)&&(Math.floor(move.to/8)===0||Math.floor(move.to/8)===7))b[move.to].type="queen";
  for(const piece of b)if(piece?.team===team&&piece.type==="archer"&&(piece.reload??0)>0){piece.reload--;if(piece.reload===0)piece.ammo=3}
  room.board=b;room.active=nextTeam(room,team);
}
function chooseAIMove(room,moves){
  const level=room.ai[room.active]||"human";
  const ranked=moves.map(move=>{
    const target=room.board[move.to],piece=room.board[move.from],capture=target&&target.team!==room.active?(VALUE[target.type]||0):0;
    const fx=move.from%8,fy=Math.floor(move.from/8),tx=move.to%8,ty=Math.floor(move.to/8);
    const center=7-(Math.abs(3.5-tx)+Math.abs(3.5-ty)),progress=(room.active==="white"?fy-ty:ty-fy);
    const shot=move.kind==="shoot"?((VALUE[target?.type]||0)*0.7):0;
    return {move,score:capture*2+shot+center*(["knight","bishop","rider"].includes(piece.type)?7:2)+progress*4+Math.random()*12};
  }).sort((a,b)=>b.score-a.score);
  if(level==="human")return moves[Math.floor(Math.random()*moves.length)];
  const pool=ranked.slice(0,Math.min(level==="genius"?2:5,ranked.length));
  return pool[Math.floor(Math.random()*pool.length)].move;
}
function newRoom(code,m) {
  const count=[2,3,4].includes(Number(m.teamCount))?Number(m.teamCount):4;
  const ai=validAI(m.ai)?{...EMPTY_AI(),...m.ai}:EMPTY_AI();
  return {code,board:validBoard(m.board)?copyBoard(m.board):null,dead:[],active:"white",teamCount:count,ai,players:[],ownerId:null,enPassant:null,castleRights:validBoard(m.board)?rightsFor(m.board):null,castleHistoryStarted:false,boardResetAt:0};
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname==="/"||url.pathname==="/health")return new Response("Chess Sandbox room server");
    if(request.headers.get("Upgrade")!=="websocket")return new Response("WebSocket upgrade required",{status:426});
    const code=(url.pathname.split("/").filter(Boolean).pop()||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8);
    if(!code)return new Response("Room code required",{status:400});
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  }
};
export class ChessRoom extends DurableObject {
  constructor(ctx,env){super(ctx,env);this.ctx=ctx}
  async room(){return await this.ctx.storage.get("room")||null}
  send(ws,m){try{ws.send(JSON.stringify(m))}catch{}}
  snapshot(r){return {serverAI:true,board:r.board,dead:r.dead,active:r.active,teamCount:r.teamCount,ai:r.ai,epTarget:r.enPassant?.target??-1,castleRights:r.castleRights,castleHistoryStarted:r.castleHistoryStarted,boardResetAt:r.boardResetAt||0,players:r.players.map(p=>({name:p.name,team:p.team,owner:p.id===r.ownerId}))}}
  broadcast(r,type,extra={}){for(const ws of this.ctx.getWebSockets()){const a=ws.deserializeAttachment()||{};this.send(ws,{type,...extra,owner:a.id===r.ownerId})}}
  async fetch(request){if(request.headers.get("Upgrade")!=="websocket")return new Response("Expected WebSocket",{status:426});const pair=new WebSocketPair(),client=pair[0],server=pair[1];this.ctx.acceptWebSocket(server);return new Response(null,{status:101,webSocket:client})}
  async webSocketMessage(ws,raw){
    let m;try{m=JSON.parse(typeof raw==="string"?raw:new TextDecoder().decode(raw))}catch{return}
    let r=await this.room(),meta=ws.deserializeAttachment()||{};
    if(m.type==="join"){
      const code=String(m.code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8);if(!code){this.send(ws,{type:"error",message:"Введите код комнаты"});return}
      if(!r){r=newRoom(code,m);await this.ctx.storage.put("room",r)}
      const teams=TEAMS.slice(0,r.teamCount),human=teams.filter(t=>!r.ai[t]||r.ai[t]==="off");
      if(human.length&&r.players.length>=human.length){this.send(ws,{type:"error",message:"Все места игроков в этой комнате заняты."});return}
      const requested=human.includes(m.team)?m.team:(human[0]||teams[0]),used=new Set(r.players.map(p=>p.team));
      const assigned=r.players.length===0?requested:(human.includes(requested)&&!used.has(requested)?requested:human.find(t=>!used.has(t)));
      if(!assigned){this.send(ws,{type:"error",message:"Все места игроков в этой комнате заняты или управляются ИИ."});return}
      const id=crypto.randomUUID(),player={id,name:String(m.name||"Игрок").slice(0,24),team:assigned};
      if(!r.ownerId)r.ownerId=id;r.players.push(player);ws.serializeAttachment({id,name:player.name,team:player.team});
      await this.ctx.storage.put("room",r);this.send(ws,{type:"joined",code:r.code,owner:r.ownerId===id,team:player.team,state:this.snapshot(r)});this.broadcast(r,"room",{state:this.snapshot(r)});await this.scheduleAI(r);return;
    }
    if(!r||!meta.id)return;
    const player=r.players.find(p=>p.id===meta.id);if(!player)return;
    if(m.type==="config"&&meta.id===r.ownerId){const count=[2,3,4].includes(Number(m.teamCount))?Number(m.teamCount):r.teamCount;const ai=validAI(m.ai)?m.ai:r.ai;const allowed=new Set(TEAMS.slice(0,count));if(r.players.some(p=>!allowed.has(p.team)||(ai[p.team]!=="off"&&p.id!==r.ownerId))){this.send(ws,{type:"error",message:"Сначала освободите места игроков в командах, которые хотите передать ИИ или убрать."});return}r.teamCount=count;r.ai=ai;if(!allowed.has(r.active))r.active=nextTeam(r,r.active);await this.ctx.storage.put("room",r);this.broadcast(r,"room",{state:this.snapshot(r)});await this.scheduleAI(r);return}if(m.type==="edit"&&meta.id===r.ownerId){
      if(!validBoard(m.board)||!validDead(m.dead||[]))return;
      r.board=copyBoard(m.board);r.dead=m.dead||[];const inferred=rightsFor(r.board);
      if(!r.castleHistoryStarted||!r.castleRights)r.castleRights=inferred;else for(const k of Object.keys(r.castleRights))r.castleRights[k]=r.castleRights[k]&&inferred[k];
      r.active=TEAMS.includes(m.active)?m.active:"white";r.enPassant=null;if(Number.isFinite(m.boardResetAt)&&m.boardResetAt>0)r.boardResetAt=Math.max(r.boardResetAt||0,m.boardResetAt);await this.ctx.storage.put("room",r);this.broadcast(r,"state",{state:this.snapshot(r)});await this.scheduleAI(r);return;
    }
    if(m.type==="move"){
      if(meta.id===r.ownerId||player.team!==r.active||!validBoard(m.board)||!validDead(m.dead||[])||JSON.stringify([...m.dead].sort((a,b)=>a-b))!==JSON.stringify([...r.dead].sort((a,b)=>a-b)))return;
      const oldBoard=r.board||Array(64).fill(null);const result=validateMove(oldBoard,m.board,r.dead,player.team,r.enPassant,r.castleRights);if(!result)return;
      r.board=copyBoard(m.board);r.dead=m.dead||[];
      if(!result.shot){
        r.castleHistoryStarted=true;
        if(result.p.type==="king"){r.castleRights[player.team+"K"]=false;r.castleRights[player.team+"Q"]=false}
        if(result.p.type==="rook"){const row=player.team==="white"?7:0;if(result.from===row*8)r.castleRights[player.team+"Q"]=false;if(result.from===row*8+7)r.castleRights[player.team+"K"]=false}
        for(const side of ["white","black"]){const row=side==="white"?7:0;for(const [file,suffix] of [[0,"Q"],[7,"K"]]){const i=row*8+file;if(oldBoard[i]?.type==="rook"&&oldBoard[i]?.team===side&&m.board[i]===null)r.castleRights[side+suffix]=false}}
        r.enPassant=result.p.type==="pawn"&&Math.abs(result.to-result.from)===16?{target:(result.from+result.to)/2,victim:result.to,team:player.team}:null;
        r.active=nextTeam(r,player.team);
      }
      await this.ctx.storage.put("room",r);this.broadcast(r,"state",{state:this.snapshot(r)});await this.scheduleAI(r);return;
    }
    if(m.type==="chat"){const text=String(m.text||"").trim().slice(0,400);if(text)this.broadcast(r,"chat",{name:player.name,text})}
  }
  async webSocketClose(ws,code,reason){
    const meta=ws.deserializeAttachment()||{};const r=await this.room();if(!r||!meta.id)return;
    r.players=r.players.filter(p=>p.id!==meta.id);if(r.ownerId===meta.id)r.ownerId=r.players[0]?.id||null;
    if(r.players.length&&!r.players.some(p=>p.team===r.active))r.active=nextTeam(r,meta.team);
    await this.ctx.storage.put("room",r);this.broadcast(r,"room",{state:this.snapshot(r)});await this.scheduleAI(r);
    if(code>=1000&&code<5000&&![1004,1005,1006,1015].includes(code)){try{ws.close(code,reason)}catch{}}
  }
  async scheduleAI(r){if(r?.players?.length&&r?.ai?.[r.active]&&r.ai[r.active]!=="off")await this.ctx.storage.setAlarm(Date.now()+300)}
  async alarm(){
    const r=await this.room();if(!r||!r.players.length||!r.ai?.[r.active]||r.ai[r.active]==="off")return;
    const side=r.active,moves=aiMoves(r,side);
    if(!moves.length){const next=nextTeam(r,side);if(next===side)return;r.active=next;await this.ctx.storage.put("room",r);this.broadcast(r,"state",{state:this.snapshot(r)});await this.scheduleAI(r);return}
    const choice=chooseAIMove(r,moves);makeAIMove(r,choice);
    await this.ctx.storage.put("room",r);this.broadcast(r,"state",{state:this.snapshot(r)});await this.scheduleAI(r);
  }
  async webSocketError(ws){try{ws.close(1011,"WebSocket error")}catch{}}
}
