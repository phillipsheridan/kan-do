const $=i=>document.getElementById(i),uid=()=>Math.random().toString(36).slice(2,10);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const PRI=['None','Low','Medium','High','Urgent'],COL=['#2f7de1','#12a06a','#b04fd0','#d99a00','#e0427a','#0c9bb0','#7a6cf0','#8a8f98'];
const NAMES=['Blue','Green','Purple','Yellow','Pink','Teal','Indigo','Grey'];
const board=$('board'),menu=$('menu');
let S,undo=[],sel=null,drafts={},editing=null,menuFor=null,tt;
// Saves go out one at a time; if several changes pile up, only the newest is written
let saving=false,dirty=false;
const save=async()=>{dirty=true;if(saving)return;saving=true;
 while(dirty){dirty=false;let e;try{e=(await kando.save(S)).error}catch(x){e="Couldn't save: "+x.message}
  $('warn').hidden=!e;if(e)$('warn').firstElementChild.textContent=e+' Your latest changes are not on disk yet.'}
 saving=false};
const change=(fn,msg,draw=true)=>{undo.push(JSON.stringify(S));if(undo.length>50)undo.shift();fn();save();if(draw)render();if(msg)toast(msg,true)};
const doUndo=()=>{if(!undo.length)return;S=JSON.parse(undo.pop());save();closeMenu();render();toast('Undone')};
const toast=(m,u)=>{const t=$('toast');t.hidden=false;t.firstElementChild.textContent=m;t.lastElementChild.hidden=!u;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,u?7000:2500)};
const find=id=>{for(const l of S.lanes){const i=l.cards.findIndex(c=>c.id===id);if(i>=0)return{l,i,c:l.cards[i]}}};
const shown=c=>{const q=$('q').value.trim().toLowerCase(),f=$('f').value;
 return(!q||(c.title+' '+c.notes+' '+S.labels.filter(l=>c.labels.includes(l.id)).map(l=>l.name).join(' ')).toLowerCase().includes(q))&&(!f||(f[0]==='p'?c.pri===+f.slice(1):c.labels.includes(f.slice(1))))};
const bars=p=>`<svg width="13" height="12" viewBox="0 0 13 12" aria-hidden="true">${[0,1,2].map(i=>`<rect x="${i*5}" y="${8-i*4}" width="3" height="${4+i*4}" rx="1" fill="currentColor" opacity="${i<p?1:.25}"/>`).join('')}</svg>`;
const DOTS='<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><circle cx="3" cy="9" r="1.7"/><circle cx="9" cy="9" r="1.7"/><circle cx="15" cy="9" r="1.7"/></svg>';
const PEN='<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2.5 15.5l.8-3.6L12.4 2.8l2.8 2.8-9.1 9.1zM10.4 4.8l2.8 2.8"/></svg>';
const cardHTML=c=>{const tags=(c.pri?`<span class="pri p${c.pri}">${c.pri<4?bars(c.pri):''}${PRI[c.pri]}</span>`:'')+S.labels.filter(l=>c.labels.includes(l.id)).map(l=>`<span class="tag" style="--c:${l.color}">${esc(l.name)}</span>`).join('');
 return`<div class="card${c.id===sel?' sel':''}" data-id="${esc(c.id)}" tabindex="0" role="group" aria-label="${esc(c.title)}"><b>${esc(c.title)}</b>${c.notes?`<p>${esc(c.notes)}</p>`:''}${tags?`<div class="tags">${tags}</div>`:''}${c.id===sel?`<button class="ico edit" aria-label="Edit task">${PEN}</button>`:''}</div>`};
