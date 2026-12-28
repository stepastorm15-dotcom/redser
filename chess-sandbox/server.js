const http=require("http"),fs=require("fs"),path=require("path"),WebSocket=require("ws");
const root=path.join(__dirname,"public"),rooms=new Map(),dataDir=path.join(__dirname,"data"),roomsFile=path.join(dataDir,"rooms.json");const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".webmanifest":"application/manifest+json; charset=utf-8",".json":"application/json; charset=utf-8"};
const server=http.createServer((req,res)=>{
 if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405,{"Allow":"GET, HEAD"}).end();return}
 let p;try{p=decodeURIComponent((req.url||"/").split("?")[0])}catch{res.writeHead(400).end("Bad request");return}
 if(p==="/")p="/index.html";
 const f=path.resolve(root,"."+p),rel=path.relative(root,f);
 if(rel.startsWith("..")||path.isAbsolute(rel)){res.writeHead(403).end();return}
 fs.readFile(f,(e,b)=>{
  if(e){res.writeHead(404).end("Not found");return}
  res.writeHead(200,{"Content-Type":mime[path.extname(f)]||"application/octet-stream","X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin","Permissions-Policy":"camera=(), microphone=(), geolocation=()","Content-Security-Policy":"default-src 'self'; connect-src 'self' ws: wss:; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'","Cache-Control":[".html",".webmanifest"].includes(path.extname(f))?"no-cache":"public, max-age=300"}).end(req.method==="HEAD"?undefined:b)
 })
});
function saveRooms(){
 try{
  fs.mkdirSync(dataDir,{recursive:true});
  const data=[...rooms.values()].map(r=>({code:r.code,board:r.board,dead:r.dead,active:r.active,enPassant:r.enPassant||null,castleRights:r.castleRights||null,castleHistoryStarted:!!r.castleHistoryStarted,teamCount:r.teamCount||4,ai:r.ai||{}}));
  const temp=roomsFile+".tmp";fs.writeFileSync(temp,JSON.stringify(data));fs.renameSync(temp,roomsFile);
 }catch(e){console.error("Could not save rooms:",e.message)}
}
try{
 if(fs.existsSync(roomsFile)){
  const saved=JSON.parse(fs.readFileSync(roomsFile,"utf8"));
  for(const x of saved)if(x&&typeof x.code==="string"&&/^[A-Z0-9]{1,8}$/.test(x.code)&&validBoardPayload(x.board)){
   rooms.set(x.code,{code:x.code,clients:new Set(),owner:null,board:Array.isArray(x.board)?x.board:null,dead:Array.isArray(x.dead)?x.dead:[],active:["white","black","green","red"].includes(x.active)?x.active:"white",enPassant:x.enPassant&&Number.isInteger(x.enPassant.target)&&Number.isInteger(x.enPassant.victim)&&["white","black","green","red"].includes(x.enPassant.team)?x.enPassant:null,castleRights:validCastleRights(x.castleRights)?x.castleRights:(x.board?inferCastleRights(x.board):null),castleHistoryStarted:x.castleHistoryStarted===true,teamCount:[2,3,4].includes(x.teamCount)?x.teamCount:4,ai:validAI(x.ai)?x.ai:{}});
  }
 }
}catch(e){console.error("Could not load saved rooms:",e.message)}
function inferCastleRights(board){
 const rights={whiteK:false,whiteQ:false,blackK:false,blackQ:false};
 for(const [team,row] of [["white",7],["black",0]]){
  const king=board?.[row*8+4],left=board?.[row*8],right=board?.[row*8+7];
  rights[team+"K"]=king?.type==="king"&&king.team===team&&right?.type==="rook"&&right.team===team;
  rights[team+"Q"]=king?.type==="king"&&king.team===team&&left?.type==="rook"&&left.team===team;
 }
 return rights;
}
function validAI(value){return !!value&&["white","black","green","red"].every(t=>["off","human","strong","genius"].includes(value[t]||"off"))}
function validCastleRights(value){return !!value&&["whiteK","whiteQ","blackK","blackQ"].every(k=>typeof value[k]==="boolean")}
function nextOccupiedTeam(room,after){const order=["white","black","green","red"].slice(0,room.teamCount||4),activeTeams=new Set([...room.clients].map(c=>c.team));for(const t of order)if(room.ai?.[t]&&room.ai[t]!=="off")activeTeams.add(t);for(let step=1;step<=order.length;step++){const candidate=order[(order.indexOf(after)+step+order.length)%order.length];if(activeTeams.has(candidate))return candidate}return after}
function validBoardPayload(board){
 if(!Array.isArray(board)||board.length!==64)return false;
 const types=new Set(["king","queen","rook","bishop","knight","pawn","rider","archer","flagbearer"]),teams=new Set(["white","black","green","red"]);
 return board.every(p=>{
  if(p===null)return true;
  if(!p||typeof p!=="object"||Array.isArray(p)||!types.has(p.type)||!teams.has(p.team))return false;
  if(p.type==="archer")return Number.isInteger(p.ammo??3)&&(p.ammo??3)>=0&&(p.ammo??3)<=3&&Number.isInteger(p.reload??0)&&(p.reload??0)>=0&&(p.reload??0)<=3;
  return !("ammo" in p)&&!("reload" in p);
 });
}
function validateGuestMove(board,from,to,team,dead,extras,enPassant,castleRights){
 const p=board[from],target=board[to];if(!p||p.team!==team||target?.team===team||dead.includes(from)||dead.includes(to))return false;
 const fx=from%8,fy=Math.floor(from/8),tx=to%8,ty=Math.floor(to/8),dx=tx-fx,dy=ty-fy,ax=Math.abs(dx),ay=Math.abs(dy),forward=team==="white"?-1:1,home=team==="white"?6:1;
 const clear=(sx,sy)=>{let x=fx+sx,y=fy+sy;while(x!==tx||y!==ty){const i=y*8+x;if(board[i]||dead.includes(i))return false;x+=sx;y+=sy}return true};
 if(p.type==="knight")return ax*ay===2&&!extras.length;
 if(p.type==="king"){
  if(Math.max(ax,ay)===1)return !extras.length;
  if(ay!==0||ax!==2||extras.length!==2||!castleRights?.[team+(dx>0?"K":"Q")]||from!==(team==="white"?60:4))return false;
  const rookFrom=(team==="white"?56:0)+(dx>0?7:0),rookTo=dx>0?to-1:to+1;
  if(target||dead.includes(rookFrom)||dead.includes(rookTo)||!extras.includes(rookFrom)||!extras.includes(rookTo)||board[rookFrom]?.type!=="rook"||board[rookFrom]?.team!==team||board[rookTo]!==null)return false;
  const step=dx>0?1:-1;
  for(let i=from+step;i!==rookFrom;i+=step)if(board[i]||dead.includes(i))return false;
  return true;
 }
 if(p.type==="rook")return (dx===0||dy===0)&&clear(Math.sign(dx),Math.sign(dy))&&!extras.length;
 if(p.type==="bishop")return ax===ay&&clear(Math.sign(dx),Math.sign(dy))&&!extras.length;
 if(p.type==="queen")return (dx===0||dy===0||ax===ay)&&clear(Math.sign(dx),Math.sign(dy))&&!extras.length;
 if(["pawn","rider","archer"].includes(p.type)){
  if(p.type==="rider"&&ax*ay===2&&!extras.length)return true;
  if(dx===0&&!target&&dy===forward&&!extras.length)return true;
  if(dx===0&&!target&&dy===2*forward&&fy===home&&!board[from+forward*8]&&!dead.includes(from+forward*8)&&!extras.length)return true;
  if(ax===1&&dy===forward&&target&&target.team!==team&&!extras.length)return true;
  if(ax===1&&dy===forward&&!target&&extras.length===1){const victim=extras[0];return !!enPassant&&enPassant.target===to&&enPassant.victim===victim&&enPassant.team!==team&&victim===to+(team==="white"?8:-8)&&board[victim]?.team===enPassant.team&&board[victim]?.type==="pawn"}
 }
 return false;
}
function kingIsSafe(board,team,dead=[]){
 const kings=[];for(let i=0;i<64;i++)if(board[i]?.team===team&&board[i]?.type==="king")kings.push(i);
 if(!kings.length)return true;
 const king=kings[0],kx=king%8,ky=Math.floor(king/8);
 const attacked=(from,p)=>{
  const x=from%8,y=Math.floor(from/8),dx=kx-x,dy=ky-y,ax=Math.abs(dx),ay=Math.abs(dy);
  if(p.type==="pawn"||p.type==="rider")return ax===1&&dy===(p.team==="white"?-1:1);
  if(p.type==="archer"){
   if(dx!==0||Math.sign(dy)!==(p.team==="white"?-1:1)||(p.ammo??3)<=0||(p.reload??0)>0)return false;
   for(let yy=y+(p.team==="white"?-1:1);yy!==ky;yy+=p.team==="white"?-1:1)if(board[yy*8+x]||dead.includes(yy*8+x))return false;
   return true;
  }
  if(p.type==="knight")return ax*ay===2;
  if(p.type==="king")return Math.max(ax,ay)===1;
  let line=false;if(p.type==="rook")line=dx===0||dy===0;else if(p.type==="bishop")line=ax===ay;else if(p.type==="queen")line=dx===0||dy===0||ax===ay;
  if(!line||(!dx&&!dy))return false;
  const sx=Math.sign(dx),sy=Math.sign(dy);let xx=x+sx,yy=y+sy;
  while(xx!==kx||yy!==ky){const i=yy*8+xx;if(board[i]||dead.includes(i))return false;xx+=sx;yy+=sy}
  return true;
 };
 for(let i=0;i<64;i++){const p=board[i];if(p&&p.team!==team&&attacked(i,p))return false}
 return true;
}
const wss=new WebSocket.Server({server,maxPayload:64*1024});function send(ws,o){if(ws.readyState===1)ws.send(JSON.stringify(o))}function broadcast(room,o){for(const c of room.clients)send(c,{...o,owner:c===room.owner})}function snapshot(r){return {board:r.board,dead:r.dead,active:r.active,teamCount:r.teamCount||4,ai:r.ai||{},epTarget:r.enPassant?.target??-1,castleRights:r.castleRights,castleHistoryStarted:!!r.castleHistoryStarted,players:[...r.clients].map(c=>({name:c.name,team:c.team,owner:c===r.owner}))}}
wss.on("connection",ws=>{ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(m.type==="join"){
 let code=String(m.code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8);
 if(!code)return send(ws,{type:"error",message:"Введите код комнаты"});
 let r=rooms.get(code);
 if(!r){const candidate=validBoardPayload(m.board)?m.board:null;const count=[2,3,4].includes(Number(m.teamCount))?Number(m.teamCount):4;const ai=validAI(m.ai)?m.ai:{white:"off",black:"off",green:"off",red:"off"};r={code,clients:new Set(),owner:ws,board:candidate,dead:[],active:"white",enPassant:null,castleRights:candidate?inferCastleRights(candidate):null,castleHistoryStarted:false,teamCount:count,ai};rooms.set(code,r);saveRooms()}
 const teams=["white","black","green","red"].slice(0,r.teamCount||4);
 const humanTeams=teams.filter(t=>!r.ai?.[t]||r.ai[t]==="off");
 if(r.clients.size>=humanTeams.length&&humanTeams.length>0)return send(ws,{type:"error",message:"Все места игроков в этой комнате заняты."});
 const requested=humanTeams.includes(m.team)?m.team:(humanTeams[0]||teams[0]);
 const occupied=new Set([...r.clients].map(c=>c.team));
 let assigned;
 if(r.clients.size===0)assigned=requested;
 else if(humanTeams.includes(requested)&&!occupied.has(requested))assigned=requested;
 else assigned=humanTeams.find(t=>!occupied.has(t));
 if(!assigned){if(r.clients.size===0)assigned=teams[0];else return send(ws,{type:"error",message:"Все места игроков в этой комнате заняты или управляются ИИ."});}
 ws.room=r;ws.name=String(m.name||"Игрок").slice(0,24);ws.team=assigned;
 if(r.clients.size===0)r.owner=ws;
 r.clients.add(ws);
 send(ws,{type:"joined",code,owner:r.owner===ws,team:ws.team,state:snapshot(r)});
 broadcast(r,{type:"room",state:snapshot(r)});
 return
}
const r=ws.room;if(!r)return;
if(m.type==="config"&&ws===r.owner){const count=[2,3,4].includes(Number(m.teamCount))?Number(m.teamCount):r.teamCount;const ai=validAI(m.ai)?m.ai:r.ai;const allowed=new Set(["white","black","green","red"].slice(0,count));if([...r.clients].some(c=>!allowed.has(c.team)||(ai[c.team]!=="off"&&c!==r.owner)))return;r.teamCount=count;r.ai=ai;if(!allowed.has(r.active))r.active=nextOccupiedTeam(r,r.active);saveRooms();broadcast(r,{type:"room",state:snapshot(r)})}if(m.type==="edit"&&ws===r.owner){if(!validBoardPayload(m.board))return;r.board=m.board;r.dead=Array.isArray(m.dead)?m.dead.filter(i=>Number.isInteger(i)&&i>=0&&i<64):[];const inferred=inferCastleRights(m.board);if(!r.castleHistoryStarted||!r.castleRights)r.castleRights=inferred;else for(const k of Object.keys(r.castleRights))r.castleRights[k]=r.castleRights[k]&&inferred[k];r.active=["white","black","green","red"].includes(m.active)?m.active:"white";r.enPassant=null;saveRooms();broadcast(r,{type:"state",state:snapshot(r)})}
if(m.type==="move"){
 if(ws===r.owner)return;
 if(!["white","black","green","red"].includes(ws.team)||r.active!==ws.team)return;
 const b=m.board,oldBoard=r.board||[];
 if(!validBoardPayload(b)||!Array.isArray(m.dead||[])||m.dead.length>64||(m.dead||[]).some(i=>!Number.isInteger(i)||i<0||i>63)||new Set(m.dead||[]).size!==(m.dead||[]).length)return;
 const currentDead=(r.dead||[]).slice().sort((a,z)=>a-z),submittedDead=(m.dead||[]).slice().sort((a,z)=>a-z);if(JSON.stringify(currentDead)!==JSON.stringify(submittedDead))return;
 const validTypes=new Set(["king","queen","rook","bishop","knight","pawn","rider","archer","flagbearer"]);
 if(b.some(p=>p!==null&&(!p||typeof p!=="object"||!validTypes.has(p.type)||!["white","black","green","red"].includes(p.team)||(p.type==="archer"&&(!Number.isInteger(p.ammo??3)||(p.ammo??3)<0||(p.ammo??3)>3||!Number.isInteger(p.reload??0)||(p.reload??0)<0||(p.reload??0)>3))||(p.type!=="archer"&&("ammo" in p||"reload" in p)))))return;
 if((m.dead||[]).some(i=>!Number.isInteger(i)||i<0||i>63))return;
 const changed=[];for(let i=0;i<64;i++)if(JSON.stringify(b[i])!==JSON.stringify(oldBoard[i]))changed.push(i);
 if(changed.length<2||changed.length>4)return;
 const samePiece=(a,z)=>{
  if(!a||!z||a.team!==z.team||a.type!==z.type)return false;
  if(a.type==="archer"){
   const oldAmmo=a.ammo??3,oldReload=a.reload??0;
   const expectedAmmo=oldReload===1?3:oldAmmo,expectedReload=Math.max(0,oldReload-1);
   return (z.ammo??3)===expectedAmmo&&(z.reload??0)===expectedReload;
  }
  return JSON.stringify(a)===JSON.stringify(z);
 };
 // A shot changes only the archer's ammunition and removes the first piece on its file.
 let shotFrom=-1;
 for(const i of changed){const a=oldBoard[i],z=b[i];if(a?.team===ws.team&&a.type==="archer"&&(a.ammo??3)>0&&(a.reload??0)===0&&z?.team===ws.team&&z.type==="archer"&&Number(z.ammo)===Number(a.ammo??3)-1&&z.reload===(Number(z.ammo)===0?3:(a.reload||0)))shotFrom=i}
 if(shotFrom>=0){
   if(changed.length!==2)return;
   const step=ws.team==="white"?-8:8;let target=shotFrom+step;while(target>=0&&target<64&&!oldBoard[target])target+=step;
   if(target<0||target>=64||!changed.includes(target)||b[target]!==null)return;
   
   if(!kingIsSafe(b,ws.team,r.dead||[]))return;
   r.board=b;r.dead=m.dead.filter(i=>Number.isInteger(i)&&i>=0&&i<64);saveRooms();broadcast(r,{type:"state",state:snapshot(r)});return;
 }
 const from=changed.find(i=>oldBoard[i]?.team===ws.team&&b[i]===null);
 if(from===undefined)return;
 const moving=oldBoard[from];
 const candidates=changed.filter(i=>i!==from&&b[i]?.team===ws.team&&oldBoard[i]?.team!==ws.team);
 const to=candidates.find(i=>b[i]?.type===moving.type)??candidates[0];
 if(to===undefined)return;
 const arrived=b[to];
 const extrasForMove=changed.filter(i=>i!==from&&i!==to);
 if(!validateGuestMove(oldBoard,from,to,ws.team,r.dead||[],extrasForMove,r.enPassant,r.castleRights))return;
 const promotion=["pawn","rider","archer"].includes(moving.type)&&(Math.floor(to/8)===0||Math.floor(to/8)===7);
 if(promotion){if(!["queen","rook","bishop","knight"].includes(arrived.type)||arrived.team!==ws.team)return}
 else if(!samePiece(moving,arrived))return;
 const isCastle=moving.type==="king"&&Math.abs(to-from)===2;
 if(changed.some(i=>i!==from&&i!==to&&!(oldBoard[i]?.team&&oldBoard[i].team!==ws.team&&b[i]===null)&&!(isCastle&&((oldBoard[i]?.type==="rook"&&oldBoard[i]?.team===ws.team&&b[i]===null)||(oldBoard[i]===null&&b[i]?.type==="rook"&&b[i]?.team===ws.team)))))return;
 const extras=changed.filter(i=>i!==from&&i!==to);
 if(extras.length===1){const victim=extras[0];if(!["pawn","rider","archer"].includes(moving.type)||oldBoard[victim]?.team===ws.team||b[victim]!==null||Math.abs(to-from)!==7&&Math.abs(to-from)!==9)return}
 else if(extras.length===2){
   if(moving.type!=="king"||Math.abs(to-from)!==2)return;
   const rookFrom=extras.find(i=>oldBoard[i]?.type==="rook"&&oldBoard[i]?.team===ws.team&&b[i]===null);
   const rookTo=extras.find(i=>i!==rookFrom&&b[i]?.type==="rook"&&b[i]?.team===ws.team&&oldBoard[i]===null);
   if(rookFrom===undefined||rookTo===undefined||!samePiece(oldBoard[rookFrom],b[rookTo]))return;
 }else if(extras.length>2)return;
 // Guests may update only their own move; turn ownership is derived on the server.
 if(moving.type==="king"&&Math.abs(to-from)===2){
  if(!kingIsSafe(oldBoard,ws.team,r.dead||[]))return;
  const transit=oldBoard.map(p=>p?{...p}:null),middle=from+(to>from?1:-1);
  transit[from]=null;transit[middle]={...moving};
  if(!kingIsSafe(transit,ws.team,r.dead||[]))return;
 }
 if(!kingIsSafe(b,ws.team,r.dead||[]))return;
 r.board=b;r.dead=m.dead.filter(i=>Number.isInteger(i)&&i>=0&&i<64);r.castleHistoryStarted=true;if(moving.type==="king"){r.castleRights[ws.team+"K"]=false;r.castleRights[ws.team+"Q"]=false}if(moving.type==="rook"){const row=ws.team==="white"?7:0;if(from===row*8)r.castleRights[ws.team+"Q"]=false;if(from===row*8+7)r.castleRights[ws.team+"K"]=false}for(const side of ["white","black"]){const row=side==="white"?7:0;for(const [file,suffix] of [[0,"Q"],[7,"K"]])if(oldBoard[row*8+file]?.type==="rook"&&oldBoard[row*8+file]?.team===side&&oldBoard[row*8+file]?.type==="rook"&&!(b[row*8+file]?.team===side&&b[row*8+file]?.type==="rook"))r.castleRights[side+suffix]=false}r.enPassant=moving.type==="pawn"&&Math.abs(to-from)===16?{target:(from+to)/2,victim:to,team:ws.team}:null;r.active=nextOccupiedTeam(r,ws.team);saveRooms();broadcast(r,{type:"state",state:snapshot(r)})
}
if(m.type==="chat"){let msg=String(m.text||"").trim().slice(0,400);if(msg)broadcast(r,{type:"chat",name:ws.name,text:msg})}
});ws.on("close",()=>{const r=ws.room;if(r){r.clients.delete(ws);if(r.owner===ws)r.owner=r.clients.values().next().value||null;if(r.clients.size&&! [...r.clients].some(c=>c.team===r.active))r.active=nextOccupiedTeam(r,ws.team);saveRooms();broadcast(r,{type:"room",state:snapshot(r)})}})});
process.on("SIGTERM",()=>{saveRooms();server.close(()=>process.exit(0))});process.on("SIGINT",()=>{saveRooms();server.close(()=>process.exit(0))});
const port=process.env.PORT||3000;server.listen(port,"0.0.0.0",()=>console.log("Chess Sandbox listening on "+port));