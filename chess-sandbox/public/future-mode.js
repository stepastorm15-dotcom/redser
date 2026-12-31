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

let scene3d=null,camera3d=null,renderer3d=null,raycaster3d=null,boardObjects=[],pieceObjects=[],selectedRing=null,resizeObserver3d=null,frame3d=0,orbit={theta:0.72,phi:0.88,radius:19},drag3d=null;
const tileGroup=new Map();
function mat(color,roughness=.82,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function box(parent,x,y,z,w,h,d,material,rx=0,ry=0,rz=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cyl(parent,x,y,z,r1,r2,h,material,segments=8){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function sphere(parent,x,y,z,r,material){const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function buildHuman(role,team){
 const g=new THREE.Group(),police=team==="police",skin=mat(0xe4b994),dark=mat(police?0x182b3c:0x17191c),shirt=mat(police?0x285783:0x20242a),pants=mat(police?0x182d42:0x17191d),gold=mat(0xd7ae5e,.45,.45),badge=mat(0xe6d7a4,.35,.3);
 // Chunky stylized low-poly body with readable uniform silhouette.
 box(g,0,.78,0,.52,.62,.3,shirt);box(g,0,.39,0,.22,.2,.24,dark);
 box(g,-.16,.22,0,.17,.42,.19,pants);box(g,.16,.22,0,.17,.42,.19,pants);
 box(g,-.34,.78,0,.16,.48,.18,shirt,0,0,-.12);box(g,.34,.78,0,.16,.48,.18,shirt,0,0,.12);
 sphere(g,0,1.25,0,.22,skin);
 if(police){box(g,0,1.43,0,.42,.11,.4,mat(0x244d72));box(g,0,1.49,.02,.28,.05,.27,mat(0x152f4b));box(g,.12,1.02,.16,.09,.11,.025,badge)}
 else{box(g,0,1.48,0,.52,.07,.5,mat(0x101214));box(g,0,1.39,-.02,.36,.08,.36,mat(0x17191c));box(g,0,.94,.157,.075,.32,.025,gold)}
 if(role==="boss"){box(g,0,1.54,0,.58,.07,.54,mat(0x0b0d10));box(g,0,1.12,.17,.07,.2,.025,gold)}
 if(role==="wife"){box(g,0,.75,0,.58,.66,.34,mat(0x651e30));cyl(g,0,.43,0,.25,.3,.22,mat(0x651e30));sphere(g,0,1.27,0,.22,skin);box(g,0,1.47,0,.45,.08,.43,mat(0x23151b))}
 if(role==="swat"||role==="agent"){box(g,0,1.42,0,.47,.16,.45,mat(0x172b32));box(g,0,.88,.17,.36,.28,.035,mat(0x344c50))}
 if(role==="commander"){box(g,0,1.47,0,.46,.12,.43,mat(0x102d50));box(g,.14,1.02,.17,.1,.1,.025,gold)}
 // Small sidearm / rifle silhouette.
 if(["boss","fixer","pistolCop","swat","agent"].includes(role)){const gun=mat(0x262b30,.35,.55);box(g,.34,.78,.08,.1,.09,.38,gun,-.15,0,-.25);box(g,.34,.7,.08,.055,.16,.07,gun)}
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
 for(let y=-5;y<5;y++)for(let x=-5;x<5;x++){const road=(x%4===0||y%4===0),m=new THREE.Mesh(new THREE.BoxGeometry(1.96,.08,1.96),road?((x+y)%2?roadA:roadB):sidewalk);m.position.set(x,-.18,y);m.receiveShadow=true;scene3d.add(m);boardObjects.push(m);if(road&&(x%4===0||y%4===0)){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.07,.012,.48),line);stripe.position.set(x,-.125,y);scene3d.add(stripe)}}
 for(let i=0;i<14;i++){const angle=i/14*Math.PI*2,dist=10+Math.random()*2,x=Math.cos(angle)*dist,z=Math.sin(angle)*dist,h=3+Math.random()*7,w=1.6+Math.random()*2,d=1.6+Math.random()*2,b=box(scene3d,x,h/2-.2,z,w,h,d,buildingMats[i%buildingMats.length]);b.castShadow=true;for(let yy=1;yy<h-.6;yy+=1.15)for(let xx=-w/2+.35;xx<w/2-.2;xx+=.65){const win=new THREE.Mesh(new THREE.BoxGeometry(.28,.35,.025),window);win.position.set(x+xx,yy,z-d/2-.02);scene3d.add(win)}}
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
 const resize=()=>{const w=root.clientWidth||600,h=root.clientHeight||460;renderer3d.setSize(w,h,false);camera3d.aspect=w/h;camera3d.updateProjectionMatrix()};resize();if(window.ResizeObserver){resizeObserver3d=new ResizeObserver(resize);resizeObserver3d.observe(root)}else window.addEventListener("resize",resize);
 const canvas=renderer3d.domElement;canvas.addEventListener("pointerdown",e=>{drag3d={x:e.clientX,y:e.clientY,moved:false,theta:orbit.theta,phi:orbit.phi};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener("pointermove",e=>{if(!drag3d)return;const dx=e.clientX-drag3d.x,dy=e.clientY-drag3d.y;if(Math.abs(dx)+Math.abs(dy)>4)drag3d.moved=true;if(drag3d.moved){orbit.theta=drag3d.theta-dx*.006;orbit.phi=Math.max(.35,Math.min(1.38,drag3d.phi+dy*.004));updateCamera()}});canvas.addEventListener("pointerup",e=>{if(drag3d&&!drag3d.moved){const rect=canvas.getBoundingClientRect();const pt=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster3d.setFromCamera(pt,camera3d);const hits=raycaster3d.intersectObjects([...pieceObjects.map(o=>o.children).flat(),...tileGroup.values()],true);let hit=hits[0]?.object;while(hit&&hit.userData.cell===undefined&&hit.parent)hit=hit.parent;if(hit&&Number.isInteger(hit.userData.cell))clickCell(hit.userData.cell)}drag3d=null});canvas.addEventListener("wheel",e=>{e.preventDefault();orbit.radius=Math.max(12,Math.min(27,orbit.radius+e.deltaY*.012));updateCamera()},{passive:false});
 updateCamera();animate3d();return true;
}
function updateCamera(){if(!camera3d)return;camera3d.position.set(Math.sin(orbit.theta)*Math.sin(orbit.phi)*orbit.radius,Math.cos(orbit.phi)*orbit.radius,Math.cos(orbit.theta)*Math.sin(orbit.phi)*orbit.radius);camera3d.lookAt(0,0,0)}
function animate3d(){frame3d=requestAnimationFrame(animate3d);const t=performance.now()*.001;pieceObjects.forEach((o,i)=>{o.position.y=.02+Math.sin(t*2+o.userData.bob)*.018;o.rotation.y+=.001});if(renderer3d)renderer3d.render(scene3d,camera3d)}
function render3dPieces(){if(!ensure3d())return;for(const o of pieceObjects)scene3d.remove(o);pieceObjects=[];tileGroup.clear();for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const tile=new THREE.Mesh(new THREE.BoxGeometry(.94,.1,.94),mat((x+y)%2?0x42494a:0x666d68));tile.position.set(x-4.5,-.05,y-4.5);tile.userData.cell=idx(x,y);tile.receiveShadow=true;scene3d.add(tile);tileGroup.set(tile.uuid,tile)}
 units.forEach((u,i)=>{if(!u)return;const {x,y}=xy(i),piece=createPiece(u);piece.position.set(x-4.5,.02,y-4.5);piece.userData.cell=i;piece.userData.bob=Math.random()*6;scene3d.add(piece);pieceObjects.push(piece);piece.traverse(child=>{child.userData.cell=i})});
 if(selected>=0){const {x,y}=xy(selected);selectedRing.position.set(x-4.5,.015,y-4.5);selectedRing.visible=true}else selectedRing.visible=false;
}

function render(){render3dPieces();$("#futureTurn").textContent=turn==="mafia"?"Ход мафии":"Ход полиции";$("#futureMafiaCount").textContent=units.filter(u=>u?.team==="mafia").length;$("#futurePoliceCount").textContent=units.filter(u=>u?.team==="police").length;abilityButtons()}
function startFromCapture(e){const d=e.detail;if(!d||!d.board)return;build(d)}
document.addEventListener("DOMContentLoaded",()=>{
 const panel=document.createElement("section");panel.id="futureMode";panel.className="future-panel hidden";panel.innerHTML='<div class="future-header"><div><p class="future-kicker">НОВАЯ ЭПОХА · ГОРОДСКОЙ КОНФЛИКТ</p><h2>Сотни лет спустя</h2><p>Победители стали мафией. Проигравшие — полицией.</p></div><button id="futureBack" type="button">Вернуться к шахматам</button></div><div id="futureHint" class="future-hint" role="status" aria-live="polite"></div><div class="future-score"><span>Мафия: <b id="futureMafiaCount">0</b></span><span>Полиция: <b id="futurePoliceCount">0</b></span><b id="futureTurn">Ход мафии</b></div><div class="future-city"><div id="futureIntro" class="future-intro"><strong>СОТНИ ЛЕТ СПУСТЯ</strong><span>Шахматная война стала городской войной…</span></div><div id="futureBoard" class="future-board" aria-label="Трёхмерная городская шахматная доска"></div><p class="future-camera-help">Перетаскивай поле, чтобы осмотреть город · колесо или щипок — приблизить</p></div><div id="futureAbilities" class="future-abilities"></div><p id="futureStatus" class="future-status" aria-live="polite">Ожидание окончания шахматной партии…</p><div id="futureResult" class="future-result hidden"></div><p class="future-help">Выбери свою фигуру, затем клетку для хода. Особые способности появляются под полем. Королева мафии вызывает два броневика четырьмя быстрыми нажатиями. Командир полиции ходит только как обычный король.</p>';
 const game=document.querySelector(".game");if(game)game.after(panel);
 const tools=document.querySelector(".special-modes");if(tools){const b=document.createElement("button");b.id="futureToggle";b.type="button";b.textContent="Сотни лет спустя";b.title="Режим автоматически начинается после взятия короля";b.onclick=()=>{if(active)show();else $("#status").textContent="Этот режим начнётся автоматически, когда в партии будет взят король."};tools.append(b)}
 $("#futureBack").onclick=hide;
});
window.addEventListener("chess-king-captured",startFromCapture);
})();