function render(){
 const a=document.activeElement,fc=a?.closest?.('.card')?.dataset.id,fi=board.contains(a)&&a.id,pos={};
 board.querySelectorAll('.lane').forEach(l=>pos[l.dataset.id]=l.querySelector('.list').scrollTop);
 const f=$('f'),fv=f.value;
 f.innerHTML='<option value="">All tasks</option><optgroup label="Priority">'+[4,3,2,1,0].map(p=>`<option value="p${p}">${p?PRI[p]:'No priority'}</option>`).join('')+'</optgroup>'+(S.labels.length?'<optgroup label="Label">'+S.labels.map(l=>`<option value="l${esc(l.id)}">${esc(l.name)}</option>`).join('')+'</optgroup>':'');
 f.value=fv;if(f.selectedIndex<0)f.value='';
 const on=$('q').value.trim()||f.value;
 board.innerHTML=S.lanes.map(l=>{const v=l.cards.filter(shown),i=esc(l.id);
  return`<section class="lane${l.color?' tint':''}"${l.color?` style="--lc:${l.color}"`:''} data-id="${i}"><div class="top"><input id="n-${i}" class="name" value="${esc(l.name)}" aria-label="Lane name" maxlength="60"><span>${on?v.length+'/':''}${l.cards.length}</span><button class="ico more" aria-label="Options for ${esc(l.name)}">${DOTS}</button></div><div class="list">${v.map(cardHTML).join('')||`<p class="empty">${on?'No matching tasks':'Nothing here yet'}</p>`}</div><form class="add"><input id="d-${i}" placeholder="Add a task" aria-label="Add a task to ${esc(l.name)}" value="${esc(drafts[l.id])}" maxlength="300" enterkeyhint="done" autocomplete="off"></form></section>`}).join('')||'<p class="empty">No lanes yet. Add one to get started.</p>';
 board.querySelectorAll('.lane').forEach(l=>l.querySelector('.list').scrollTop=pos[l.dataset.id]||0);
 if(fi)$(fi)?.focus({preventScroll:true});else if(fc)board.querySelector(`.card[data-id="${CSS.escape(fc)}"]`)?.focus({preventScroll:true});
}
// Editing
const openEdit=(id,t,n)=>{const r=find(id);if(!r)return;closeMenu();editing=id;$('et').value=t??r.c.title;$('en').value=n??r.c.notes;$('ed').showModal()};
$('edf').onsubmit=e=>{e.preventDefault();const t=$('et').value.trim(),n=$('en').value.trim(),r=find(editing);if(!t)return;if(r&&(t!==r.c.title||n!==r.c.notes))change(()=>{r.c.title=t;r.c.notes=n});$('ed').close()};
$('ecancel').onclick=()=>$('ed').close();
$('ed').onclose=()=>{const id=editing;editing=null;board.querySelector(`.card[data-id="${CSS.escape(id||'')}"]`)?.focus()};
// Menus
const closeMenu=()=>{menu.hidden=true;menuFor=null};
const place=(x,y)=>{menu.hidden=false;const r=menu.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+'px';menu.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px'};
const cardMenu=()=>{const r=find(menuFor.id);if(!r)return closeMenu();
 menu.innerHTML=`<h2>Priority</h2><div class="seg">${PRI.map((p,i)=>`<button data-pri="${i}" aria-pressed="${r.c.pri===i}">${p}</button>`).join('')}</div><h2>Labels</h2>${S.labels.length?`<div class="labs">${S.labels.map(l=>`<button data-lab="${esc(l.id)}" style="--c:${l.color}" aria-pressed="${r.c.labels.includes(l.id)}">${esc(l.name)}</button>`).join('')}</div>`:''}<form class="row"><input id="newlab" class="grow" placeholder="New label" aria-label="New label" maxlength="30" autocomplete="off"><button>Add</button></form><h2>Move to lane</h2><div class="row"><select id="mv" class="grow" aria-label="Move to lane">${S.lanes.map(l=>`<option value="${esc(l.id)}"${l===r.l?' selected':''}>${esc(l.name)}</option>`).join('')}</select><button data-do="del">Delete task</button></div>`;if(!menu.hidden)place(menu.offsetLeft,menu.offsetTop)};
const laneMenu=()=>{const i=S.lanes.findIndex(l=>l.id===menuFor.id);const cur=S.lanes[i].color;menu.innerHTML=`<h2>Lane color</h2><div class="sws"><button class="none" data-col="" aria-pressed="${!cur}">None</button>${COL.map((c,k)=>`<button data-col="${c}" style="--c:${c}" aria-label="${NAMES[k]}" title="${NAMES[k]}" aria-pressed="${c===cur}"></button>`).join('')}</div><label class="custom">Custom color<input type="color" id="lcol" value="${cur||COL[0]}"></label><hr><button data-do="left"${i?'':' disabled'}>Move left</button><button data-do="right"${i<S.lanes.length-1?'':' disabled'}>Move right</button><button data-do="dellane">Delete lane</button>`};
const setColor=(id,c)=>{change(()=>S.lanes.find(l=>l.id===id).color=c);laneMenu()};
const openCard=(id,x,y)=>{menuFor={id};cardMenu();place(x,y);menu.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})};
menu.onclick=e=>{const b=e.target.closest('button');if(!b||!menuFor)return;const id=menuFor.id,r=find(id),d=b.dataset;
 if(d.do==='addlane')addLane();
 else if(d.col!=null){setColor(id,d.col||null);menu.querySelector(`[data-col="${d.col}"]`).focus()}
 else if(d.pri!=null){change(()=>r.c.pri=+d.pri);cardMenu();menu.querySelector(`[data-pri="${d.pri}"]`).focus()}
 else if(d.lab!=null){change(()=>{const a=r.c.labels,i=a.indexOf(d.lab);i<0?a.push(d.lab):a.splice(i,1)});cardMenu();menu.querySelector(`[data-lab="${CSS.escape(d.lab)}"]`).focus()}
 else if(d.do==='del'){closeMenu();change(()=>r.l.cards.splice(r.i,1),'Task deleted')}
 else if(d.do){const i=S.lanes.findIndex(l=>l.id===id);closeMenu();
  if(d.do==='dellane'){const n=S.lanes[i].cards.length;change(()=>S.lanes.splice(i,1),n?`Lane and ${n} task${n>1?'s':''} deleted`:'Lane deleted')}
  else change(()=>{const [l]=S.lanes.splice(i,1);S.lanes.splice(i+(d.do==='left'?-1:1),0,l)})}
};
menu.onsubmit=e=>{e.preventDefault();const n=$('newlab').value.trim(),r=find(menuFor.id);if(!n)return;
 change(()=>{let l=S.labels.find(l=>l.name.toLowerCase()===n.toLowerCase());if(!l)S.labels.push(l={id:uid(),name:n,color:COL.find(c=>!S.labels.some(l=>l.color===c))||COL[S.labels.length%8]});if(!r.c.labels.includes(l.id))r.c.labels.push(l.id)});cardMenu();$('newlab').focus()};
