/* motore: scena, input, camera, combattimento, IA, loot */
'use strict';
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.domElement.id='view';document.body.prepend(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.3,420);
scene.background=new THREE.Color(0x8fd0ff);scene.fog=new THREE.Fog(0x8fd0ff,55,170);
const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?68:50;camera.updateProjectionMatrix()};addEventListener('resize',resize);resize();
const hemi=new THREE.HemisphereLight(0xcfe4ff,0x6a5a48,.75),sun=new THREE.DirectionalLight(0xfff0cf,.85);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:120});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;sun.shadow.radius=3;
scene.add(hemi,sun,sun.target);
const world=buildWorld(scene);
/* cielo sfumato con sole, luna e stelle */
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color()},night:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereBufferGeometry(380,32,20),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,hor,sunDir,sunCol;uniform float night;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}void main(){vec3 n=normalize(d);vec3 c=mix(hor,top,pow(clamp(n.y,0.,1.),.55));float s=max(dot(n,sunDir),0.);c+=sunCol*(smoothstep(.9975,.9985,s)+pow(s,24.)*.3);vec3 q=floor(n*190.);c+=vec3(step(.9972,h(q))*night*step(.03,n.y));gl_FragColor=vec4(c,1.);}'}));
sky.frustumCulled=false;scene.add(sky);
/* ---------- audio ---------- */
let AC=null;
function beep(f,d,type='square',v=.05,slide=0){if(!S||!S.opt.snd)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}catch(e){}}
const sounds={};function sfx(n){if(!S||!S.opt.snd)return;const src=ASSETS.snd&&ASSETS.snd[n];if(!src)return;const a=sounds[n]||(sounds[n]=new Audio(src));a.currentTime=0;a.volume=.45;a.play().catch(()=>{})}
/* ---------- stato derivato ---------- */
const nodes=()=>tree(S.cls).filter(n=>S.nodes.includes(n.id));
function stats(){const a=S.attr,st={hp:60+a.vit*10+S.lv*6,mana:30+a.int*6,def:a.vit*.5,crit:4+a.luk*1.1,speed:1,dmg:1,cdr:0,atk:0,sta:60};
 for(const k in S.eq){const it=ITEMS[S.eq[k]];if(!it)continue;st.def+=it.def||0;st.hp+=it.hp||0;st.mana+=it.mana||0;st.crit+=it.crit||0;st.speed+=it.speed||0;if(it.luk)st.crit+=it.luk*1.1}
 for(const n of nodes()){st.dmg+=n.dmg||0;st.crit+=n.crit||0;st.hp+=n.hp||0;st.mana+=n.mana||0;st.cdr+=n.cdr||0}
 const w=ITEMS[S.eq.weapon];const main=w.kind==='staff'?a.int:(w.kind==='bow'||w.kind==='dagger')?a.dex:a.str;
 st.atk=(w.atk+(S.up[w.id]||0)*3)*(1+main*.06);st.sta=({hammer:40,great:45,axe:52,dagger:70,bow:65}[w.kind])||60;
 if(S.buff&&Date.now()<S.buff.until){if(S.buff.good){st.dmg+=.25}else st.dmg-=.2}
 return st}
const skillList=()=>[...CLASSES[S.cls].sk,...nodes().filter(n=>n.skill).map(n=>n.skill)];
/* ---------- giocatore ---------- */
let hero=null;
function makeHero(model){if(hero&&hero.model===model)return;if(hero)scene.remove(hero.root);hero=actor(model,.76);hero.model=model;scene.add(hero.root)}
function dressHero(cls,look,eq){makeHero(look.model||PALETTE[cls]);const c=id=>id?ITEMS[id]:null,ar=c(eq.armor),bo=c(eq.boots),he=c(eq.helmet),ca=c(eq.cape),wp=c(eq.weapon);
 hero.tint(/_(Body|ArmLeft|ArmRight)$/,ar&&ar.rar>0?ar.col:(look.tint||null),ar&&ar.rar>0?.5:.45);hero.tint(/_Leg/,bo&&bo.rar>0?bo.col:null,.4);
 const bald=hero.model==='Barbarian';hero.show(HEADGEAR,!!he||bald);hero.show(CAPE,!!ca);if(he)hero.tint(HEADGEAR,he.rar>0?he.col:null,.45);if(ca)hero.tint(CAPE,ca.col,.7);hero.weapon(wp)}
