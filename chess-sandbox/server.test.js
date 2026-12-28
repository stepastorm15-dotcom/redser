const {spawn}=require("node:child_process");
const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");

const port=32000+Math.floor(Math.random()*20000);
const base=`http://127.0.0.1:${port}`;
let child;

before(async()=>{
  child=spawn(process.execPath,["server.js"],{
    cwd:__dirname,
    env:{...process.env,PORT:String(port)},
    stdio:["ignore","pipe","pipe"]
  });
  let ready=false,lastError;
  for(let i=0;i<60;i++){
    if(child.exitCode!==null)throw new Error("Chess server exited during startup");
    try{const response=await fetch(base);if(response.status===200){ready=true;break}}
    catch(error){lastError=error}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  if(!ready)throw new Error("Chess server did not become ready: "+(lastError?.message||"timeout"));
});

after(()=>{
  if(child&&!child.killed){child.kill("SIGTERM")}
});

test("serves the app shell with safe response headers",async()=>{
  const response=await fetch(base+"/");
  assert.equal(response.status,200);
  assert.match(response.headers.get("content-type"),/text\/html/);
  assert.equal(response.headers.get("x-content-type-options"),"nosniff");
  assert.match(response.headers.get("content-security-policy"),/default-src 'self'/);
  assert.match(await response.text(),/Chess Sandbox|Шахмат/);
});

test("supports HEAD without returning a body",async()=>{
  const response=await fetch(base+"/", {method:"HEAD"});
  assert.equal(response.status,200);
  assert.equal(await response.text(),"");
});

test("serves the PWA manifest with its correct MIME type and no-cache policy",async()=>{
  const response=await fetch(base+"/manifest.webmanifest");
  assert.equal(response.status,200);
  assert.match(response.headers.get("content-type"),/application\/manifest\+json/);
  assert.match(response.headers.get("cache-control"),/no-cache/);
  const manifest=await response.json();
  assert.ok(manifest.name);
});

test("rejects unsupported HTTP methods",async()=>{
  const response=await fetch(base+"/",{method:"POST"});
  assert.equal(response.status,405);
  assert.equal(response.headers.get("allow"),"GET, HEAD");
});

test("does not expose files outside the public directory",async()=>{
  const response=await fetch(base+"/%2e%2e%2fserver.js");
  assert.equal(response.status,403);
});

const WebSocket=require("ws");
function connectRoom(code,team,settings={}){
  return new Promise((resolve,reject)=>{
    const ws=new WebSocket(base.replace("http","ws"));
    const timer=setTimeout(()=>reject(new Error("WebSocket join timed out")),3000);
    ws.once("error",error=>{clearTimeout(timer);reject(error)});
    ws.on("message",raw=>{
      let message;try{message=JSON.parse(raw)}catch{return}
      if(message.type==="joined"||message.type==="error"){
        clearTimeout(timer);
        if(message.type==="joined")ws._assignedTeam=message.team;
        resolve({ws,message});
      }
    });
    ws.once("open",()=>ws.send(JSON.stringify({type:"join",code,team,name:"test",board:Array(64).fill(null),...settings})));
  });
}

test("honors configured team count and keeps the creator's AI settings",async()=>{
  const code=("S"+Math.random().toString(36).slice(2,7)).toUpperCase();
  const ai={white:"off",black:"genius",green:"human",red:"strong"};
  const first=await connectRoom(code,"white",{teamCount:2,ai});
  const second=await connectRoom(code,"black",{teamCount:4,ai:{white:"genius",black:"off",green:"off",red:"off"}});
  try{
    assert.equal(first.message.type,"joined");
    assert.equal(second.message.type,"joined");
    assert.equal(first.message.state.teamCount,2);
    assert.deepEqual(first.message.state.ai,ai);
    assert.equal(second.message.state.teamCount,2);
    assert.deepEqual(second.message.state.ai,ai);
    const third=await connectRoom(code,"green");
    assert.equal(third.message.type,"error");
    third.ws.close();
  }finally{first.ws.close();second.ws.close()}
});

test("AI-controlled teams do not consume human seats",async()=>{
  const code=("A"+Math.random().toString(36).slice(2,7)).toUpperCase();
  const first=await connectRoom(code,"white",{teamCount:2,ai:{white:"genius",black:"off",green:"off",red:"off"}});
  try{
    assert.equal(first.message.type,"joined");
    assert.equal(first.message.team,"black");
    assert.equal(first.message.state.ai.white,"genius");
    const extra=await connectRoom(code,"black");
    assert.equal(extra.message.type,"error");
    extra.ws.close();
  }finally{first.ws.close()}
});

test("assigns unique teams and caps rooms at four players",async()=>{
  const code=("T"+Math.random().toString(36).slice(2,7)).toUpperCase();
  const players=[];
  try{
    for(const requested of ["white","black","green","red"]){
      const result=await connectRoom(code,requested);
      assert.equal(result.message.type,"joined");
      players.push(result.ws);
    }
    const teams=new Set(players.map(ws=>ws._assignedTeam));
    assert.deepEqual([...teams].sort(),["black","green","red","white"]);
    const fifth=await connectRoom(code,"white");
    assert.equal(fifth.message.type,"error");
    fifth.ws.close();
  }finally{
    for(const ws of players)ws.close();
  }
});

function nextMessage(ws, predicate, timeoutMs=1500){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{cleanup();reject(new Error("Timed out waiting for WebSocket message"))},timeoutMs);
    const handler=raw=>{
      let message;try{message=JSON.parse(raw)}catch{return}
      if(predicate(message)){cleanup();resolve(message)}
    };
    const cleanup=()=>{clearTimeout(timer);ws.off("message",handler)};
    ws.on("message",handler);
  });
}
function send(ws,message){ws.send(JSON.stringify(message))}
function sparseBoard(){
  const board=Array(64).fill(null);
  board[0]={type:"rook",team:"black"};
  board[4]={type:"king",team:"black"};
  board[60]={type:"king",team:"white"};
  return board;
}