menu.onchange=e=>{if(e.target.id==='lcol')return setColor(menuFor.id,e.target.value);if(e.target.id!=='mv')return;const r=find(menuFor.id),to=S.lanes.find(l=>l.id===e.target.value);closeMenu();change(()=>{r.l.cards.splice(r.i,1);to.cards.push(r.c)},'Moved to '+to.name)};
// Board: click to select, pencil to edit
let P=null,eat=false,raf=0;
board.addEventListener('click',e=>{
 if(eat){eat=false;e.preventDefault();return}
 if(e.target.matches('.name')&&e.target!==document.activeElement){e.target.focus();e.target.select()}
 const c=e.target.closest('.card'),m=e.target.closest('.more');
 if(e.target.closest('.edit'))openEdit(c.dataset.id);
 else if(c){sel=sel===c.dataset.id?null:c.dataset.id;c.focus({preventScroll:true});render()}
 else if(m){const r=m.getBoundingClientRect();menuFor={id:m.closest('.lane').dataset.id};laneMenu();place(r.left,r.bottom+4)}
 else if(sel&&!e.target.closest('input')){sel=null;render()}
});
// A lane name takes focus on click rather than on press, so pressing and moving drags the lane
board.addEventListener('mousedown',e=>{if(e.target.matches('.name')&&e.target!==document.activeElement)e.preventDefault()});
board.addEventListener('keydown',e=>{if(e.target.matches('.card')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();sel===e.target.dataset.id?openEdit(sel):(sel=e.target.dataset.id,render())}
 if(e.target.matches('.name')&&e.key==='Enter')e.target.blur()});
board.addEventListener('contextmenu',e=>{const c=e.target.closest('.card');if(!c)return;e.preventDefault();if(P?.touch||P?.on||eat)return;
 const r=c.getBoundingClientRect();openCard(c.dataset.id,e.clientX||r.left+20,e.clientY||r.top+20)});
// Right-click on empty space, around the lanes or in the header
document.addEventListener('contextmenu',e=>{if(!S||P?.on||!e.target.closest('#board,header')||e.target.closest('.lane,input,select,button'))return;
 e.preventDefault();menuFor={};menu.innerHTML='<button data-do="addlane">New lane</button>';place(e.clientX,e.clientY);menu.firstElementChild.focus({preventScroll:true})});
