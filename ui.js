/* interfaccia: HUD, menu, inventario, abilità, missioni, negozi */
'use strict';
/* icone: pacchetto Raven Fantasy dove esiste, pixel art generata per arco, bastone e armature */
const ICON={};
function pix(rows,col){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');rows.forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch==='.')return;x.fillStyle=ch==='#'?col:ch==='o'?'#20182c':ch==='w'?'#8a5a34':'#fff';x.fillRect(i*2,j*2,2,2)}));return c.toDataURL()}
const SHAPE={bow:['..ww....','...#w...','..+..#..','..+...#.','..+...#.','..+..#..','...#w...','..ww....'],staff:['.....oo.','....o##o','....o#+o','.....ww.','....ww..','...ww...','..ww....','.ww.....'],helmet:['........','..oooo..','.o####o.','o##++##o','o######o','o#oooo#o','o#o..o#o','........'],armor:['.oo..oo.','o##oo##o','o##++##o','.o#++#o.','.o####o.','.o####o.','.oooooo.','........'],gloves:['........','.o.o.o..','.#o#o#..','.#####o.','.######o','..####o.','..o++o..','........'],boots:['........','..ooo...','..o#o...','..o#o...','..o##oo.','..o####o','..oooooo','........'],cape:['..o++o..','..####..','.o####o.','.######.','o######o','########','##.##.##','........'],acc:['.o....o.','..o..o..','...oo...','..o##o..','.o#++#o.','..o##o..','...oo...','........']};
function icon(id){if(ICON[id])return ICON[id];const it=ITEMS[id];if(it.slot==='weapon'&&ASSETS.icons[it.icon])return ICON[id]=ASSETS.icons[it.icon];return ICON[id]=pix(SHAPE[it.kind||it.slot],'#'+it.col.toString(16).padStart(6,'0'))}
const itemImg=id=>`<img src="${icon(id)}" alt="">`;
function statLine(it){const r=[];if(it.atk)r.push('Attacco '+(it.atk+((S.up[it.id]||0)*3)),'Cadenza '+(1/it.cd).toFixed(1)+'/s','Portata '+it.range);if(it.def)r.push('Difesa '+it.def);if(it.crit)r.push('Critico +'+it.crit+'%');if(it.hp)r.push('Vita +'+it.hp);if(it.mana)r.push('Mana +'+it.mana);if(it.el)r.push('Elemento '+it.el);if(S.up[it.id])r.push('Forgiato +'+S.up[it.id]);return r.join(' · ')}
let toastT=0;function toast(t,s=2.5){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,s*1000)}
const ui={open:false,creating:true,view:null,arg:null,sel:null,
 show(v,arg){this.open=true;this.view=v;this.arg=arg;this.sel=null;P.holding=false;P.charge=0;for(const k in keys)keys[k]=0;$('panel').style.display='flex';this.render()},
 close(){this.open=false;this.view=null;$('panel').style.display='none';persist()},
 toggle(v){this.view===v?this.close():this.show(v)},
 render(){if(!this.open)return;const p=$('panel'),v=this.view,keep=p.scrollTop;
  const tabs=[['inv','🎒 Zaino'],['skills','🌟 Abilità'],['quests','📜 Missioni'],['menu','⚙️ Menu']];
  let h='<nav>'+(v==='npc'?'':tabs.map(([k,n])=>`<button data-a="tab" data-v="${k}" class="${k===v?'on':''}">${n}</button>`).join(''))+'<button data-a="close">✕ Chiudi</button></nav>';
  h+=this[v]();p.innerHTML=h;p.scrollTop=keep},
 inv(){const st=stats(),slots={weapon:'Arma',helmet:'Elmo',armor:'Armatura',gloves:'Guanti',boots:'Stivali',cape:'Mantello',acc:'Accessorio'};
  let h=`<p>Attacco ${Math.round(st.atk)} · Difesa ${Math.round(st.def)} · Critico ${Math.round(st.crit)}% · Vita ${st.hp} · Oro ${S.gold}</p><div class="row">`;
  for(const [k,n] of Object.entries(slots)){const id=S.eq[k];h+=`<div class="cell eq" data-slot="${k}" ${id?`data-a="sel" data-id="${id}"`:''} style="border-color:${id?RAR[ITEMS[id].rar][1]:'#445'}">${id?itemImg(id):''}<small>${n}</small></div>`}
  h+='</div><p class="hint">Tocca un oggetto per confrontarlo. Trascinalo sulla casella (o sul personaggio) per indossarlo.</p><div class="row">';
  for(const id of S.inv){h+=`<div class="cell drag ${this.sel===id?'sel':''}" data-a="sel" data-id="${id}" style="border-color:${RAR[ITEMS[id].rar][1]}">${itemImg(id)}${S.eq[ITEMS[id].slot]===id?'<em>E</em>':''}</div>`}h+='</div>';
  if(this.sel){const it=ITEMS[this.sel],cur=S.eq[it.slot],c=cur&&ITEMS[cur];const cmp=(k,n)=>{const a=(it[k]||0)+(k==='atk'?(S.up[it.id]||0)*3:0),b=c?(c[k]||0)+(k==='atk'?(S.up[c.id]||0)*3:0):0;return a||b?`<span class="${a>b?'up':a<b?'down':''}">${n} ${a} ${a>b?'▲'+(a-b):a<b?'▼'+(b-a):'='}</span> `:''};
   h+=`<div class="card"><b style="color:${RAR[it.rar][1]}">${it.n} · ${RAR[it.rar][0]}</b><br>${it.desc}<br>${statLine(it)}<br>${cur&&cur!==it.id?'Confronto con '+c.n+': '+cmp('atk','Attacco')+cmp('def','Difesa')+cmp('crit','Critico')+'<br>':''}${cur===it.id?(it.slot!=='weapon'?`<button data-a="unequip" data-id="${it.id}">Togli</button>`:'In uso'):`<button data-a="equip" data-id="${it.id}">Equipaggia</button>`}</div>`}
  h+=`<div class="row"><button data-a="drink" data-v="potion">❤️ Pozione (${S.potion})</button><button data-a="drink" data-v="ether">💧 Etere (${S.ether})</button></div>`;return h},
 skills(){const names={str:'Forza',dex:'Destrezza',vit:'Vitalità',int:'Intelligenza',luk:'Fortuna'};
  let h=`<h3>${CLASSES[S.cls].n} · Livello ${S.lv}</h3><p>Punti attributo: <b>${S.ap}</b> · Punti abilità: <b>${S.sp}</b></p><div class="row">`;
  for(const k in names)h+=`<div class="card mini">${names[k]} <b>${S.attr[k]}</b> <button data-a="attr" data-v="${k}" ${S.ap?'':'disabled'}>+</button></div>`;
  h+='</div><div class="row">';const t=tree(S.cls);for(const b of[t[0].b,t[3].b]){h+=`<div class="branch"><h3>${b}</h3>`;for(const n of t.filter(n=>n.b===b)){const have=S.nodes.includes(n.id),ok=!n.req||S.nodes.includes(n.req);h+=`<button data-a="node" data-v="${n.id}" class="${have?'on':''}" ${have||!ok||!S.sp?'disabled':''}>${have?'✔ ':''}${n.n}</button>`}h+='</div>'}
  return h+'</div><p>'+skillList().map((id,i)=>`${i+1}. ${SKILLS[id].i} ${SKILLS[id].n} (${SKILLS[id].mp} mana)`).join(' · ')+'</p>'},
 quests(){return'<h3>Missioni</h3>'+QUESTS.map(q=>{const s=S.q[q.id];return`<div class="card"><b>${q.n}</b> — ${s?s.done?'completata':s.n+'/'+q.need:'da accettare ('+NPCS.find(n=>n.id===q.who).n+')'}<br>${q.d}<br><small>Premio: ${q.xp} XP, ${q.gold} oro, ${ITEMS[q.item].n}</small></div>`}).join('')},
 npc(){const n=this.arg,talk={anziano:'Il villaggio è sicuro. Fuori no.',mercante:'Ho tutto. Tranne gli sconti.',fabbro:'Porta oro e la tua lama morderà di più.',cacciatrice:'Oltre il ponte il bosco non perdona.'};
  let h=`<h3>${n.n}</h3><p>«${talk[n.id]}»</p>`;
  for(const q of QUESTS.filter(q=>q.who===n.id)){const s=S.q[q.id];if(s&&s.done)continue;h+=`<div class="card"><b>${q.n}</b><br>${q.d}<br>${!s?`<button data-a="accept" data-v="${q.id}">Accetta</button>`:s.n>=q.need?`<button data-a="turnin" data-v="${q.id}">Consegna</button>`:s.n+'/'+q.need}</div>`}
  if(n.id==='mercante'){h+=`<p>Oro: <b>${S.gold}</b></p><div class="row"><button data-a="buyp" data-v="potion">❤️ Pozione — 25</button><button data-a="buyp" data-v="ether">💧 Etere — 25</button></div><div class="row">`;
   for(const id of['ascia','lancia','spadone','martello','arco_corto','bastone','elmo_ferro','corazza','veste','guanti_ferro','mantello','stivali_vento','spada_dorata'])h+=`<div class="shop">${itemImg(id)}<span style="color:${RAR[ITEMS[id].rar][1]}">${ITEMS[id].n}</span><small>${statLine(ITEMS[id])}</small><button data-a="buy" data-id="${id}" ${S.inv.includes(id)||S.gold<ITEMS[id].price?'disabled':''}>${S.inv.includes(id)?'Posseduto':ITEMS[id].price+' oro'}</button></div>`;
   h+='</div><h3>Vendi</h3><div class="row">'+S.inv.filter(id=>!Object.values(S.eq).includes(id)).map(id=>`<button data-a="sell" data-id="${id}">${ITEMS[id].n} +${Math.ceil(ITEMS[id].price/3)}</button>`).join('')+'</div>'}
  if(n.id==='fabbro'){const id=S.eq.weapon,l=S.up[id]||0,cost=Math.round((60+ITEMS[id].price*.2)*(l+1)*(S.q.cristalli&&S.q.cristalli.done?.7:1));h+=`<div class="card">${itemImg(id)}<br>${ITEMS[id].n} +${l}<br>${l<5?`<button data-a="forge" ${S.gold<cost?'disabled':''}>Potenzia (+3 attacco) — ${cost} oro</button>`:'Al massimo'}</div>`}
  return h},
 menu(){return`<h3>Menu</h3><div class="col"><button data-a="save">💾 Salva adesso</button><button data-a="opt" data-v="snd">Audio: ${S.opt.snd?'sì':'no'}</button><button data-a="opt" data-v="shadow">Ombre: ${S.opt.shadow?'sì':'no (più fluido)'}</button><button data-a="home">🏠 Torna al villaggio</button><button data-a="reset" class="down">${this.confirm?'Tocca ancora: cancella tutto':'Nuova partita'}</button></div><p class="hint">PC: WASD muovi · Shift corri (scatto dopo 1,5 s) · Spazio salta · click attacca (tieni premuto = colpo caricato) · C schiva · R o click destro para · Q/1-4 abilità · E interagisci · Tab zaino · K albero · H pozione · trascina per ruotare · rotella zoom<br>Telefono: trascina a sinistra per muoverti (a fondo = corri), a destra per ruotare, due dita per lo zoom.<br>Il salvataggio resta solo in questo browser.</p>`},
 equip(id){const it=ITEMS[id];S.eq[it.slot]=id;redress();beep(600,.1,'square',.05,200)},
 act(a,d){const id=d.id,v=d.v;
  if(a==='close')return this.close();if(a==='tab'){this.view=v;this.sel=null}
  if(a==='sel')this.sel=id;if(a==='equip')this.equip(id);if(a==='unequip'){delete S.eq[ITEMS[id].slot];redress()}
  if(a==='drink')drink(v);if(a==='attr'&&S.ap){S.ap--;S.attr[v]++}
  if(a==='node'&&S.sp){const n=tree(S.cls).find(n=>n.id===v);if(!S.nodes.includes(v)&&(!n.req||S.nodes.includes(n.req))){S.sp--;S.nodes.push(v)}}
  if(a==='accept'){const q=QUESTS.find(q=>q.id===v);S.q[v]={n:q.kill==='crystal'?Math.min(q.need,Object.keys(S.crystals).length):0,done:false};toast('Missione accettata: '+q.n)}
  if(a==='turnin'){const q=QUESTS.find(q=>q.id===v),s=S.q[v];if(s&&!s.done&&s.n>=q.need){s.done=true;S.gold+=q.gold;give(q.item);gainXp(q.xp);toast('Completata: +'+q.gold+' oro, '+ITEMS[q.item].n,4)}}
  if(a==='buyp'&&S.gold>=25){S.gold-=25;S[v]++}
  if(a==='buy'&&S.gold>=ITEMS[id].price&&!S.inv.includes(id)){S.gold-=ITEMS[id].price;S.inv.push(id)}
  if(a==='sell'){const i=S.inv.indexOf(id);if(i>=0&&!Object.values(S.eq).includes(id)){S.inv.splice(i,1);S.gold+=Math.ceil(ITEMS[id].price/3)}}
  if(a==='forge'){const w=S.eq.weapon,l=S.up[w]||0,cost=Math.round((60+ITEMS[w].price*.2)*(l+1)*(S.q.cristalli&&S.q.cristalli.done?.7:1));if(l<5&&S.gold>=cost){S.gold-=cost;S.up[w]=l+1;beep(900,.3,'square',.08,-500)}}
  if(a==='save'){toast(persist()?'Partita salvata':'Il browser non permette di salvare')}
  if(a==='opt'){S.opt[v]=S.opt[v]?0:1;renderer.shadowMap.enabled=!!S.opt.shadow;sun.castShadow=!!S.opt.shadow}
  if(a==='home'){P.x=0;P.z=14;return this.close()}
  if(a==='reset'){if(!this.confirm){this.confirm=true}else{try{localStorage.removeItem(KEY)}catch(e){}S=null;location.reload();return}}else this.confirm=false;
  persist();this.render()},
 hud(){const st=stats(),bar=(id,v,m,t)=>{const e=$(id);e.firstElementChild.style.width=clamp(v/m*100,0,100)+'%';e.lastElementChild.textContent=t};
  bar('hp',P.hp,st.hp,Math.ceil(P.hp)+'/'+st.hp);bar('mp',P.mp,st.mana,Math.floor(P.mp)+'/'+st.mana);bar('st',P.sta,st.sta,'');bar('xp',S.xp,need(),'');
  const h=gameHour();$('info').textContent=`Lv ${S.lv} · ${S.gold} oro · ${isNight()?'🌙':'☀️'} ${String(h|0).padStart(2,'0')}:${String(h%1*60|0).padStart(2,'0')}`+(S.buff&&Date.now()<S.buff.until?(S.buff.good?' · ⬆ danni':' · ☠ maledetto'):'')+(S.sp||S.ap?' · ✨ punti liberi':'');
  const act=QUESTS.filter(q=>S.q[q.id]&&!S.q[q.id].done).map(q=>`${q.n} ${S.q[q.id].n}/${q.need}`).join('<br>')||(Object.keys(S.q).length?'':'Parla con chi ha il ❗');if(this.lastQ!==act)$('track').innerHTML=this.lastQ=act;
  const list=skillList(),sk=list.join();if(this.lastS!==sk){this.lastS=sk;$('skills').innerHTML=list.map((id,i)=>`<button data-s="${i}">${SKILLS[id].i}<i></i></button>`).join('')}
  [...$('skills').children].forEach((b,i)=>{const id=list[i],cd=P.cds[id]||0;b.classList.toggle('cd',cd>0||P.mp<SKILLS[id].mp);b.lastElementChild.textContent=cd>0?Math.ceil(cd):''});
  const w=S.eq.weapon;if(this.lastW!==w){this.lastW=w;$('atk').innerHTML=itemImg(w)}
  const t=$('talk');t.style.display=near&&!this.open?'block':'none';if(near)t.textContent=near.label+' (E)';
  const boss=MOBS.find(e=>e.d.boss),bb=$('boss');const on=boss&&!boss.dead&&Math.hypot(boss.x-P.x,boss.z-P.z)<22;bb.style.display=on?'block':'none';if(on)bb.querySelector('u').style.width=boss.hp/boss.max*100+'%';
  this.mapT=(this.mapT||0)+1;if(this.mapT%6===0)this.map()},
 map(){const c=$('map').getContext('2d'),s=120,k=s/160,m=v=>(v+80)*k;
  if(!this.bg){const b=document.createElement('canvas');b.width=b.height=s;const g=b.getContext('2d');for(let i=0;i<s;i+=2)for(let j=0;j<s;j+=2){const x=i/k-80,z=j/k-80,h=terrain(x,z);g.fillStyle=h<SEA?'#2f8fd0':Math.hypot(x-ARENA.x,z-ARENA.z)<ARENA.r?'#8a84a6':Math.hypot(x,z-6)<25?'#c9a86a':x>33?'#2f7a48':'#6ab548';g.fillRect(i,j,2,2)}g.fillStyle='#a8713f';g.fillRect(m(bridgeX()-8),m(3.5),16*k,5*k);this.bg=b}
  c.drawImage(this.bg,0,0);const dot=(x,z,col,r=2)=>{c.fillStyle=col;c.fillRect(m(x)-r,m(z)-r,r*2,r*2)};
  for(const e of MOBS)if(!e.dead&&(e.d.boss||Math.hypot(e.x-P.x,e.z-P.z)<30))dot(e.x,e.z,e.d.boss?'#ff2a70':'#ff5040',e.d.boss?4:1.5);
  for(const n of NPCS)dot(n.x,n.z,'#ffe040');for(const q of CRYSTALS)if(!S.crystals[q.i])dot(q.x,q.z,'#7affea',1.5);
  c.save();c.translate(m(P.x),m(P.z));c.rotate(Math.PI-P.face);c.fillStyle='#fff';c.beginPath();c.moveTo(0,-6);c.lineTo(4,4);c.lineTo(-4,4);c.fill();c.restore()}
};
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&!ui.dragged)ui.act(b.dataset.a,b.dataset)});
/* trascinamento nello zaino, funziona con mouse e dito */
let drag=null;
$('panel').addEventListener('pointerdown',e=>{ui.dragged=false;const c=e.target.closest('.drag');if(c)drag={id:c.dataset.id,x:e.clientX,y:e.clientY,g:null}});
addEventListener('pointermove',e=>{if(!drag)return;if(!drag.g&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10){drag.g=document.createElement('img');drag.g.src=icon(drag.id);drag.g.className='ghost';document.body.appendChild(drag.g);ui.dragged=true}if(drag.g){drag.g.style.left=e.clientX+'px';drag.g.style.top=e.clientY+'px'}});
addEventListener('pointerup',e=>{if(!drag)return;if(drag.g){drag.g.remove();const t=document.elementFromPoint(e.clientX,e.clientY),s=t&&t.closest('.eq');if(s&&s.dataset.slot===ITEMS[drag.id].slot){ui.equip(drag.id);ui.sel=drag.id;ui.render();persist()}}drag=null});
addEventListener('pointercancel',()=>{if(drag&&drag.g)drag.g.remove();drag=null});
/* pulsanti touch */
const press=(id,down,up)=>{const e=$(id);e.addEventListener('pointerdown',ev=>{ev.preventDefault();try{e.setPointerCapture(ev.pointerId)}catch(_){}down(ev)});if(up){e.addEventListener('pointerup',up);e.addEventListener('pointercancel',()=>{P.holding=false;P.charge=0})}};
press('atk',()=>{P.holding=true;P.charge=0},release);press('dod',dodge);press('par',parry);press('jmp',jump);press('talk',interact);press('pot',()=>drink('potion'));
$('skills').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-s]');if(b){e.preventDefault();cast(+b.dataset.s)}});
press('bag',()=>ui.toggle('inv'));press('cog',()=>ui.toggle('menu'));
/* creazione del personaggio */
const TINTS=[0,0x3a6fd8,0x8a3fd0,0x2f9a5a,0xd0392b,0xe8b020,0x22223a],MODS=[['Barbarian','Barbaro'],['Knight','Cavaliere'],['Mage','Mago'],['Rogue_Hooded','Incappucciato'],['Rogue','Esploratore']];
const create={cls:'guerriero',look:{model:'',tint:0}};
function preview(){dressHero(create.cls,create.look,{weapon:CLASSES[create.cls].w,armor:'tunica',boots:'stivali',cape:'mantello',helmet:'elmo_cuoio'})}
function renderCreate(){const saved=loadState(),cur=create.look.model||PALETTE[create.cls];
 let h='<h1>UNKNOWN WORLD</h1><p>Capitolo 1 · Greenhaven</p>';if(saved)h+=`<button id="cont" class="go">▶ Continua (${CLASSES[saved.cls].n}, Lv ${saved.lv})</button>`;
 h+='<div class="row">'+Object.entries(CLASSES).map(([k,c])=>`<button data-c="${k}" class="${create.cls===k?'on':''}">${c.n}</button>`).join('')+`</div><small>${CLASSES[create.cls].d}</small>`;
 h+='<div class="row">'+MODS.map(([k,n])=>`<button data-m="${k}" class="${cur===k?'on':''}">${n}</button>`).join('')+'</div>';
 h+='<div class="row sw">'+TINTS.map(c=>`<button data-t="${c}" class="${create.look.tint===c?'on':''}" style="background:${c?'#'+c.toString(16).padStart(6,'0'):'linear-gradient(135deg,#fff,#888)'}" aria-label="colore"></button>`).join('')+'</div>';
 h+=`<button id="go" class="go">${saved?'Nuova partita (cancella il salvataggio)':'Entra nel mondo'}</button><small>Modelli 3D: KayKit di Kay Lousberg (CC0)</small>`;$('create').innerHTML=h}
function begin(state){ui.creating=false;$('create').style.display='none';startGame(state);toast('Greenhaven. Parla con l\'Anziano (❗) vicino al pozzo.',5)}
let sure=false;
$('create').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='cont')return begin(loadState());if(b.id==='go'){if(loadState()&&!sure){sure=true;b.textContent='Tocca ancora per cancellare e ricominciare';return}return begin(newState(create.cls,{...create.look}))}
 if(b.dataset.c){create.cls=b.dataset.c;create.look.model=''}
 if(b.dataset.m)create.look.model=b.dataset.m;if(b.dataset.t!==undefined)create.look.tint=+b.dataset.t;sure=false;preview();const y=$('create').scrollTop;renderCreate();$('create').scrollTop=y});
preview();renderCreate();requestAnimationFrame(loop);
window.claude?.hot?.snapshot?.(()=>{persist();return{on:!ui.creating}});
{const sv=loadState();if(sv){dressHero(sv.cls,sv.look,sv.eq);create.cls=sv.cls}}
if(window.claude?.hot?.data?.on&&loadState())begin(loadState());
window.UW={get S(){return S},P,MOBS,ui,cam,step,attack,cast,dodge,parry,interact,damageMob,NPCS,COLL,SHOTS,DROPS};