test("accepts a legal guest rook move and rejects forged diagonal movement",async()=>{
  const code=("M"+Math.random().toString(36).slice(2,7)).toUpperCase();
  const ownerResult=await connectRoom(code,"white");
  const guestResult=await connectRoom(code,"black");
  const owner=ownerResult.ws,guest=guestResult.ws;
  try{
    assert.equal(ownerResult.message.owner,true);
    assert.equal(guestResult.message.team,"black");
    const initial=sparseBoard();
    const ownerState=nextMessage(owner,m=>m.type==="state");
    send(owner,{type:"edit",board:initial,dead:[],active:"black"});
    await ownerState;

    const legalBoard=initial.map(p=>p?{...p}:null);
    legalBoard[0]=null;
    legalBoard[8]={type:"rook",team:"black"};
    const legalState=nextMessage(owner,m=>m.type==="state");
    send(guest,{type:"move",board:legalBoard,dead:[]});
    const accepted=await legalState;
    assert.equal(accepted.state.board[8].type,"rook");
    assert.equal(accepted.state.active,"white");

    const resetState=nextMessage(owner,m=>m.type==="state");
    send(owner,{type:"edit",board:legalBoard,dead:[],active:"black"});
    await resetState;
    const forged=legalBoard.map(p=>p?{...p}:null);
    forged[8]=null;
    forged[17]={type:"rook",team:"black"};
    send(guest,{type:"move",board:forged,dead:[]});
    await assert.rejects(nextMessage(owner,m=>m.type==="state",350),/Timed out/);
  }finally{
    owner.close();guest.close();
  }
});

async function makeBlackGuestRoom(prefix,board){
  const code=(prefix+Math.random().toString(36).slice(2,7)).toUpperCase();
  const ownerResult=await connectRoom(code,"white");
  const guestResult=await connectRoom(code,"black");
  const owner=ownerResult.ws,guest=guestResult.ws;
  const state=nextMessage(owner,m=>m.type==="state");
  send(owner,{type:"edit",board,dead:[],active:"black"});
  const setup=await state;
  return {owner,guest,setup,close(){owner.close();guest.close()}};
}
function kingsOnlyBoard(){
  const board=Array(64).fill(null);
  board[4]={type:"king",team:"black"};
  board[60]={type:"king",team:"white"};
  return board;
}

test("accepts a legal black kingside castle",async()=>{
  const board=kingsOnlyBoard();
  board[7]={type:"rook",team:"black"};
  const room=await makeBlackGuestRoom("C",board);
  try{
    const received=nextMessage(room.owner,m=>m.type==="state");
    const moved=board.map(p=>p?{...p}:null);
    moved[4]=null;moved[6]={type:"king",team:"black"};
    moved[7]=null;moved[5]={type:"rook",team:"black"};
    send(room.guest,{type:"move",board:moved,dead:[]});
    const result=await received;
    assert.equal(result.state.board[6].type,"king");
    assert.equal(result.state.board[5].type,"rook");
    assert.equal(result.state.active,"white");
  }finally{room.close()}
});

test("rejects forged en-passant without a preceding double-step",async()=>{
  const board=kingsOnlyBoard();
  board[27]={type:"pawn",team:"black"};
  board[28]={type:"pawn",team:"white"};
  const room=await makeBlackGuestRoom("E",board);
  try{
    const moved=board.map(p=>p?{...p}:null);
    moved[27]=null;moved[28]=null;moved[36]={type:"pawn",team:"black"};
    send(room.guest,{type:"move",board:moved,dead:[]});
    await assert.rejects(nextMessage(room.owner,m=>m.type==="state",350),/Timed out/);
  }finally{room.close()}
});