board.addEventListener('submit',e=>{e.preventDefault();const id=e.target.closest('.lane').dataset.id,i=e.target.firstElementChild,t=i.value.trim();if(!t)return;
 delete drafts[id];i.value='';$('q').value='';$('f').value='';change(()=>S.lanes.find(l=>l.id===id).cards.push({id:uid(),title:t,notes:'',pri:0,labels:[]}));
 const L=$('d-'+id).closest('.lane').querySelector('.list');L.scrollTop=L.scrollHeight});
board.addEventListener('input',e=>{if(e.target.closest('.add'))drafts[e.target.closest('.lane').dataset.id]=e.target.value});
board.addEventListener('change',e=>{if(!e.target.matches('.name'))return;const l=S.lanes.find(l=>l.id===e.target.closest('.lane').dataset.id),n=e.target.value.trim();if(n&&n!==l.name){const o=l.name;
 // No redraw: this fires as the mouse goes down elsewhere, and replacing the cards would break that click or drag
 change(()=>l.name=n,`Renamed ${o}`,false)}else e.target.value=l.name});
// Drag: mouse moves start it at once; on touch, hold to lift, then move to drag or let go for the menu
const lift=()=>{const r=P.el.getBoundingClientRect();P.on=true;P.dx=P.x0-r.left;P.dy=P.y0-r.top;P.g=P.el.cloneNode(true);P.g.className=P.lane?P.el.className+' ghost':'card ghost';P.g.removeAttribute('data-id');P.g.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));P.g.style.width=r.width+'px';if(P.lane){P.g.style.height=r.height+'px';document.activeElement?.blur()}document.body.append(P.g);if(P.lane)P.g.querySelector('.list').scrollTop=P.el.querySelector('.list').scrollTop;P.el.classList.remove('lift');P.el.classList.add('hole');document.body.classList.add('dragging');closeMenu();raf=requestAnimationFrame(tick)};
// Moving a lane in the page resets its scroll position, so put that back
const overLane=()=>{const n=[...board.querySelectorAll('.lane')].filter(l=>l!==P.el).find(l=>{const r=l.getBoundingClientRect();return P.x<r.left+r.width/2})||null;
 if(P.el.nextElementSibling===n)return;const list=P.el.querySelector('.list'),s=list.scrollTop;board.insertBefore(P.el,n);list.scrollTop=s};
const over=()=>{P.g.style.left=P.x-P.dx+'px';P.g.style.top=P.y-P.dy+'px';
 if(P.lane)return overLane();
 const L=[...board.querySelectorAll('.lane')].find(l=>{const r=l.getBoundingClientRect();return P.x>=r.left-6&&P.x<=r.right+6});
 board.querySelectorAll('.over').forEach(l=>l!==L&&l.classList.remove('over'));if(!L)return;L.classList.add('over');
 const list=L.querySelector('.list'),n=[...list.querySelectorAll('.card')].filter(c=>c!==P.el).find(c=>{const r=c.getBoundingClientRect();return P.y<r.top+r.height/2})||null;
 if(P.el.parentNode!==list||(P.el.nextElementSibling!==n&&!(n===null&&P.el===list.lastElementChild)))list.insertBefore(P.el,n)};
const tick=()=>{if(!P?.on)return;const b=board.getBoundingClientRect(),z=50;
 if(P.x<b.left+z)board.scrollLeft-=9;else if(P.x>b.right-z)board.scrollLeft+=9;
 const l=P.el.closest('.list'),r=l?.getBoundingClientRect();if(!l);else if(P.y<r.top+36)l.scrollTop-=7;else if(P.y>r.bottom-36)l.scrollTop+=7;
 over();raf=requestAnimationFrame(tick)};
const end=drop=>{if(!P)return;clearTimeout(P.t);cancelAnimationFrame(raf);const p=P;P=null;p.el.classList.remove('lift');document.body.classList.remove('dragging');
 if(p.on){p.g.remove();if(drop&&p.lane){eat=true;setTimeout(()=>eat=false,350);const ids=[...board.querySelectorAll('.lane')].map(l=>l.dataset.id);
   if(S.lanes.every((l,i)=>l.id===ids[i]))render();else change(()=>S.lanes.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)))}
  else if(drop){eat=true;setTimeout(()=>eat=false,350);const id=p.el.dataset.id,to=p.el.closest('.lane').dataset.id;let n=p.el.nextElementSibling;while(n&&!n.matches('.card'))n=n.nextElementSibling;
   const r=find(id),T=S.lanes.find(l=>l.id===to),nid=n?.dataset.id;
   const next=r.l.cards.slice(r.i+1).find(shown)?.id;
   if(r.l===T&&nid===next)render();else change(()=>{r.l.cards.splice(r.i,1);const i=nid?T.cards.findIndex(c=>c.id===nid):T.cards.length;T.cards.splice(i,0,r.c)})}
  else render()}
 else if(p.armed&&drop&&!p.lane){eat=true;setTimeout(()=>eat=false,350);openCard(p.el.dataset.id,p.x,p.y)}};
