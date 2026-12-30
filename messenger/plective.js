/* Redser Plective Mode — experimental three-branch number system */
(function(){
 'use strict';
 const KEY='redser_app_prefs_v1';
 const getPrefs=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
 const savePrefs=p=>{try{localStorage.setItem(KEY,JSON.stringify({...getPrefs(),...p}))}catch(e){console.warn('Plective preferences:',e)}};
 let enabled=!!getPrefs().plective;
 const convertText=s=>String(s).replace(/(^|[^\w|])([+-]?\d+(?:[.,]\d+)?)(?![\w])/g,(m,lead,raw)=>lead+'|'+raw.replace(/^[+-]/,''));
 // Plective arithmetic uses branch values |n (n >= 0), not ordinary signed numbers.
 const PlectiveMath=Object.freeze({
  value:n=>'|'+String(Math.abs(Number(n))),
  add:(a,b)=>'|'+(Math.abs(Number(a))+Math.abs(Number(b))+1),
  multiply:(a,b)=>'|'+((Math.abs(Number(a))+1)*(Math.abs(Number(b))+1)-1),
  difference:(a,b)=>'|'+(Math.abs(Math.abs(Number(a))-Math.abs(Number(b)))+1),
  normalize:n=>'|'+String(Math.abs(Number(n)))
 });
 window.RedserPlectiveMath=PlectiveMath;
 function convertTree(root){
  if(!enabled||!root)return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){
   if(!node.nodeValue||!/\d/.test(node.nodeValue)||node.parentElement?.closest('script,style,textarea,input,button,.time,small'))continue;
   const next=convertText(node.nodeValue);if(next!==node.nodeValue)node.nodeValue=next;
  }
 }
 function updateToggle(){
  const b=document.getElementById('rsPlectiveToggle');if(!b)return;
  b.setAttribute('aria-pressed',String(enabled));b.textContent=enabled?'| Плекатив: включён':'| Плекатив: выключен';
  b.classList.toggle('on',enabled);document.body.classList.toggle('rs-plective-enabled',enabled);
 }
 function setEnabled(v){enabled=!!v;savePrefs({plective:enabled});updateToggle();if(enabled)document.querySelectorAll('.messages').forEach(convertTree)}
 function addStyles(){
  if(document.getElementById('rsPlectiveStyles'))return;
  const style=document.createElement('style');style.id='rsPlectiveStyles';
  style.textContent='#rsPlectiveToggle{position:fixed;right:12px;bottom:78px;z-index:90;border:1px solid #347b5d;background:#17251f;color:#b9f5d5;border-radius:13px;padding:9px 12px;font-weight:750;font-size:12px;box-shadow:0 6px 24px #0007}#rsPlectiveToggle.on{background:#15583b;border-color:#65d69b;color:#fff}body.rs-plective-enabled .bubble{outline:1px solid #2d825b55}.rs-plective-overlay{position:fixed;inset:0;z-index:2147483100;background:#030806dc;display:grid;place-items:center;padding:18px}.rs-plective-card{width:min(390px,100%);background:#14231c;border:1px solid #39815e;border-radius:20px;padding:20px;color:#edfff4;box-shadow:0 20px 70px #000a}.rs-plective-card h3{margin:0 0 7px;font-size:19px}.rs-plective-card p{margin:0 0 14px;color:#b3d8c2;font-size:13px}.rs-plective-actions{display:grid;gap:8px}.rs-plective-actions button{border:1px solid #39815e;border-radius:12px;padding:12px;background:#1d382a;color:#fff;font-weight:700;text-align:left}.rs-plective-actions button:last-child{background:#15583b}.rs-plective-actions button[data-choice="plective"]{background:linear-gradient(135deg,#17613f,#244b35);border:1px solid #8be0ad;box-shadow:inset 0 0 0 1px #8be0ad44}.rs-plective-actions button[data-choice="plective"]:focus-visible,.rs-plective-branches button:focus-visible{outline:3px solid #b9f5d5;outline-offset:2px}.rs-plective-branch-help{margin:8px 0 0;color:#d4eadb;font-size:12px;line-height:1.45}.rs-plective-branches{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.rs-plective-branches button{flex:1;min-width:85px;border:1px solid #39815e;border-radius:10px;padding:9px 6px;background:#1d382a;color:#eafff1;font-size:12px}.rs-plective-branches button.active{background:#26764d;border-color:#9af0bd}';
  document.head.append(style);
 }
 function addToggle(){
  if(document.getElementById('rsPlectiveToggle'))return;
  const b=document.createElement('button');b.id='rsPlectiveToggle';b.type='button';b.addEventListener('click',()=>setEnabled(!enabled));
  document.body.append(b);updateToggle();
 }
 function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
 function chooseIncoming(kind,name){
  return new Promise(resolve=>{
   document.getElementById('rsPlectiveIncoming')?.remove();
   const overlay=document.createElement('div');overlay.id='rsPlectiveIncoming';overlay.className='rs-plective-overlay';
   overlay.innerHTML='<section class="rs-plective-card" role="dialog" aria-modal="true" aria-labelledby="rsPlectiveIncomingTitle"><h3 id="rsPlectiveIncomingTitle">Входящий '+kind+'</h3><p>Звонит '+escapeHtml(name)+'. Выбери способ ответа.</p><div class="rs-plective-actions"><button type="button" data-choice="accept">☎ Обычный ответ</button>'+(enabled?'<button type="button" data-choice="plective">| Плекативный ответ</button><p class="rs-plective-branch-help">После ответа можно выбрать одну из трёх ветвей: согласие (+), спор (−) или третий путь (|).</p>':'')+'<button type="button" data-choice="reject">Отклонить</button></div></section>';
   overlay.addEventListener('click',e=>{const b=e.target.closest('button[data-choice]');if(!b)return;const value=b.dataset.choice;overlay.remove();resolve(value)});
   overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){overlay.remove();resolve('reject')}});
   document.body.append(overlay);overlay.querySelector('button[data-choice="accept"]')?.focus();
  });
 }
 function addCallBranches(){
  const card=document.querySelector('#redserCallModal .rs-call-card');if(!card||document.getElementById('rsPlectiveBranches'))return;
  const panel=document.createElement('div');panel.id='rsPlectiveBranches';panel.hidden=true;
  panel.innerHTML='<p style="margin:2px 0 0;color:#b3d8c2;font-size:12px">Выбери ветвь разговора:</p><div class="rs-plective-branches"><button type="button" data-branch="+" aria-pressed="false">+ Согласие</button><button type="button" data-branch="−" aria-pressed="false">− Спор</button><button type="button" data-branch="|" aria-pressed="false">| Третий путь</button></div><p class="rs-plective-branch-help" id="rsPlectiveBranchHelp" aria-live="polite">Ветвь ещё не выбрана. Выбери вариант, чтобы отметить тему разговора.</p>'
  panel.addEventListener('click',e=>{const b=e.target.closest('button[data-branch]');if(!b)return;panel.querySelectorAll('button[data-branch]').forEach(x=>{const selected=x===b;x.classList.toggle('active',selected);x.setAttribute('aria-pressed',String(selected))});const details={'+':['ветвь согласия','Сосредоточьтесь на общей точке и том, с чем оба согласны.'],'−':['ветвь спора','Обсудите различия во мнениях спокойно, по одному вопросу за раз.'],'|':['третий путь','Попробуйте найти новое решение, которое не сводится к согласию или спору.']};const [label,help]=details[b.dataset.branch];const status=document.getElementById('redserCallStatus');if(status)status.textContent='Плекативный звонок · '+label;const hint=document.getElementById('rsPlectiveBranchHelp');if(hint)hint.textContent=help;window.redserPlectiveSelectedBranch=b.dataset.branch;});
  card.insertBefore(panel,document.getElementById('redserHangup'));
 }
 window.redserChooseIncomingCall=chooseIncoming;window.redserPlectiveCallActive=false;
 const callModal=document.getElementById('redserCallModal');
 if(callModal){addCallBranches();new MutationObserver(()=>{const panel=document.getElementById('rsPlectiveBranches');if(panel)panel.hidden=!window.redserPlectiveCallActive||callModal.hidden;if(callModal.hidden)window.redserPlectiveCallActive=false}).observe(callModal,{attributes:true,attributeFilter:['hidden']})}
 document.addEventListener('submit',e=>{if(!enabled||e.target?.id!=='composer')return;const input=document.getElementById('messageInput');if(input)input.value=convertText(input.value)},true);
 const observer=new MutationObserver(records=>{if(!enabled)return;for(const record of records){if(record.type==='characterData')convertTree(record.target.parentElement);else record.addedNodes.forEach(n=>{if(n.nodeType===Node.TEXT_NODE)convertTree(n.parentElement);else if(n.nodeType===Node.ELEMENT_NODE)convertTree(n)})}});
 const start=()=>{addStyles();addCallBranches();const messages=document.getElementById('messages');if(messages){convertTree(messages);observer.observe(messages,{childList:true,subtree:true,characterData:true})}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();