const P={x:0,z:14,y:0,vy:0,face:Math.PI,hp:1,mp:1,sta:60,t:0,phase:0,move:0,atk:-1,atkDur:.5,combo:0,comboT:0,dodge:0,dx:0,dz:0,parry:0,hurt:0,dead:0,inv:0,charge:0,holding:false,hit:false,counter:0,grid:0,cds:{},sprint:0,swim:false,air:false};
function redress(){dressHero(S.cls,S.look,S.eq);const st=stats();P.hp=Math.min(P.hp,st.hp);P.mp=Math.min(P.mp,st.mana)}
/* ---------- effetti ---------- */
const FX=[];
function burst(x,y,z,col,n=8,spd=4,size=.14){const m=new THREE.MeshBasicMaterial({color:col});for(let i=0;i<n;i++){const q=new THREE.Mesh(GEO.oct,m);q.scale.setScalar(size*rand(.7,1.6));q.position.set(x,y,z);scene.add(q);FX.push({q,vx:rand(-1,1)*spd,vy:rand(0,1.2)*spd,vz:rand(-1,1)*spd,life:rand(.3,.6),g:12})}}
function ring(x,y,z,r,col,life=.45){const q=new THREE.Mesh(new THREE.RingGeometry(.82,1,24),new THREE.MeshBasicMaterial({color:col,transparent:true,side:THREE.DoubleSide,depthWrite:false}));q.rotation.x=-Math.PI/2;q.position.set(x,y+.15,z);scene.add(q);FX.push({q,ring:r,life,max:life,own:1})}
const slashTex={};function slashFx(anim,col){const fr=ASSETS.anim[anim];if(!fr)return;const sheet=col===0x80e8ff?'frost':(col===0x9a62ff||col===0xff4d7a)?'violet':'ember';
 let t=slashTex[sheet];if(!t){t=slashTex[sheet]={img:new Image()};t.img.src=ASSETS.slash[sheet]}
 const cv=document.createElement('canvas');cv.width=80;cv.height=64;const tx=new THREE.CanvasTexture(cv);tx.magFilter=THREE.NearestFilter;tx.minFilter=THREE.NearestFilter;
 const q=new THREE.Mesh(new THREE.PlaneGeometry(2.8,2.3),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
 q.rotation.order='YXZ';q.rotation.y=P.face+Math.PI;q.rotation.x=-Math.PI/2;q.position.set(P.x+Math.sin(P.face)*1.3,P.y+1,P.z+Math.cos(P.face)*1.3);scene.add(q);FX.push({q,sheet:t.img,fr,cv,tx,life:.3,max:.3,own:1})}
const floats=$('floats');
function floatText(x,y,z,txt,col,big){const d=document.createElement('b');d.textContent=txt;d.style.color=col;if(big)d.className='big';floats.appendChild(d);FX.push({el:d,p:new THREE.Vector3(x,y,z),life:.9})}
function updateFx(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.life-=dt;
 if(f.el){f.p.y+=dt*1.3;const v=f.p.clone().project(camera);f.el.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px) translate(-50%,-50%)`;f.el.style.opacity=clamp(f.life*3,0,1);f.el.style.display=v.z<1?'':'none'}
 else if(f.ring){const k=1-f.life/f.max;f.q.scale.setScalar(.2+f.ring*k);f.q.material.opacity=1-k}
 else if(f.sheet){const k=Math.min(f.fr.length-1,(1-f.life/f.max)*f.fr.length|0),c=f.cv.getContext('2d');c.clearRect(0,0,80,64);if(f.sheet.complete&&f.sheet.width)c.drawImage(f.sheet,f.fr[k][0],f.fr[k][1],80,64,0,0,80,64);f.tx.needsUpdate=true}
 else{f.vy-=f.g*dt;f.q.position.x+=f.vx*dt;f.q.position.y+=f.vy*dt;f.q.position.z+=f.vz*dt}
 if(f.life<=0){if(f.el)f.el.remove();else{scene.remove(f.q);if(f.own){f.q.geometry.dispose();f.q.material.dispose();if(f.tx)f.tx.dispose()}}FX.splice(i,1)}}}
/* ---------- nemici ---------- */
const MOBS=[];
function spawn(type,x,z){const d=ENEMIES[type],m=creature(type);scene.add(m.root);const e={type,d,m,x,z,hx:x,hz:z,y:0,hp:d.hp,max:d.hp,face:rand(0,6),state:'idle',hitT:99,lost:0,orbit:Math.random()<.5?1:-1,strafe:0,hop:0,block:0,retreat:0,rise:-1,aim:0,combo:0,t:rand(0,9),phase:0,move:0,atk:-1,cd:rand(0,1),hurt:0,dead:0,slow:0,stun:0,burn:0,tx:x,tz:z,wait:0,kind:'sword',combo:2,pattern:null,bp:1};
 const bar=document.createElement('div');bar.className='mbar';bar.innerHTML=`<span>${d.n} · Lv ${d.lv}</span><i><u></u></i>`;floats.appendChild(bar);e.bar=bar;MOBS.push(e);return e}
const SPAWNS=[['slime',-8,42,3,6],['slime',9,48,2,5],['goblin',-48,6,4,8],['goblin',-40,32,2,6],['wolf',44,26,3,7],['wolf',52,-8,2,8],['bat',-52,-40,4,7],['spider',68,8,3,7],['skeleton',44,-46,3,6],['skeleton',62,-30,2,5],['archer',48,-33,2,4],['bandit',57,40,3,6],['wisp',70,-20,1,1]];
function populate(){for(const [t,x,z,n,r] of SPAWNS)for(let i=0;i<n;i++){let a,b,k=0;do{a=x+rand(-r,r);b=z+rand(-r,r)}while(k++<30&&(blocked(a,b,.6)||terrain(a,b)<SEA));spawn(t,a,b)}spawn('boss',ARENA.x,ARENA.z-3)}
const isNight=()=>{const h=gameHour();return h<6||h>=20};
const gameHour=()=>(Date.now()/3600000%1)*24; /* un giorno di gioco = 1 ora reale, scorre anche a gioco chiuso */
const DROPS=[];
function drop(x,z,kind,val){const col=kind==='gold'?0xffd34d:kind==='potion'?0xff4060:new THREE.Color(RAR[ITEMS[val].rar][1]).getHex();const q=new THREE.Mesh(kind==='gold'?GEO.cyl:GEO.oct,new THREE.MeshBasicMaterial({color:col}));q.scale.set(.35,kind==='gold'?.1:.55,.35);scene.add(q);DROPS.push({q,x:x+rand(-.8,.8),z:z+rand(-.8,.8),kind,val,t:0})}
function kill(e){e.dead=.01;e.hp=0;e.state='dead';e.respawn=e.d.boss?240:45;const d=e.d;burst(e.x,e.y+1,e.z,0xffffff,14,5);beep(160,.3,'sawtooth',.05,-120);
 gainXp(d.xp);drop(e.x,e.z,'gold',Math.round(d.gold*rand(.7,1.4)));if(Math.random()<.18)drop(e.x,e.z,'potion',1);
 if(d.boss){drop(e.x,e.z,'item','spezzacorona');const good=Math.random()<.6;S.buff={good,until:Date.now()+600000};toast(good?'Benedizione del Cavaliere: danni +25% per 10 minuti':'Maledizione del Cavaliere: danni −20% per 10 minuti',4)}
 else{const lk=1+S.attr.luk*.02;for(const id of d.drop)if(Math.random()<[.18,.12,.08,.04,.015,.005][ITEMS[id].rar]*lk){drop(e.x,e.z,'item',id);break}}
 progress(e.type);saveState()}
function gainXp(n){S.xp+=n;while(S.xp>=need()){S.xp-=need();S.lv++;S.sp++;S.ap+=3;const st=stats();P.hp=st.hp;P.mp=st.mana;toast('Livello '+S.lv+'! 3 punti attributo, 1 punto abilità');ring(P.x,P.y,P.z,4,0xffe060,.8);[520,660,880].forEach((f,i)=>setTimeout(()=>beep(f,.15,'square',.05),i*100))}}
const need=()=>Math.round(60*Math.pow(S.lv,1.5));
function progress(k){for(const q of QUESTS){const s=S.q[q.id];if(q.kill===k&&s&&!s.done&&s.n<q.need){s.n++;if(s.n>=q.need)toast('Missione pronta: torna da chi te l\'ha data')}}}
function damageMob(e,mult,el,opt={}){if(e.dead)return;const st=stats(),d=e.d,w=ITEMS[S.eq.weapon];
 const night=w.id==='lama_ombra'&&isNight()?1.3:1;
 let crit=Math.random()*100<st.crit||P.counter>0;const res=(d.res[el]||1)*((d.kindW||{})[w.kind]||1);
 let dmg=Math.max(1,Math.round((st.atk*mult*st.dmg*night-d.def*(d.boss&&isNight()?1.3:1))*res*rand(.9,1.1)*(crit?1.8:1)));
 if(e.block>0){dmg=Math.max(1,dmg*.3|0);floatText(e.x,e.y+2.6,e.z,'bloccato','#9fd0ff')}if(e.state==='return'&&d.boss)dmg=Math.ceil(dmg*.5);
 e.hp-=dmg;e.hitT=0;if(e.atk<0||!d.boss)e.hurt=d.boss?.08:.3;if(e.block>0)e.hurt=0;if(e.state!=='flee'&&Math.hypot(e.x-e.hx,e.z-e.hz)<(d.boss?15:28)){e.state='chase';e.lost=0;alertAllies(e)}if(d.boss&&e.bp===1&&e.hp>0&&e.hp<e.max*.5)phase2(e);
 floatText(e.x,e.y+(d.boss?4.6:2),e.z,dmg+(crit?'!':''),res>1.1?'#ffd34d':res<.9?'#9aa4b6':'#fff',crit);
 burst(e.x,e.y+1,e.z,{fuoco:0xff7a20,ghiaccio:0x90e8ff,fulmine:0xffee50,arcano:0xc070ff,fisico:0xffffff}[el],crit?12:6,4);beep(crit?420:240,.09,'square',.05,-150);shake=Math.max(shake,crit?.25:.1);
 if(el==='fuoco')e.burn=3;if(el==='ghiaccio')e.slow=3;
 if(!d.boss&&!opt.noPush){const a=Math.atan2(e.x-P.x,e.z-P.z);moveEnt(e,Math.sin(a)*(opt.heavy?1.4:.4),Math.cos(a)*(opt.heavy?1.4:.4),.5)}
 if(e.hp<=0)kill(e)}
const SHOTS=[];
function arrowModel(){const g=new THREE.Group();part(g,'box',0x8a5a34,0,0,0,.08,.08,1.6);part(g,'cone4',0xdfe4ee,0,0,.95,.2,.36,.2,Math.PI/2);part(g,'box',0xffffff,0,0,-.75,.26,.02,.3);return g}
function shoot(x,y,z,a,opt){const g=opt.arrow?arrowModel():new THREE.Mesh(GEO.ico,new THREE.MeshBasicMaterial({color:opt.col}));if(opt.arrow)g.scale.setScalar(.45);else g.scale.setScalar(opt.size||.4);g.position.set(x,y,z);g.rotation.y=a;scene.add(g);SHOTS.push({g,a,v:opt.v||22,life:opt.life||.8,...opt})}
function aim(range){let best=null,bd=1e9;for(const e of MOBS){if(e.dead)continue;const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz);if(d>range)continue;let an=Math.atan2(dx,dz)-P.face;an=Math.atan2(Math.sin(an),Math.cos(an));const sc=d+Math.abs(an)*3;if(sc<bd){bd=sc;best=e}}if(best)P.face=Math.atan2(best.x-P.x,best.z-P.z);return best}
function attack(heavy){if(P.dead||P.dodge>0||P.atk>=0||P.swim||ui.open)return;const w=ITEMS[S.eq.weapon],ranged=w.kind==='bow'||w.kind==='staff';
 P.combo=P.comboT>0?(P.combo+1)%3:0;P.heavy=heavy;P.atk=0;P.hit=false;P.atkDur=w.cd*(heavy?1.35:1);aim(ranged?w.range:w.range+2);
 sfx({dagger:'flick',spear:'thrust',hammer:'cleave',great:'cleave',axe:'cleave'}[w.kind]||'sweep')}
function strike(){const w=ITEMS[S.eq.weapon],mult=(P.heavy?2:1)*[1,1.15,1.5][P.combo],el=w.el||'fisico';
 if(w.kind==='bow')shoot(P.x,P.y+1.3,P.z,P.face,{arrow:1,mult,el,life:w.range/28,v:28,pierce:P.heavy});
 else if(w.kind==='staff')shoot(P.x,P.y+1.4,P.z,P.face,{col:w.col,mult,el,life:w.range/20,v:20,size:P.heavy?.7:.4});
 else{const R=w.range*(P.heavy?1.25:1),arc=w.kind==='great'?1.9:w.kind==='spear'?.45:1.15;slashFx({dagger:'slash-flick',spear:'slash-thrust',hammer:'slash-cleave',great:'slash-sweep',axe:'slash-diag'}[w.kind]||['slash-arc','slash-diag','slash-cross'][P.combo],w.col);
  for(const e of MOBS){if(e.dead)continue;const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz);let an=Math.atan2(dx,dz)-P.face;an=Math.atan2(Math.sin(an),Math.cos(an));if(d<R+(e.d.boss?1.6:.5)&&(Math.abs(an)<arc||d<1.2))damageMob(e,mult,el,{heavy:P.heavy||P.combo===2})}
  if(w.kind==='hammer'&&P.heavy){ring(P.x,P.y,P.z,4,0xd0b080);shake=.35}}
 P.counter=0}
function cast(i){if(P.dead||ui.open||P.swim)return;const id=skillList()[i];if(!id)return;const s=SKILLS[id],st=stats();if((P.cds[id]||0)>0)return toast('In ricarica',1);if(P.mp<s.mp)return toast('Mana insufficiente',1);
 P.mp-=s.mp;P.cds[id]=s.cd*(1-st.cdr);const magic=['fuoco','ghiaccio','fulmine','arcano'].includes(s.el)?.6+S.attr.int*.07:1,pow=(s.pow||1)*magic;beep(300,.25,'triangle',.08,500);
 if(s.type==='aoe'){ring(P.x,P.y,P.z,s.r,s.el==='ghiaccio'?0x90e8ff:0xffffff);P.atk=0;P.hit=true;P.atkDur=.5;for(const e of MOBS)if(!e.dead&&Math.hypot(e.x-P.x,e.z-P.z)<s.r+(e.d.boss?1.5:0)){damageMob(e,pow,s.el);if(s.el==='ghiaccio')e.slow=4}}
 else if(s.type==='heal'){const h=Math.round(st.hp*.4);P.hp=Math.min(st.hp,P.hp+h);floatText(P.x,P.y+2,P.z,'+'+h,'#6f6');ring(P.x,P.y,P.z,3,0x70ff90);burst(P.x,P.y+1,P.z,0x90ffa0,14,3)}
 else if(s.type==='buff'){S.buff={good:true,until:Date.now()+12000};ring(P.x,P.y,P.z,5,0xff6040);toast('Grido di guerra: danni +25%',2)}
 else if(s.type==='dash'){aim(10);const done=new Set();for(let k=0;k<12;k++){moveEnt(P,Math.sin(P.face)*.55,Math.cos(P.face)*.55,.45);burst(P.x,P.y+1,P.z,0xb090ff,2,1);for(const e of MOBS)if(!e.dead&&!done.has(e)&&Math.hypot(e.x-P.x,e.z-P.z)<2.2){done.add(e);damageMob(e,pow,s.el,{noPush:1})}}P.inv=.4}
 else if(s.type==='ball'){aim(18);shoot(P.x,P.y+1.3,P.z,P.face,{col:0xff7a20,mult:pow,el:s.el,size:.8,blast:3.5,v:18,life:1.1})}
 else if(s.type==='multi'){aim(16);for(let k=-2;k<=2;k++)shoot(P.x,P.y+1.4,P.z,P.face+k*.17,{col:0xc070ff,mult:pow,el:s.el,size:.35,v:17,life:1})}
 else if(s.type==='bolt'){const t=aim(16);const x=t?t.x:P.x+Math.sin(P.face)*6,z=t?t.z:P.z+Math.cos(P.face)*6;for(let y=0;y<12;y++)burst(x+rand(-.3,.3),terrain(x,z)+y*.6,z,0xffee50,2,1,.2);ring(x,terrain(x,z),z,3,0xffee50);for(const e of MOBS)if(!e.dead&&Math.hypot(e.x-x,e.z-z)<2.5)damageMob(e,pow,s.el);shake=.3}
 else if(s.type==='rain'){const t=aim(16);const x=t?t.x:P.x+Math.sin(P.face)*7,z=t?t.z:P.z+Math.cos(P.face)*7;ring(x,terrain(x,z),z,4,0xffd080,.9);for(let k=0;k<3;k++)setTimeout(()=>{for(let n=0;n<10;n++)burst(x+rand(-3,3),terrain(x,z)+rand(1,4),z+rand(-3,3),0xffe0b0,1,.5);for(const e of MOBS)if(!e.dead&&Math.hypot(e.x-x,e.z-z)<4)damageMob(e,pow*.6,s.el,{noPush:1})},k*250+150)}
}
function hurtPlayer(dmg,src,unblockable){if(P.dead||P.inv>0||ui.open)return;
 if(P.parry>0&&!unblockable){if(src&&!src.d.boss)src.stun=1.6;else if(src)src.stun=.8;P.counter=2;P.inv=.3;P.parry=0;floatText(P.x,P.y+2.2,P.z,'PARATA!','#7fe0ff',true);ring(P.x,P.y,P.z,2.5,0x7fe0ff);beep(900,.18,'square',.07,200);toast('Contrattacco: il prossimo colpo è critico',2);return}
 const st=stats(),v=Math.max(1,Math.round(dmg*40/(40+st.def)*rand(.9,1.1)));P.hp-=v;P.hurt=.25;P.inv=.45;shake=.25;floatText(P.x,P.y+2.2,P.z,'-'+v,'#ff6060');beep(110,.2,'sawtooth',.08,-50);$('flash').style.opacity=.45;setTimeout(()=>$('flash').style.opacity=0,120);
 if(P.hp<=0){P.hp=0;P.dead=.01;const lost=Math.floor(S.gold*.1);S.gold-=lost;toast('Sei caduto. Persi '+lost+' oro.',4);setTimeout(()=>{P.dead=0;P.x=0;P.z=14;const s=stats();P.hp=s.hp;P.mp=s.mana;for(const e of MOBS)if(!e.dead&&e.state!=='idle')goHome(e);saveState()},3000)}}
function dodge(){if(P.dead||P.dodge>0||P.swim||ui.open||P.sta<8)return;P.sta-=8;P.atk=-1;P.dodge=.001;P.inv=.4;const m=moveInput();if(m){P.dx=m[0];P.dz=m[1]}else{P.dx=-Math.sin(P.face);P.dz=-Math.cos(P.face)}P.face=Math.atan2(P.dx,P.dz);P.dodgeLen=P.sprint>0?13:9;beep(200,.15,'triangle',.05,200)}
function parry(){if(P.dead||P.dodge>0||P.swim||ui.open||P.parryCd>0)return;P.parry=.35;P.parryCd=.8;P.atk=-1;aim(4)}
function jump(){if(!P.air&&!P.swim&&!P.dead&&!ui.open){P.vy=7.2;P.air=true}}
function moveEnt(e,dx,dz,r){const lim=80;if(!blocked(e.x+dx,e.z,r))e.x=clamp(e.x+dx,-lim,lim);if(!blocked(e.x,e.z+dz,r))e.z=clamp(e.z+dz,-lim,lim)}
/* ---------- IA ---------- */
const RANGED={archer:1};
const DODGE={wolf:.35,wisp:.45,bandit:.35,goblin:.22},BLOCK={skeleton:.25,bandit:.2,boss:.1};
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
/* cammina verso un angolo aggirando muri e acqua */
function steer(e,ang,spd,dt){
 for(const o of[0,.6,-.6,1.2,-1.2,1.9,-1.9]){const a=ang+o*e.orbit,sx=Math.sin(a),sz=Math.cos(a);
  if(blocked(e.x+sx*.9,e.z+sz*.9,.45))continue;if(e.type!=='bat'&&terrain(e.x+sx*.9,e.z+sz*.9)<SEA-.4&&Math.abs(e.z+sz*.9-BRIDGE.z)>2)continue;
  moveEnt(e,sx*spd*dt,sz*spd*dt,.45);e.move=clamp(spd/4.5,.3,1);e.phase+=dt*spd*2.4;return a}
 return null}
function alertAllies(e){for(const o of MOBS)if(o!==e&&!o.dead&&!o.d.boss&&o.type===e.type&&o.state==='idle'&&Math.hypot(o.x-e.x,o.z-e.z)<12){o.state='alert';o.wait=rand(.3,.8)}}
function notice(e){e.state='alert';e.wait=.45;floatText(e.x,e.y+(e.d.boss?4.8:2.4),e.z,'!','#ffd34d',true);beep(e.d.boss?90:520,.15,'square',.04,120);alertAllies(e)}
function goHome(e){e.state='return';e.pattern=null;e.atk=-1;e.wait=12;e.lost=0}
function ai(e,dt){const d=e.d;e.t+=dt;
 if(e.dead){e.dead+=dt;e.respawn-=dt;if(e.respawn<=0&&Math.hypot(e.hx-P.x,e.hz-P.z)>25&&!e.temp){e.dead=0;e.hp=e.max;e.x=e.hx;e.z=e.hz;e.state='idle';e.bp=1}return}
 if(e.rise>=0){e.rise+=dt/1.6;if(e.rise>=1){e.rise=-1;e.state='chase'}return}
 if(e.burn>0){e.burn-=dt;e.hp-=dt*4;if(e.hp<=0)return kill(e)}
 e.hurt=Math.max(0,e.hurt-dt*1.5);e.slow-=dt;e.stun-=dt;e.cd-=dt;e.hitT+=dt;e.block-=dt;e.retreat-=dt;e.move=Math.max(0,e.move-dt*4);e.strafe=0;
 const dx=P.x-e.x,dz=P.z-e.z,dist=Math.hypot(dx,dz),toP=Math.atan2(dx,dz),home=Math.hypot(e.x-e.hx,e.z-e.hz);
 const spd=d.spd*(e.slow>0?.5:1),leash=d.boss?17:30;
 const safe=Math.hypot(P.x,P.z-6)<VILLAGE.r,out=P.dead||safe||(d.boss&&Math.hypot(P.x-ARENA.x,P.z-ARENA.z)>leash+5);
 if(e.stun>0){e.atk=-1;e.pattern=null;return}
 if(e.pattern)return bossPattern(e,dt,dx,dz,dist);
 if(e.hop){e.hop+=dt/.35;moveEnt(e,Math.sin(e.hopA)*9*dt,Math.cos(e.hopA)*9*dt,.45);if(e.hop>=1)e.hop=0;return}
 if(e.atk>=0){const dur=RANGED[e.type]?1.3:d.boss?1:.85;e.atk+=dt/dur;if(e.atk<.45)e.face+=angDiff(toP,e.face)*Math.min(1,dt*6);
  if(!e.hit&&e.atk>.6){e.hit=true;
   if(RANGED[e.type]){const g=new THREE.Mesh(GEO.oct,new THREE.MeshBasicMaterial({color:0x8a5cff}));g.scale.setScalar(.55);g.position.set(e.x,e.y+1.3,e.z);scene.add(g);SHOTS.push({g,a:Math.atan2(dx+rand(-.6,.6),dz+rand(-.6,.6)),v:11,life:1.5,enemy:e})}
   else if(dist<(d.boss?4.4:2.3)&&Math.abs(angDiff(toP,e.face))<1.2)hurtPlayer(d.atk,e)}
  if(e.atk>=1){e.atk=-1;e.cd=d.boss?.8:rand(1,2);if(e.type==='goblin'||e.type==='bat'||e.type==='wolf')e.retreat=rand(.4,.8)}return}
 if(e.state==='idle'){
  if(!out&&home<leash){const sight=d.see*(isNight()?1.25:1),front=Math.abs(angDiff(toP,e.face))<1.9,noisy=P.sprint>0&&dist<sight;if(dist<4||(dist<sight&&front)||noisy){notice(e);return}}
  e.wait-=dt;const tx=e.tx-e.x,tz=e.tz-e.z;
  if(Math.hypot(tx,tz)<.6||e.wait<0){e.wait=rand(2.5,6);e.tx=e.hx+rand(-6,6);e.tz=e.hz+rand(-6,6)}
  else if(!d.boss&&e.wait>1.2){const a=steer(e,Math.atan2(tx,tz),spd*.38,dt);if(a!==null)e.face+=angDiff(a,e.face)*Math.min(1,dt*6);else e.wait=0}
  /* la vita torna solo lontano dal combattimento, e lentamente */
  if(e.hp<e.max&&e.hitT>8){e.hp=Math.min(e.max,e.hp+dt*e.max*(d.boss?.006:.025));if(e.hp>=e.max){e.bp=1;e.fled=0}}
  return}
 if(e.state==='alert'){e.face+=angDiff(toP,e.face)*Math.min(1,dt*8);e.wait-=dt;if(e.wait<=0){e.state=out?'idle':'chase';e.tx=P.x;e.tz=P.z}return}
 if(e.state==='return'){const a=Math.atan2(e.hx-e.x,e.hz-e.z);e.wait-=dt;
  if(home<1||e.wait<0){if(home>=1){e.x=e.hx;e.z=e.hz}e.state='idle';e.wait=2;e.tx=e.hx;e.tz=e.hz;if(d.boss)e.face=0;return}
  const r=steer(e,a,Math.max(d.spd,4)*1.3,dt);if(r!==null)e.face=r;return}
 if(out||home>leash)return goHome(e);
 if(dist<d.see*1.6){e.lost=0;e.tx=P.x;e.tz=P.z}else e.lost+=dt;
 if(e.lost>2){const tx=e.tx-e.x,tz=e.tz-e.z;if(e.lost>7||Math.hypot(tx,tz)<1)return goHome(e);const a=steer(e,Math.atan2(tx,tz),spd*.7,dt);if(a!==null)e.face=a;return}
 if(d.flee&&e.hp<e.max*.22&&!e.fled){e.state='flee';e.fled=1;e.fleeT=2.8;alertAllies(e);floatText(e.x,e.y+2.4,e.z,'Aiuto!','#ffb0b0')}
 if(e.state==='flee'){e.fleeT-=dt;const a=steer(e,toP+Math.PI,spd*1.15,dt);if(a!==null)e.face=a;if(e.fleeT<0)e.state='chase';return}
 e.face+=angDiff(toP,e.face)*Math.min(1,dt*9);
 /* reazioni al colpo del giocatore */
 if(P.atk>=0&&P.atk<.15&&dist<3.6&&!e.reacted){e.reacted=1;const r=Math.random();if(r<(DODGE[e.type]||0)){e.hop=.01;e.hopA=toP+Math.PI/2*e.orbit+(Math.random()<.5?0:Math.PI/2*e.orbit);return}if(r<(DODGE[e.type]||0)+(BLOCK[e.type]||0))e.block=.7}
 if(P.atk<0)e.reacted=0;
 if(d.boss){
  if(e.cd<=0){const r=Math.random();if(e.bp===2&&r<.3)return startPattern(e,'nova');if(dist>6&&r<.8)return startPattern(e,'charge');if(dist<6&&r<.4)return startPattern(e,'slam')}
  if(dist>3.4)steer(e,toP,spd*(e.bp===2?1.35:1),dt);else if(e.cd<=0){e.atk=0;e.hit=false}else if(dist<2.4){}else{steer(e,toP+1.57*e.orbit,spd*.6,dt);e.strafe=e.orbit}
  return}
 if(e.retreat>0){steer(e,toP+Math.PI,spd*.9,dt);return}
 if(RANGED[e.type]){if(dist<6){const a=steer(e,toP+Math.PI,spd,dt);if(a===null)e.orbit*=-1}else if(dist>12)steer(e,toP,spd,dt);else if(e.cd<=0){e.atk=0;e.hit=false}else{steer(e,toP+1.57*e.orbit,spd*.5,dt);e.strafe=e.orbit}return}
 /* al massimo due attaccano insieme, gli altri accerchiano */
 const busy=MOBS.filter(o=>o!==e&&!o.dead&&o.atk>=0&&Math.hypot(o.x-P.x,o.z-P.z)<5).length;
 if(dist>5)steer(e,toP,spd,dt);
 else if(e.cd<=0&&busy<2){if(dist>1.7)steer(e,toP,spd*1.1,dt);else{e.atk=0;e.hit=false}}
 else{const a=toP+e.orbit*(dist>3.2?.9:dist<2.4?2.2:1.57);if(steer(e,a,spd*.55,dt)===null)e.orbit*=-1;e.strafe=e.orbit;if(Math.random()<dt*.25)e.orbit*=-1}
}
/* i mostri non si sovrappongono */
function separate(dt){const L=MOBS.filter(e=>!e.dead&&Math.hypot(e.x-P.x,e.z-P.z)<40);for(let i=0;i<L.length;i++){const a=L[i];for(let j=i+1;j<L.length;j++){const b=L[j],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),min=a.d.boss||b.d.boss?2.2:1.2;if(l<min&&l>.01){const k=(min-l)*.5/l;moveEnt(a,-dx*k,-dz*k,.4);moveEnt(b,dx*k,dz*k,.4)}}
 const dx=a.x-P.x,dz=a.z-P.z,l=Math.hypot(dx,dz),min=a.d.boss?1.9:.95;if(l<min&&l>.01)moveEnt(a,dx/l*(min-l),dz/l*(min-l),.4)}}
function phase2(e){e.bp=2;e.cd=0;toast('Il Cavaliere si infuria: fase 2',3);ring(e.x,e.y,e.z,8,0xff2a50,.8);shake=.4;for(const s of[-4,4]){const k=spawn('minion',e.x+s,e.z+3);k.temp=1;k.rise=0;k.y=terrain(k.x,k.z)}}
function startPattern(e,n){e.pattern={n,t:0};const y=terrain(e.x,e.z);if(n==='slam'){ring(e.x,y,e.z,6,0xffa030,1)}if(n==='nova')ring(e.x,y,e.z,9,0xff2a50,1.1);if(n==='charge'){e.pattern.a=Math.atan2(P.x-e.x,P.z-e.z);floatText(e.x,y+5,e.z,'CARICA!','#ff6040',true)}beep(80,.6,'sawtooth',.08,60)}
function bossPattern(e,dt,dx,dz,dist){const p=e.pattern;p.t+=dt;const y=terrain(e.x,e.z);
 if(p.n==='slam'){e.atk=Math.min(.99,p.t/1.6);if(p.t>1&&!p.done){p.done=1;ring(e.x,y,e.z,6.5,0xffd080);burst(e.x,y+.3,e.z,0xffa040,30,8,.25);shake=.5;if(dist<6&&!P.air)hurtPlayer(e.d.atk*1.5,e,true)}if(p.t>1.6)end()}
 else if(p.n==='charge'){e.face=p.a;if(p.t>.7){moveEnt(e,Math.sin(p.a)*16*dt,Math.cos(p.a)*16*dt,.8);e.move=1;e.phase+=dt*20;burst(e.x,y+1,e.z,0x8040ff,1,1);if(dist<2.6&&!p.done){p.done=1;hurtPlayer(e.d.atk*1.3,e)}}if(p.t>1.5)end()}
 else if(p.n==='nova'){e.atk=Math.min(.99,p.t/1.6);if(p.t>1.1&&!p.done){p.done=1;for(let k=0;k<14;k++)SHOTS.push(enemyShot(e,k/14*Math.PI*2));shake=.4}if(p.t>1.7)end()}
 function end(){e.pattern=null;e.atk=-1;e.cd=e.bp===2?.5:1.2}}
function enemyShot(e,a){const g=new THREE.Mesh(GEO.oct,new THREE.MeshBasicMaterial({color:0xff2a70}));g.scale.setScalar(.7);g.position.set(e.x,terrain(e.x,e.z)+1,e.z);scene.add(g);return{g,a,v:9,life:1.6,enemy:e}}
function updateShots(dt){for(let i=SHOTS.length-1;i>=0;i--){const s=SHOTS[i],g=s.g;s.life-=dt;g.position.x+=Math.sin(s.a)*s.v*dt;g.position.z+=Math.cos(s.a)*s.v*dt;if(!s.arrow)g.rotation.y+=dt*9;let end=s.life<=0;
 if(s.enemy){if(Math.hypot(g.position.x-P.x,g.position.z-P.z)<.9&&g.position.y<P.y+2.2&&g.position.y>P.y){hurtPlayer(s.enemy.d.atk,s.enemy);end=true}}
 else{for(const e of MOBS){if(e.dead||(s.done&&s.done.has(e)))continue;if(Math.hypot(e.x-g.position.x,e.z-g.position.z)<(e.d.boss?1.8:.9)){if(s.blast){end=true}else{damageMob(e,s.mult,s.el);if(s.pierce)(s.done||(s.done=new Set())).add(e);else end=true}break}}
  if(blocked(g.position.x,g.position.z,.1))end=true;
  if(end&&s.blast){ring(g.position.x,g.position.y-1,g.position.z,s.blast,s.col);burst(g.position.x,g.position.y,g.position.z,s.col,20,6,.22);for(const e of MOBS)if(!e.dead&&Math.hypot(e.x-g.position.x,e.z-g.position.z)<s.blast)damageMob(e,s.mult,s.el)}}
 if(end){scene.remove(g);SHOTS.splice(i,1)}}}
/* ---------- input ---------- */
const keys={},stick={x:0,y:0,id:null};
const cam={yaw:0,pitch:.82,dist:13,d:13,tx:0,ty:1,tz:14};let shake=0;
function moveInput(){let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);if(stick.id!==null){x=stick.x;y=stick.y}const l=Math.hypot(x,y);if(l<.15)return null;const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),nx=x/Math.max(1,l),ny=y/Math.max(1,l);return[nx*c+ny*s,-nx*s+ny*c,Math.min(1,l)]}
addEventListener('keydown',e=>{if(!S||ui.creating)return;if(e.code==='Tab'){e.preventDefault();ui.toggle('inv');return}if(e.code==='Escape'){ui.open?ui.close():ui.show('menu');return}if(e.repeat){return}keys[e.code]=1;
 if(e.code==='Space'){e.preventDefault();jump()}if(e.code==='KeyE')interact();if(e.code==='KeyQ')cast(0);const n=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);if(n>=0)cast(n);if(e.code==='KeyC'||e.code==='ControlLeft')dodge();if(e.code==='KeyR')parry();if(e.code==='KeyK')ui.toggle('skills');if(e.code==='KeyJ'){P.holding=true;P.charge=0}if(e.code==='KeyH')drink('potion')});
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='KeyJ')release()});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;P.holding=false;P.charge=0});
function release(){if(!P.holding)return;P.holding=false;const h=P.charge>.45;P.charge=0;attack(h)}
const cvs=renderer.domElement,ptr=new Map();let pinch=0;
cvs.addEventListener('contextmenu',e=>e.preventDefault());
cvs.addEventListener('pointerdown',e=>{if(!S)return;try{cvs.setPointerCapture(e.pointerId)}catch(_){}
 if(e.pointerType==='touch'&&e.clientX<innerWidth*.42&&stick.id===null){stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.x=stick.y=0;const s=$('stick');s.style.left=e.clientX-60+'px';s.style.top=e.clientY-60+'px';s.style.bottom='auto';return}
 ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,drag:false,btn:e.button,touch:e.pointerType==='touch'});if(e.pointerType!=='touch'&&e.button===0){P.holding=true;P.charge=0}});
cvs.addEventListener('pointermove',e=>{if(e.pointerId===stick.id){let x=(e.clientX-stick.ox)/55,y=(e.clientY-stick.oy)/55;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=x;stick.y=y;$('knob').style.transform=`translate(${x*38}px,${y*38}px)`;return}
 const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptr.size===2){const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)cam.dist=clamp(cam.dist-(d-pinch)*.05,7,24);pinch=d;return}
 if(Math.hypot(p.x-p.sx,p.y-p.sy)>8){p.drag=true;P.holding=false;P.charge=0}if(p.drag){cam.yaw-=dx*.007;cam.pitch=clamp(cam.pitch+dy*.004,.45,1.3)}});
const up=e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;$('knob').style.transform='';const s=$('stick');s.style.left=s.style.top=s.style.bottom='';return}const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);pinch=0;if(!p.touch){if(p.btn===0)release();if(p.btn===2&&!p.drag)parry()}};
cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);
cvs.addEventListener('wheel',e=>{e.preventDefault();cam.dist=clamp(cam.dist+Math.sign(e.deltaY)*1.2,7,24)},{passive:false});
function drink(k){if(!S||P.dead)return;const st=stats();if(S[k]<1)return toast('Ne sei senza',1.5);S[k]--;if(k==='potion'){P.hp=Math.min(st.hp,P.hp+st.hp*.45);burst(P.x,P.y+1,P.z,0xff6080,10,3)}else{P.mp=Math.min(st.mana,P.mp+st.mana*.6);burst(P.x,P.y+1,P.z,0x60a0ff,10,3)}beep(500,.2,'sine',.08,300)}
/* ---------- NPC ---------- */
const NPCS=[
 {id:'anziano',n:'Anziano Orso',x:3,z:-5,look:{skin:0xe8b890,cloth:0x7a5ab0,pants:0x4a3a60,eyes:0x304060,hair:0xe8e8f0,style:1},eq:{weapon:'bastone',cape:'mantello'}},
 {id:'mercante',n:'Mercante Nilo',x:-7,z:2.6,look:{skin:0xd89a70,cloth:0xd8603c,pants:0x5a3a2a,eyes:0x302010,hair:0x301c10,style:0},eq:{helmet:'elmo_cuoio',boots:'stivali'}},
 {id:'fabbro',n:'Fabbro Bruna',x:8.4,z:2.6,look:{skin:0xc88860,cloth:0x6a6a7a,pants:0x3a3444,eyes:0x302010,hair:0xc0502c,style:2},eq:{weapon:'martello',gloves:'guanti',boots:'stivali'}},
 {id:'cacciatrice',n:'Cacciatrice Lia',x:19,z:9,look:{skin:0xf0c4a0,cloth:0x3c8c4c,pants:0x4a3c2a,eyes:0x206030,hair:0xf0b040,style:2},eq:{weapon:'arco_corto',cape:'mantello',boots:'stivali'}}];
const NPC_MODEL={anziano:['Mage',null],mercante:['Barbarian',0xd8603c],fabbro:['Barbarian',0x555566],cacciatrice:['Rogue',0x3c8c4c]};
for(const n of NPCS){const [mod,t]=NPC_MODEL[n.id];n.m=actor(mod,.76);if(t!==null)n.m.tint(/_(Body|ArmLeft|ArmRight)$/,t,.55);n.m.show(HEADGEAR,true);if(n.id==='fabbro')n.m.weapon(ITEMS.martello);if(n.id==='cacciatrice')n.m.weapon(ITEMS.arco_corto);if(n.id==='anziano')n.m.weapon(ITEMS.bastone);n.y=terrain(n.x,n.z);n.m.root.position.set(n.x,n.y,n.z);scene.add(n.m.root);solid(n.x,n.z,.3,.3,2);const d=document.createElement('div');d.className='npc';d.textContent=n.n;floats.appendChild(d);n.el=d}
let near=null;
function findNear(){near=null;let bd=3.2;const test=(x,z,o)=>{const d=Math.hypot(x-P.x,z-P.z);if(d<bd){bd=d;near=o}};for(const n of NPCS)test(n.x,n.z,{t:'npc',o:n,label:'Parla con '+n.n});for(const c of CHESTS)if(!S.chests[c.id])test(c.x,c.z,{t:'chest',o:c,label:'Apri il forziere'})}
function interact(){if(!S||ui.open||P.dead||!near)return;if(near.t==='npc'){const n=near.o;n.m.root.rotation.y=Math.atan2(P.x-n.x,P.z-n.z);ui.show('npc',n)}else{const c=near.o;S.chests[c.id]=1;S.gold+=c.gold;give(c.item);toast('Forziere: '+ITEMS[c.item].n+' e '+c.gold+' oro',3);burst(c.x,c.m.position.y+1,c.z,0xffd34d,20,5);beep(700,.3,'square',.06,400);saveState()}}
function give(id){if(S.inv.includes(id)){const g=Math.ceil(ITEMS[id].price/3);S.gold+=g;toast('Doppione di '+ITEMS[id].n+': venduto per '+g+' oro',2)}else S.inv.push(id)}
/* ---------- ciclo ---------- */
function updatePlayer(dt){const st=stats();P.t+=dt;P.inv-=dt;P.parry-=dt;P.parryCd-=dt;P.comboT-=dt;P.counter-=dt;P.hurt=Math.max(0,P.hurt-dt);for(const k in P.cds)P.cds[k]-=dt;
 if(P.holding){P.charge+=dt}
 P.mp=Math.min(st.mana,P.mp+dt*(1.5+S.attr.int*.15));
 const m=(!ui.open&&!P.dead)?moveInput():null;const run=m&&(keys.ShiftLeft||keys.ShiftRight||(stick.id!==null&&m[2]>.92));
 if(P.sta<=0)P.tired=true;if(P.sta>st.sta*.25)P.tired=false;
 const running=run&&!P.tired;P.sprint=running?P.sprint+dt:0;const sprint=P.sprint>1.5;
 if(running)P.sta-=dt*(sprint?1.6:1)*(Math.hypot(P.x,P.z-6)<VILLAGE.r?.25:1);else P.sta=Math.min(st.sta,P.sta+dt*7);
 let spd=(running?(sprint?8.6:6.6):3.6)*st.speed;if(P.swim)spd*=.55;if(P.atk>=0)spd*=.3;if(P.charge>.45||P.parry>0)spd*=.35;
 if(P.dodge>0){P.dodge+=dt/.42;moveEnt(P,P.dx*P.dodgeLen*dt,P.dz*P.dodgeLen*dt,.4);if(P.dodge>=1)P.dodge=0}
 else if(m){moveEnt(P,m[0]*spd*dt,m[1]*spd*dt,.4);if(P.atk<0){let d=Math.atan2(m[0],m[1])-P.face;d=Math.atan2(Math.sin(d),Math.cos(d));P.face+=d*Math.min(1,dt*14)}P.phase+=dt*spd*2.1}
 P.move+=((m?clamp(spd/6.6,.45,1.1):0)-P.move)*Math.min(1,dt*10);
 const gy=groundAt(P.x,P.z),floor=Math.max(gy,SEA-1);P.swim=gy<SEA-.9&&P.y<=SEA-.2;
 P.vy-=20*dt;P.y+=P.vy*dt;if(P.y<=floor+.01||(!P.air&&P.y-floor<.7)){P.y=floor;P.vy=0;P.air=false}else P.air=true;
 if(P.atk>=0){P.atk+=dt/P.atkDur;if(!P.hit&&P.atk>.45){P.hit=true;strike()}if(P.atk>=1){P.atk=-1;P.comboT=.45}}
 if(P.dead)P.dead+=dt;
 hero.root.position.set(P.x,P.y,P.z);hero.root.rotation.y=P.face;
 animHuman(hero,{t:P.t,phase:P.phase,move:P.move,air:P.air,swim:P.swim,atk:P.atk,combo:P.combo,kind:ITEMS[S.eq.weapon].kind,charge:P.charge>.45,parry:P.parry>0,dodge:P.dodge,hurt:P.hurt,dead:P.dead});
 if(P.charge>.45&&Math.random()<.4)burst(P.x,P.y+1.5,P.z,0xffe080,1,2,.09)}
function updateWorld(dt,t){
 separate(dt);
 for(const e of MOBS){const far=Math.hypot(e.x-P.x,e.z-P.z)>55;e.m.root.visible=!far&&!(e.dead>3);if(!far||e.dead||e.state!=='idle'||e.hp<e.max)ai(e,dt);
  let show=false;if(e.m.root.visible){e.y=terrain(e.x,e.z);e.m.root.position.set(e.x,e.y,e.z);e.m.root.rotation.y=e.face;e.kind={bandit:'axe',skeleton:'sword',archer:'staff',minion:'axe',goblin:'dagger',boss:'great'}[e.type];e.parry=e.block>0;e.dodge=e.hop;animCreature(e.m,e);
   if(!e.dead&&!e.d.boss&&Math.hypot(e.x-P.x,e.z-P.z)<18){const v=new THREE.Vector3(e.x,e.y+(e.type==='human'?2.3:2.1),e.z).project(camera);if(v.z<1){show=true;e.bar.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px) translate(-50%,-100%)`;e.bar.querySelector('u').style.width=e.hp/e.max*100+'%'}}}
  e.bar.style.display=show&&!ui.open?'':'none'}
 for(let i=MOBS.length-1;i>=0;i--){const e=MOBS[i];if(e.temp&&e.dead>3){scene.remove(e.m.root);e.bar.remove();MOBS.splice(i,1)}}
 for(const n of NPCS){animHuman(n.m,{t,atk:-1,move:0});const v=new THREE.Vector3(n.x,n.y+2.4,n.z).project(camera),show=!ui.open&&v.z<1&&Math.hypot(n.x-P.x,n.z-P.z)<20;n.el.style.display=show?'block':'none';if(show){const q=QUESTS.find(q=>q.who===n.id&&(!S.q[q.id]||!S.q[q.id].done));const mark=!q?'':!S.q[q.id]?'❗ ':S.q[q.id].n>=q.need?'✅ ':'';n.el.textContent=mark+n.n;n.el.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px) translate(-50%,-100%)`}}
 for(let i=DROPS.length-1;i>=0;i--){const d=DROPS[i];d.t+=dt;const dist=Math.hypot(d.x-P.x,d.z-P.z);if(d.t>.6&&dist<3.5){d.x+=(P.x-d.x)*dt*6;d.z+=(P.z-d.z)*dt*6}d.q.position.set(d.x,groundAt(d.x,d.z)+.6+Math.sin(d.t*4)*.15,d.z);d.q.rotation.y+=dt*3;
  if(d.t>.6&&dist<1&&!P.dead){if(d.kind==='gold'){S.gold+=d.val;floatText(P.x,P.y+2,P.z,'+'+d.val+' oro','#ffd34d')}else if(d.kind==='potion'){S.potion++;floatText(P.x,P.y+2,P.z,'+1 pozione','#ff8090')}else{toast('Bottino: '+ITEMS[d.val].n+' ('+RAR[ITEMS[d.val].rar][0]+')',3);give(d.val)}beep(800,.1,'square',.04,300);scene.remove(d.q);DROPS.splice(i,1)}else if(d.t>90){scene.remove(d.q);DROPS.splice(i,1)}}
 for(const c of CRYSTALS){const got=S.crystals[c.i];c.m.visible=!got;if(!got){c.m.rotation.y+=dt;if(Math.hypot(c.x-P.x,c.z-P.z)<1.4){S.crystals[c.i]=1;progress('crystal');toast('Cristallo raccolto',1.5);burst(c.x,c.m.position.y,c.z,0x7affea,14,4);beep(1000,.2,'sine',.08,500);
   /* missione accettata dopo: si contano anche quelli già presi */saveState()}}}
 for(const c of CHESTS)c.m.scale.y=S.chests[c.id]?.6:1;
 }
const TOP=[new THREE.Color(0x101a50),new THREE.Color(0x3f8fe8)],HOR=[new THREE.Color(0x3a4a90),new THREE.Color(0xbfe6ff)],DUSK=new THREE.Color(0xffa070),DTOP=new THREE.Color(0x6a58b8);
function updateSky(){const h=gameHour(),k=clamp(Math.cos((h-13)/12*Math.PI)*1.6+.5,0,1),dusk=Math.max(0,1-Math.abs(k-.45)*2.4);
 skyU.top.value.copy(TOP[0]).lerp(TOP[1],k).lerp(DTOP,dusk*.5);skyU.hor.value.copy(HOR[0]).lerp(HOR[1],k).lerp(DUSK,dusk*.8);
 const day=k>.25,a=((day?h-6:(h+6)%24)/12)*Math.PI;skyU.sunDir.value.set(Math.cos(a),Math.max(.12,Math.sin(a)*.8),-.55).normalize();skyU.sunCol.value.setHex(day?0xfff0c0:0xc8d8ff);skyU.night.value=clamp(1-k*2,0,1);
 scene.fog.color.copy(skyU.hor.value);scene.background.copy(skyU.hor.value);
 hemi.intensity=.6-.04*k;hemi.color.setHex(k<.3?0x93a6ff:0xdaeeff);hemi.groundColor.setHex(k<.3?0x3a3560:0x7a6a48);
 sun.intensity=.42+.28*k;sun.color.setHex(k<.3?0x9ab4ff:dusk>.4?0xffb878:0xfff2d2);sun.position.set(P.x+24,34,P.z+16);sun.target.position.set(P.x,0,P.z);
 for(const l of world.lamps)l.material.opacity=clamp(1-k*1.8,0,1)*.85;
 world.water.userData.u.uSky.value.copy(skyU.hor.value);world.water.userData.u.uLight.value=.55+.45*k;
 world.flies.material.opacity=clamp(1-k*2,0,1);world.flies.position.y=Math.sin(T*1.3)*.25;world.clouds.position.x=(T*.6)%60-30}
function updateCamera(dt){const foes=MOBS.filter(e=>!e.dead&&e.state==='chase'&&Math.hypot(e.x-P.x,e.z-P.z)<14);
 let tx=P.x,tz=P.z,want=cam.dist;if(foes.length){const f=foes.find(e=>e.d.boss)||foes[0];tx+=(f.x-P.x)*.25;tz+=(f.z-P.z)*.25;want=Math.max(want,f.d.boss?19:14)}
 const k=Math.min(1,dt*8);cam.tx+=(tx-cam.tx)*k;cam.ty+=(P.y+1.2-cam.ty)*k;cam.tz+=(tz-cam.tz)*k;
 const cp=Math.cos(cam.pitch),dir=[Math.sin(cam.yaw)*cp,Math.sin(cam.pitch),Math.cos(cam.yaw)*cp];
 let max=want;for(let d=1.5;d<want;d+=.4){const x=cam.tx+dir[0]*d,y=cam.ty+dir[1]*d,z=cam.tz+dir[2]*d;const c=blocked(x,z,.3);if((c&&c.hw>.5&&y<c.h+terrain(c.x,c.z))||y<terrain(x,z)+.4){max=Math.max(3.5,d-.5);break}}
 cam.d+=(max-cam.d)*Math.min(1,dt*(max<cam.d?12:3));
 shake=Math.max(0,shake-dt);camera.position.set(cam.tx+dir[0]*cam.d+rand(-shake,shake),cam.ty+dir[1]*cam.d+rand(-shake,shake),cam.tz+dir[2]*cam.d);camera.lookAt(cam.tx,cam.ty,cam.tz)}
let last=performance.now(),T=0,auto=0;
function step(dt){T+=dt;uTime.value=T;sky.position.copy(camera.position);if(S&&!ui.creating){if(!ui.open){updatePlayer(dt);updateWorld(dt,T);updateShots(dt);findNear();auto+=dt;if(auto>10){auto=0;persist()}}updateSky();updateCamera(dt);updateFx(dt);ui.hud()}else{updateSky();if(hero){hero.root.position.set(0,.3,14);hero.root.rotation.y=Math.sin(T*.5)*.6;animHuman(hero,{t:T,move:0,atk:-1})}camera.position.set(0,2.4,19);camera.lookAt(innerWidth>innerHeight?-1.5:0,innerWidth>innerHeight?1.1:.2,14)}renderer.render(scene,camera)}
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;step(dt);requestAnimationFrame(loop)}
function persist(){if(!S)return false;S.hp=Math.max(1,P.hp);S.mp=P.mp;S.x=P.x;S.z=P.z;S.opt.zoom=cam.dist;return saveState()}
addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()});
function startGame(state){S=state;P.x=S.x;P.z=S.z;P.y=groundAt(P.x,P.z);const st=stats();P.hp=clamp(S.hp,1,st.hp);P.mp=clamp(S.mp,0,st.mana);P.sta=st.sta;P.dead=0;cam.dist=S.opt.zoom;cam.tx=P.x;cam.tz=P.z;renderer.shadowMap.enabled=!!S.opt.shadow;sun.castShadow=!!S.opt.shadow;redress();if(!MOBS.length)populate();document.body.classList.add('play');persist()}