document.addEventListener('pointerdown',e=>{eat=false;if(!menu.hidden&&!menu.contains(e.target))closeMenu();
 const top=e.target.closest?.('#board .top'),c=top?top.parentNode:e.target.closest?.('#board .card');if(!c||P||e.button||e.target.closest('button'))return;
 if(top&&e.target===document.activeElement)return; // renaming: let the mouse select text
 P={el:c,lane:!!top,id:e.pointerId,touch:e.pointerType!=='mouse',x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY};
 if(P.touch)P.t=setTimeout(()=>{if(P){P.armed=true;P.el.classList.add('lift');navigator.vibrate?.(12)}},320)});
document.addEventListener('pointermove',e=>{if(!P||e.pointerId!==P.id)return;P.x=e.clientX;P.y=e.clientY;if(P.on)return;
 const d=Math.hypot(P.x-P.x0,P.y-P.y0);if(P.touch&&!P.armed){if(d>10)end(false)}else if(d>(P.touch?8:5))lift()});
document.addEventListener('pointerup',e=>{if(P?.id===e.pointerId)end(true)});
document.addEventListener('pointercancel',e=>{if(P?.id===e.pointerId)end(false)});
document.addEventListener('touchmove',e=>{if(P?.armed&&e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('touchend',e=>{if(eat&&e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(P)end(false);closeMenu()}
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&S&&!e.target.closest('input,textarea,dialog')){e.preventDefault();doUndo()}});
// Header
$('q').oninput=$('f').onchange=()=>render();
const addLane=()=>{closeMenu();const id=uid();change(()=>S.lanes.push({id,name:'New lane',color:null,cards:[]}));board.scrollLeft=board.scrollWidth;$('n-'+id).focus();$('n-'+id).select()};
$('addLane').onclick=addLane;
$('toast').lastElementChild.onclick=doUndo;
// Labels and storage
const labs=()=>{$('lablist').innerHTML=S.labels.map(l=>`<div class="row" data-id="${esc(l.id)}"><span class="sw" style="--c:${l.color}"></span><input class="grow" value="${esc(l.name)}" aria-label="Label name" maxlength="30"><button>Delete</button></div>`).join('')||'<p>No labels yet. Right-click or long-press a task to create one.</p>'};
$('opts').onclick=()=>{labs();$('moveerr').textContent='';$('od').showModal()};
$('odone').onclick=()=>$('od').close();
$('lablist').onchange=e=>{const l=S.labels.find(l=>l.id===e.target.parentNode.dataset.id),n=e.target.value.trim();if(n)change(()=>l.name=n);else e.target.value=l.name};
$('lablist').onclick=e=>{if(!e.target.matches('button'))return;const id=e.target.parentNode.dataset.id;change(()=>{S.labels=S.labels.filter(l=>l.id!==id);S.lanes.forEach(l=>l.cards.forEach(c=>c.labels=c.labels.filter(x=>x!==id)))},'Label deleted');labs()};
$('reveal').onclick=()=>kando.reveal();
$('retry').onclick=save;
$('move').onclick=async()=>{const r=await kando.choose(S);if(!r)return;if(r.error)return void($('moveerr').textContent=r.error);
 $('od').close();show(r);toast(r.existed?'Opened the board in that folder':'Board copied to the new folder')};
// Start: open the remembered board, or ask where to keep one
const show=r=>{S=r.board;undo=[];sel=null;drafts={};closeMenu();$('where').textContent=r.folder;$('warn').hidden=true;$('setup').hidden=true;render()};
const begin=r=>{if(!r)return;if(r.board)return show(r);
 $('setpath').textContent=r.suggested;$('seterr').textContent=r.error||'';$('seterr').hidden=!r.error;$('setup').hidden=false;$('setuse').focus()};
$('setuse').onclick=async()=>begin(await kando.useSuggested());
$('setchoose').onclick=async()=>begin(await kando.choose());
kando.init().then(begin);