test("records an en-passant target only after a real pawn double-step",async()=>{
  const board=kingsOnlyBoard();
  board[11]={type:"pawn",team:"black"};
  const room=await makeBlackGuestRoom("P",board);
  try{
    const moved=board.map(p=>p?{...p}:null);
    moved[11]=null;moved[27]={type:"pawn",team:"black"};
    const received=nextMessage(room.owner,m=>m.type==="state");
    send(room.guest,{type:"move",board:moved,dead:[]});
    const result=await received;
    assert.equal(result.state.epTarget,19);
    assert.equal(result.state.active,"white");
  }finally{room.close()}
});

test("accepts an archer shot and spends one arrow",async()=>{
  const board=kingsOnlyBoard();
  board[8]={type:"archer",team:"black",ammo:3,reload:0};
  board[24]={type:"pawn",team:"white"};
  const room=await makeBlackGuestRoom("A",board);
  try{
    const received=nextMessage(room.owner,m=>m.type==="state");
    const moved=board.map(p=>p?{...p}:null);
    moved[8]={type:"archer",team:"black",ammo:2,reload:0};
    moved[24]=null;
    send(room.guest,{type:"move",board:moved,dead:[]});
    const result=await received;
    assert.equal(result.state.board[8].ammo,2);
    assert.equal(result.state.board[24],null);
    assert.equal(result.state.active,"black");
  }finally{room.close()}
});

test("rejects castling through an attacked transit square",async()=>{
  const board=kingsOnlyBoard();
  board[7]={type:"rook",team:"black"};
  board[61]={type:"rook",team:"white"};
  const room=await makeBlackGuestRoom("X",board);
  try{
    const moved=board.map(p=>p?{...p}:null);
    moved[4]=null;moved[6]={type:"king",team:"black"};
    moved[7]=null;moved[5]={type:"rook",team:"black"};
    send(room.guest,{type:"move",board:moved,dead:[]});
    await assert.rejects(nextMessage(room.owner,m=>m.type==="state",350),/Timed out/);
  }finally{room.close()}
});

test("rejects a guest move that leaves its king in check",async()=>{
  const board=kingsOnlyBoard();
  board[0]={type:"rook",team:"black"};
  board[12]={type:"rook",team:"white"};
  const room=await makeBlackGuestRoom("K",board);
  try{
    const moved=board.map(p=>p?{...p}:null);
    moved[0]=null;moved[8]={type:"rook",team:"black"};
    send(room.guest,{type:"move",board:moved,dead:[]});
    await assert.rejects(nextMessage(room.owner,m=>m.type==="state",350),/Timed out/);
  }finally{room.close()}
});

test("rejects an archer shot through an intervening piece",async()=>{
  const board=kingsOnlyBoard();
  board[8]={type:"archer",team:"black",ammo:3,reload:0};
  board[16]={type:"pawn",team:"black"};
  board[24]={type:"pawn",team:"white"};
  const room=await makeBlackGuestRoom("B",board);
  try{
    const moved=board.map(p=>p?{...p}:null);
    moved[8]={type:"archer",team:"black",ammo:2,reload:0};
    moved[24]=null;
    send(room.guest,{type:"move",board:moved,dead:[]});
    await assert.rejects(nextMessage(room.owner,m=>m.type==="state",350),/Timed out/);
  }finally{room.close()}
});


test("rejects guest attempts to change disabled-square state",async()=>{
  const board=sparseBoard();
  const room=await makeBlackGuestRoom("D",board);
  try{
    const forgedDead=nextMessage(room.owner,m=>m.type==="state",350);
    const moved=board.map(p=>p?{...p}:null);
    moved[0]=null;moved[8]={type:"rook",team:"black"};
    send(room.guest,{type:"move",board:moved,dead:[17]});
    await assert.rejects(forgedDead,/Timed out/);
  }finally{room.close()}
});

test("rejects a pawn double-step across a disabled square",async()=>{
  const board=kingsOnlyBoard();
  board[9]={type:"pawn",team:"black"};
  const room=await makeBlackGuestRoom("Q",board);
  try{
    const owner=room.owner;
    const updated=nextMessage(owner,m=>m.type==="state");
    send(owner,{type:"edit",board,dead:[17],active:"black"});
    await updated;
    const moved=board.map(p=>p?{...p}:null);
    moved[9]=null;moved[25]={type:"pawn",team:"black"};
    send(room.guest,{type:"move",board:moved,dead:[17]});
    await assert.rejects(nextMessage(owner,m=>m.type==="state",350),/Timed out/);
  }finally{room.close()}
});


