(()=>{
"use strict";
const $=s=>document.querySelector(s),SIZE=10,COUNT=100;
let units=Array(COUNT).fill(null),selected=-1,turn="mafia",active=false,ended=false,ability="",winnerColor="white",forward={x:0,y:1},tapCount=0,tapTimer=0,hintTimer=0,turnNo=0,backupCooldown=0,history=[];
const defs={
 boss:{name:"Босс мафии",team:"mafia",move:"king",ability:"Пистолет · выстрел вперёд"},
 wife:{name:"Жена босса",team:"mafia",move:"queen",ability:"Подкрепление · 4 нажатия"},
 fixer:{name:"Помощник по отмыванию",team:"mafia",move:"rook",ability:"Выстрел / телепортация"},
 truck:{name:"Бронированный грузовик",vehicle:"armored",team:"mafia",move:"bishop",ability:"Пулемёт по прямой"},
 agent:{name:"Спецагент мафии",team:"mafia",move:"knight",ability:"Обмен местами"},
 thug:{name:"Боец мафии",team:"mafia",move:"pawn",ability:"Выстрел до 3 клеток"},
 commander:{name:"Командир полиции",team:"police",move:"king",ability:"Только обычный ход короля"},
 policeTruck:{name:"Броневик полиции с миниганом",vehicle:"police",team:"police",move:"queen",ability:"Миниган по прямой"},
 swat:{name:"Боец SWAT",team:"police",move:"bishop",ability:"Тактический выстрел по диагонали"},
 cityCop:{name:"Городской полицейский",team:"police",move:"knight",ability:"Задержание"},
 pistolCop:{name:"Полицейский с пистолетом",team:"police",move:"rook",ability:"Выстрел до 2 клеток"},
 officer:{name:"Полицейский",team:"police",move:"pawn",ability:"Обычный ход"}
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
 active=true;show();render();setCameraView("back");const intro=$("#futureIntro");if(intro){intro.classList.remove("hidden");setTimeout(()=>intro.classList.add("hidden"),3200)}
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

let scene3d=null,camera3d=null,renderer3d=null,raycaster3d=null,boardObjects=[],pieceObjects=[],selectedRing=null,resizeObserver3d=null,frame3d=0,orbit={theta:0,phi:1.02,radius:19};
const tileGroup=new Map();
function mat(color,roughness=.82,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
const roundedGeometryCache=new Map();
function roundedBoxGeometry(w,h,d){
 const key=[w,h,d].map(v=>Number(v.toFixed(4))).join("|");
 if(roundedGeometryCache.has(key))return roundedGeometryCache.get(key);
 const radius=Math.min(w,d)*.13,bevel=Math.min(w,h,d)*.12;
 const x=-w/2,z=-d/2,r=radius,shape=new THREE.Shape();
 shape.moveTo(x+r,z);shape.lineTo(x+w-r,z);shape.quadraticCurveTo(x+w,z,x+w,z+r);
 shape.lineTo(x+w,z+d-r);shape.quadraticCurveTo(x+w,z+d,x+w-r,z+d);
 shape.lineTo(x+r,z+d);shape.quadraticCurveTo(x,z+d,x,z+d-r);
 shape.lineTo(x,z+r);shape.quadraticCurveTo(x,z,x+r,z);
 const geometry=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.001,h-2*bevel),bevelEnabled:bevel>.001,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:5});
 geometry.translate(0,0,-h/2+bevel);geometry.rotateX(-Math.PI/2);geometry.computeVertexNormals();
 roundedGeometryCache.set(key,geometry);return geometry;
}
function box(parent,x,y,z,w,h,d,material,rx=0,ry=0,rz=0){const m=new THREE.Mesh(roundedBoxGeometry(w,h,d),material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cyl(parent,x,y,z,r1,r2,h,material,segments=8){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function sphere(parent,x,y,z,r,material){const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}

function buildHuman(role,team){
 const g=new THREE.Group(),police=team==="police";
 const skin=mat(0xe4b994),black=mat(0x171a1d),dark=mat(police?0x172b3c:0x242326),shirt=mat(police?0x24527a:0x292a2d),pants=mat(police?0x1b3045:0x17191d),gold=mat(0xd8b65f,.4,.4),silver=mat(0x9ca8aa,.35,.65),red=mat(0x8e2530),blue=mat(0x397ec2);
 const torso=role==="wife"?red:shirt;
 box(g,0,.78,0,.55,.62,.34,torso);
 box(g,-.16,.22,0,.18,.48,.22,pants);box(g,.16,.22,0,.18,.48,.22,pants);
 box(g,-.36,.79,0,.17,.48,.2,shirt,0,0,-.14);box(g,.36,.79,0,.17,.48,.2,shirt,0,0,.14);
 sphere(g,0,1.25,0,.225,skin);
 const face=mat(0x27201d);box(g,0,1.22,.205,.12,.035,.025,face);
 if(role==="boss"||role==="fixer"||role==="thug"){
   box(g,0,1.48,0,.55,.09,.48,black);box(g,0,1.4,-.01,.36,.1,.34,black);
   if(role==="boss"){box(g,0,1.0,.18,.075,.36,.035,gold);box(g,0,.91,.205,.22,.07,.03,gold)}
   if(role==="fixer"){box(g,0,1.43,0,.4,.1,.38,mat(0x4c555b));box(g,.18,.83,.18,.12,.22,.04,silver)}
   if(role==="thug"){box(g,0,1.4,0,.42,.12,.4,mat(0x4b4c4e));box(g,-.22,.95,.18,.12,.18,.04,black)}
 }
 if(role==="wife"){
   // Distinct silhouette, long coat and stylized hair/hat.
   box(g,0,.67,0,.68,.78,.39,red);box(g,0,1.47,-.07,.47,.12,.46,black);
   sphere(g,-.2,1.23,-.02,.16,black);sphere(g,.2,1.23,-.02,.16,black);
   box(g,0,.96,.21,.08,.28,.035,gold);cyl(g,0,.43,0,.25,.31,.2,red);
 }
 if(role==="commander"||role==="cityCop"||role==="pistolCop"||role==="swat"||role==="agent"){
   const helmet=role==="swat"||role==="agent"||role==="commander";
   if(helmet){sphere(g,0,1.43,0,.255,dark);box(g,0,1.43,.2,.4,.06,.12,black)}
   else{box(g,0,1.43,0,.45,.12,.42,mat(0x1a3551));box(g,0,1.49,.04,.3,.04,.28,blue)}
   box(g,.16,1.0,.178,.105,.12,.03,gold);
   if(role==="commander"){box(g,0,.78,.18,.28,.36,.035,blue);box(g,0,.83,.205,.09,.12,.025,gold)}
   if(role==="swat"||role==="agent"){box(g,0,.9,.2,.38,.3,.07,dark);box(g,-.22,.8,.2,.12,.2,.1,black);box(g,.22,.8,.2,.12,.2,.1,black)}
   if(role==="cityCop"){box(g,0,.82,.18,.32,.28,.04,blue);box(g,-.3,.52,.02,.1,.17,.12,silver)}
   if(role==="pistolCop"){box(g,0,.82,.18,.34,.3,.04,mat(0x263e53));box(g,.25,.55,.18,.1,.17,.1,black)}
 }
 // Each human role carries a visibly modeled weapon/tool where appropriate.
 if(["boss","fixer","thug","pistolCop","swat","agent"].includes(role)){
   const gun=mat(0x242a2e,.32,.6);box(g,.38,.78,.1,.1,.1,.42,gun,-.12,0,-.2);box(g,.38,.68,.12,.065,.17,.08,gun);
   if(role==="swat"||role==="agent")box(g,.35,.85,.1,.12,.12,.65,gun);
 }
 if(role==="commander"){const radio=mat(0x202c32);box(g,-.34,.9,.18,.13,.22,.08,radio);box(g,-.34,1.04,.18,.03,.12,.03,silver)}
 g.userData.bob=Math.random()*6.28;return g;
}
function buildVehicle(team){const g=new THREE.Group(),police=team==="police",body=mat(police?0x1d4e78:0x465247,.55,.22),glass=mat(0x8db5c4,.2,.35),black=mat(0x111820,.8),metal=mat(0x9ca8a7,.4,.65);
 box(g,0,.36,0,1.15,.42,1.75,body);box(g,0,.68,-.18,.92,.35,.82,body);box(g,0,.7,-.15,.78,.23,.68,glass);
 for(const x of [-.48,.48])for(const z of [-.55,.55]){const w=cyl(g,x,.22,z,.2,.2,.13,black,10);w.rotation.z=Math.PI/2;const hub=cyl(g,x*1.01,.22,z,.09,.09,.135,metal,8);hub.rotation.z=Math.PI/2}
 box(g,0,.92,.1,.42,.12,.5,metal);cyl(g,0,1.08,.1,.12,.12,.18,black,8);
 if(police){box(g,-.25,.9,-.15,.22,.08,.12,mat(0xd94747));box(g,.25,.9,-.15,.22,.08,.12,mat(0x367be0))}
 else{box(g,0,.93,-.2,.12,.16,.55,metal)}
 return g;
}
function createPiece(u){const d=defs[u.role],g=d.vehicle?buildVehicle(u.team):buildHuman(u.role,u.team);g.userData.role=u.role;g.userData.team=u.team;return g}
function addCity(){
 const ground=mat(0x252e31),roadA=mat(0x343b3e),roadB=mat(0x41494b),sidewalk=mat(0x858780),line=mat(0xd9d3b8),window=mat(0x8db4c4,.28,.25),buildingMats=[0x4a5961,0x606a6b,0x515e66,0x6a6259].map(c=>mat(c));
 box(scene3d,0,-.42,0,30,.4,30,ground);
 const curb=mat(0x9ba09a),edge=mat(0x333b3d);
 box(scene3d,0,-.24,0,10.55,.28,10.55,edge);
 box(scene3d,0,-.08,-5.18,10.7,.18,.28,curb);box(scene3d,0,-.08,5.18,10.7,.18,.28,curb);
 box(scene3d,-5.18,-.08,0,.28,.18,10.7,curb);box(scene3d,5.18,-.08,0,.28,.18,10.7,curb);

 for(let y=-5;y<5;y++)for(let x=-5;x<5;x++){const road=(x%4===0||y%4===0),m=new THREE.Mesh(roundedBoxGeometry(1.96,.08,1.96),road?((x+y)%2?roadA:roadB):sidewalk);m.position.set(x,-.18,y);m.receiveShadow=true;scene3d.add(m);boardObjects.push(m);if(road&&(x%4===0||y%4===0)){const stripe=new THREE.Mesh(roundedBoxGeometry(.07,.012,.48),line);stripe.position.set(x,-.125,y);scene3d.add(stripe)}}
 for(let i=0;i<14;i++){const angle=i/14*Math.PI*2,dist=10+Math.random()*2,x=Math.cos(angle)*dist,z=Math.sin(angle)*dist,h=3+Math.random()*7,w=1.6+Math.random()*2,d=1.6+Math.random()*2,b=box(scene3d,x,h/2-.2,z,w,h,d,buildingMats[i%buildingMats.length]);b.castShadow=true;for(let yy=1;yy<h-.6;yy+=1.15)for(let xx=-w/2+.35;xx<w/2-.2;xx+=.65){const win=new THREE.Mesh(roundedBoxGeometry(.28,.35,.025),window);win.position.set(x+xx,yy,z-d/2-.02);scene3d.add(win)}}
 for(let x=-5;x<=5;x+=5)for(let z=-5;z<=5;z+=5){cyl(scene3d,x,.8,z,.055,.07,1.8,mat(0x252b2d));box(scene3d,x,1.75,z,.45,.07,.18,mat(0xe6d69c))}
}
function ensure3d(){
 const root=$("#futureBoard");if(!root||!window.THREE)return false;if(renderer3d)return true;
 scene3d=new THREE.Scene();scene3d.background=new THREE.Color(0x9db2bc);scene3d.fog=new THREE.Fog(0x9db2bc,17,35);
 camera3d=new THREE.PerspectiveCamera(42,1,.1,100);raycaster3d=new THREE.Raycaster();
 renderer3d=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer3d.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer3d.shadowMap.enabled=true;renderer3d.shadowMap.type=THREE.PCFSoftShadowMap;renderer3d.outputEncoding=THREE.sRGBEncoding;renderer3d.domElement.className="future-canvas";renderer3d.domElement.setAttribute("aria-label","Интерактивная трёхмерная городская шахматная доска");root.replaceChildren(renderer3d.domElement);
 scene3d.add(new THREE.HemisphereLight(0xe5f2ff,0x39413c,1.25));const sun=new THREE.DirectionalLight(0xffedcf,2.1);sun.position.set(-7,13,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene3d.add(sun);addCity();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(10.2,10.2),mat(0x303638));floor.rotation.x=-Math.PI/2;floor.position.y=-.09;floor.receiveShadow=true;scene3d.add(floor);
 selectedRing=new THREE.Mesh(new THREE.RingGeometry(.34,.46,32),new THREE.MeshBasicMaterial({color:0xffd66e,side:THREE.DoubleSide}));selectedRing.rotation.x=-Math.PI/2;selectedRing.position.y=-.06;selectedRing.visible=false;scene3d.add(selectedRing);
 const resize=()=>{const w=root.clientWidth||600,h=root.clientHeight||460;renderer3d.setSize(w,h,false);camera3d.aspect=w/h;camera3d.updateProjectionMatrix();updateCamera()};resize();if(window.ResizeObserver){resizeObserver3d=new ResizeObserver(resize);resizeObserver3d.observe(root)}else window.addEventListener("resize",resize);
 const canvas=renderer3d.domElement;canvas.addEventListener("pointerup",e=>{const rect=canvas.getBoundingClientRect();const pt=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster3d.setFromCamera(pt,camera3d);const hits=raycaster3d.intersectObjects([...pieceObjects,...tileGroup.values()],true);let hit=hits[0]?.object;while(hit&&hit.userData.cell===undefined&&hit.parent)hit=hit.parent;if(hit&&Number.isInteger(hit.userData.cell))clickCell(hit.userData.cell)});
 updateCamera();animate3d();return true;
}
function updateCamera(){if(!camera3d)return;const aspect=Math.max(.35,camera3d.aspect||1),halfFov=THREE.MathUtils.degToRad(camera3d.fov/2),fitRadius=8.25/(Math.tan(halfFov)*Math.min(1,aspect)),distance=Math.max(orbit.radius,fitRadius);camera3d.position.set(Math.sin(orbit.theta)*Math.sin(orbit.phi)*distance,Math.cos(orbit.phi)*distance,Math.cos(orbit.theta)*Math.sin(orbit.phi)*distance);camera3d.lookAt(0,0,0)}\nfunction setCameraView(view){const ownAngle=Math.atan2(-forward.x,-forward.y);const presets={back:ownAngle,front:ownAngle+Math.PI,left:-Math.PI/2,right:Math.PI/2,top:ownAngle};if(view==="top"){orbit.theta=presets.top;orbit.phi=.035;orbit.radius=17}else{orbit.theta=presets[view]??ownAngle;orbit.phi=view==="back"||view==="front"?1.03:1.18;orbit.radius=19}updateCamera();document.querySelectorAll("[data-camera-view]").forEach(b=>b.classList.toggle("active",b.dataset.cameraView===view))}
function animate3d(){frame3d=requestAnimationFrame(animate3d);const t=performance.now()*.001;pieceObjects.forEach((o,i)=>{o.position.y=.02+Math.sin(t*2+o.userData.bob)*.018;o.rotation.y+=.001});if(renderer3d)renderer3d.render(scene3d,camera3d)}
function render3dPieces(){if(!ensure3d())return;for(const o of pieceObjects)scene3d.remove(o);pieceObjects=[];tileGroup.clear();for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const tile=new THREE.Mesh(roundedBoxGeometry(.94,.1,.94),mat((x+y)%2?0x42494a:0x666d68));tile.position.set(x-4.5,-.05,y-4.5);tile.userData.cell=idx(x,y);tile.receiveShadow=true;scene3d.add(tile);tileGroup.set(tile.uuid,tile)}
 units.forEach((u,i)=>{if(!u)return;const {x,y}=xy(i),piece=createPiece(u);piece.position.set(x-4.5,.02,y-4.5);piece.userData.cell=i;piece.userData.bob=Math.random()*6;scene3d.add(piece);pieceObjects.push(piece);piece.traverse(child=>{child.userData.cell=i})});
 if(selected>=0){const {x,y}=xy(selected);selectedRing.position.set(x-4.5,.015,y-4.5);selectedRing.visible=true}else selectedRing.visible=false;
}

function render(){render3dPieces();$("#futureTurn").textContent=turn==="mafia"?"Ход мафии":"Ход полиции";$("#futureMafiaCount").textContent=units.filter(u=>u?.team==="mafia").length;$("#futurePoliceCount").textContent=units.filter(u=>u?.team==="police").length;abilityButtons()}
function startFromCapture(e){const d=e.detail;if(!d||!d.board)return;build(d)}
document.addEventListener("DOMContentLoaded",()=>{
 const panel=document.createElement("section");panel.id="futureMode";panel.className="future-panel hidden";panel.innerHTML='<div class="future-header"><div><p class="future-kicker">НОВАЯ ЭПОХА · ГОРОДСКОЙ КОНФЛИКТ</p><h2>Сотни лет спустя</h2><p>Белые стали мафией. Чёрные стали полицией.</p></div><button id="futureBack" type="button">Вернуться к шахматам</button></div><div id="futureHint" class="future-hint" role="status" aria-live="polite"></div><div class="future-score"><span>Мафия: <b id="futureMafiaCount">0</b></span><span>Полиция: <b id="futurePoliceCount">0</b></span><b id="futureTurn">Ход мафии</b></div><div class="future-city"><div id="futureIntro" class="future-intro"><strong>СОТНИ ЛЕТ СПУСТЯ</strong><span>Шахматная война стала городской войной…</span></div><div id="futureViews" class="future-views" aria-label="Ракурс камеры"><button type="button" data-camera-view="left">Слева</button><button type="button" data-camera-view="back" class="active">Сзади</button><button type="button" data-camera-view="top">Сверху</button><button type="button" data-camera-view="front">Спереди</button><button type="button" data-camera-view="right">Справа</button></div><div id="futureBoard" class="future-board" aria-label="Трёхмерная городская шахматная доска"></div><p class="future-camera-help">Выбери один из пяти фиксированных ракурсов. Вращение камеры отключено.</p></div><div id="futureAbilities" class="future-abilities"></div><p id="futureStatus" class="future-status" aria-live="polite">Городская битва началась. Выбери фигуру.</p><div id="futureResult" class="future-result hidden"></div><p class="future-help">Выбери свою фигуру, затем клетку для хода. Особые способности появляются под полем. Королева мафии вызывает два броневика четырьмя быстрыми нажатиями. Командир полиции ходит только как обычный король.</p>';
 const game=document.querySelector(".game");if(game)game.after(panel);
 const tools=document.querySelector(".special-modes");if(tools){const b=document.createElement("button");b.id="futureToggle";b.type="button";b.textContent="Сотни лет спустя";b.title="Запустить режим «Сотни лет спустя» прямо сейчас";b.onclick=()=>{window.dispatchEvent(new CustomEvent("future-era-request"))};tools.append(b)}
 $("#futureBack").onclick=hide;$("#futureViews").addEventListener("click",e=>{const b=e.target.closest("[data-camera-view]");if(b)setCameraView(b.dataset.cameraView)});
});
window.addEventListener("chess-checkmate",startFromCapture);
})();