test("does not restore castling rights after a king moves back to its starting square",async()=>{
  const board=kingsOnlyBoard();
  board[7]={type:"rook",team:"black"};
  const room=await makeBlackGuestRoom("R",board);
  try{
    assert.equal(room.setup.state.castleRights.blackK,true);
    const away=board.map(p=>p?{...p}:null);
    away[4]=null;away[3]={type:"king",team:"black"};
    const movedState=nextMessage(room.owner,m=>m.type==="state");
    send(room.guest,{type:"move",board:away,dead:[]});
    const moved=await movedState;
    assert.equal(moved.state.castleRights.blackK,false);
    assert.equal(moved.state.castleHistoryStarted,true);

    const resetState=nextMessage(room.owner,m=>m.type==="state");
    send(room.owner,{type:"edit",board,dead:[],active:"black"});
    const reset=await resetState;
    assert.equal(reset.state.castleRights.blackK,false);

    const castle=board.map(p=>p?{...p}:null);
    castle[4]=null;castle[6]={type:"king",team:"black"};
    castle[7]=null;castle[5]={type:"rook",team:"black"};
    send(room.guest,{type:"move",board:castle,dead:[]});
    await assert.rejects(nextMessage(room.owner,m=>m.type==="state",350),/Timed out/);
  }finally{room.close()}
});


test("revokes castling rights when the owner removes a corner rook",async()=>{
  const board=kingsOnlyBoard();
  board[7]={type:"rook",team:"black"};
  const room=await makeBlackGuestRoom("X",board);
  try{
    assert.equal(room.setup.state.castleRights.blackK,true);
    const edited=board.map(p=>p?{...p}:null);
    edited[7]=null;
    const updated=nextMessage(room.guest,m=>m.type==="state"&&m.state.board[7]===null);
    send(room.owner,{type:"edit",board:edited,dead:[],active:"black"});
    const state=await updated;
    assert.equal(state.state.castleRights.blackK,false);
  }finally{room.close()}
});


test("allows room owner to finish initial castling setup before the first move",async()=>{
  const board=kingsOnlyBoard();
  const room=await makeBlackGuestRoom("Y",board);
  try{
    const configured=board.map(p=>p?{...p}:null);
    configured[7]={type:"rook",team:"black"};
    const update=nextMessage(room.owner,m=>m.type==="state");
    send(room.owner,{type:"edit",board:configured,dead:[],active:"black"});
    const state=await update;
    assert.equal(state.state.castleRights.blackK,true);
    assert.equal(state.state.castleHistoryStarted,false);
  }finally{room.close()}
});


test("does not restore kingside castling after a corner rook moves away and back",async()=>{
  const board=kingsOnlyBoard();
  board[7]={type:"rook",team:"black"};
  const room=await makeBlackGuestRoom("Z",board);
  try{
    const away=board.map(p=>p?{...p}:null);
    away[7]=null;away[15]={type:"rook",team:"black"};
    const moved=nextMessage(room.owner,m=>m.type==="state");
    send(room.guest,{type:"move",board:away,dead:[]});
    const result=await moved;
    assert.equal(result.state.castleRights.blackK,false);

    const reset=nextMessage(room.owner,m=>m.type==="state");
    send(room.owner,{type:"edit",board,dead:[],active:"black"});
    const restored=await reset;
    assert.equal(restored.state.castleRights.blackK,false);
  }finally{room.close()}
});


test("skips empty teams when advancing turns in a two-player room",async()=>{
  const code=("T"+Math.random().toString(36).slice(2,7)).toUpperCase();
  const whiteResult=await connectRoom(code,"white");
  const blackResult=await connectRoom(code,"black");
  const white=whiteResult.ws,black=blackResult.ws;
  try{
    const board=sparseBoard();
    const ready=nextMessage(white,m=>m.type==="state");
    send(white,{type:"edit",board,dead:[],active:"black"});
    await ready;
    const moved=board.map(p=>p?{...p}:null);
    moved[0]=null;moved[8]={type:"rook",team:"black"};
    const update=nextMessage(white,m=>m.type==="state");
    send(black,{type:"move",board:moved,dead:[]});
    const result=await update;
    assert.equal(result.state.active,"white");
  }finally{white.close();black.close()}
});

test("moves the active turn to an occupied team when its player disconnects",async()=>{
  const code=("U"+Math.random().toString(36).slice(2,7)).toUpperCase();
  const whiteResult=await connectRoom(code,"white");
  const blackResult=await connectRoom(code,"black");
  const white=whiteResult.ws,black=blackResult.ws;
  try{
    const ready=nextMessage(white,m=>m.type==="state");
    send(white,{type:"edit",board:sparseBoard(),dead:[],active:"black"});
    await ready;
    const disconnected=nextMessage(white,m=>m.type==="room");
    black.close();
    const room=await disconnected;
    assert.equal(room.state.active,"white");
    assert.deepEqual(room.state.players.map(p=>p.team),["white"]);
  }finally{white.close();if(black.readyState===WebSocket.OPEN)black.close()}
});
