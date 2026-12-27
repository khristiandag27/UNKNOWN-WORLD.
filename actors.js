/* attori: modelli KayKit animati e creature procedurali */
'use strict';
const mats={};const mat=c=>mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c}));
function part(parent,geo,col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){const m=new THREE.Mesh(GEO[geo],mat(col));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;parent.add(m);return m}
const grp=(parent,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g};
/* armi: modelli del pacchetto dove esistono, altrimenti costruite a pezzi */
const WMODEL={sword:'sword_1handed',gold:'sword_1handed',great:'sword_2handed',axe:'axe_1handed',dagger:'dagger',staff:'staff'};
function weaponModel(it){const g=new THREE.Group(),c=it.col,k=it.kind,wood=0x7a4a2a,gold=0xe8b84a;
 if(WMODEL[k]&&MODELS.weapons){const src=MODELS.weapons.scene.getObjectByName(WMODEL[k]).clone(true);
  src.traverse(o=>{if(o.isMesh){o.castShadow=true;o.material=o.material.clone();if(it.rar>=2||k==='gold'){o.material.color.setHex(c).lerp(new THREE.Color(0xffffff),.45);o.material.emissive=new THREE.Color(c);o.material.emissiveIntensity=it.rar>=3?.22:.08}}});
  src.position.set(0,0,0);g.add(src);return g}
 if(k==='spear'){part(g,'cyl',wood,0,.35,0,.09,2.3,.09);part(g,'cone4',c,0,1.72,0,.24,.5,.12);part(g,'cyl',gold,0,1.46,0,.15,.08,.15)}
 else if(k==='hammer'){part(g,'cyl',wood,0,.35,0,.11,1.5,.11);part(g,'box',c,0,1.15,0,.75,.42,.42);part(g,'box',gold,0,1.15,0,.16,.48,.48)}
 else if(k==='bow'){part(g,'box',c,0,0,.16,.08,.55,.09);for(const s of[-1,1]){part(g,'box',c,0,s*.46,.06,.07,.48,.08,s*-.42);part(g,'box',0xf4f4f4,0,s*.33,-.05,.015,.68,.015)}}
 return g}
const PALETTE={guerriero:'Barbarian',paladino:'Knight',mago:'Mage',assassino:'Rogue_Hooded',arciere:'Rogue'};
const HEADGEAR=/_(Helmet|Hat)$/,CAPE=/_(Cape|Cloak)$/,HAND=/^(1H_|2H_|Knife|Throwable|Mug|Spellbook|.*_Shield)/;
const ONESHOT=/Attack|Shoot|Death|Hit|Dodge|Throw|Raise|Block$/;
/* personaggio con scheletro: ogni componente (testa, busto, braccia, gambe, elmo, mantello, arma) è una mesh separata */
function actor(model,scale){
 const src=MODELS[model],root=new THREE.Group(),obj=THREE.SkeletonUtils.clone(src.scene);obj.scale.setScalar(scale);root.add(obj);
 const meshes=[];obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;o.material=o.material.clone();o.material.skinning=o.isSkinnedMesh;o.userData.base=o.material.color.clone();meshes.push(o)}});
 const mixer=new THREE.AnimationMixer(obj),acts={},clips={};for(const c of src.animations)clips[c.name]=c;
 const hand=obj.getObjectByName('handslotr')||obj.getObjectByName('handr'),off=obj.getObjectByName('handslotl')||obj.getObjectByName('handl');
 /* le armi già presenti nel modello restano nascoste: si usa quella equipaggiata */
 obj.traverse(o=>{if(HAND.test(o.name))o.visible=false});
 const holder=new THREE.Group();holder.scale.setScalar(1);if(hand)hand.add(holder);
 return{type:'human',root,obj,meshes,mixer,acts,clips,holder,off,cur:null,last:null,
  act(n){if(!acts[n]&&clips[n]){const a=mixer.clipAction(clips[n]);a.play();a.setEffectiveWeight(0);acts[n]=a}return acts[n]},
  tint(re,col,k){for(const m of meshes)if(re.test(m.name)){m.material.color.copy(m.userData.base);if(col!==null)m.material.color.lerp(new THREE.Color(col),k)}},
  show(re,v){obj.traverse(o=>{if(re.test(o.name))o.visible=v})},
  weapon(it){holder.clear();if(it)holder.add(weaponModel(it))}}
}
/* clip desiderata in base allo stato; t (0..1) serve alle azioni sincronizzate col colpo */
function animHuman(m,a){
 const dt=m.last===null?0:clamp(a.t-m.last,0,.1);m.last=a.t;let n='Idle',t=null,speed=1,fade=12;
 if(a.dead){n='Death_A';t=Math.min(.999,a.dead*.9)}
 else if(a.rise>=0){n='Spawn_Ground_Skeletons';t=a.rise}
 else if(a.dodge>0){n='Dodge_Forward';t=Math.min(.999,a.dodge);fade=30}
 else if(a.atk>=0){const k=a.kind;fade=28;t=Math.min(.999,a.atk);
  n=k==='bow'?'2H_Ranged_Shoot':k==='staff'?'Spellcast_Shoot':k==='spear'?'1H_Melee_Attack_Stab':k==='great'?(a.combo===2?'2H_Melee_Attack_Spin':'2H_Melee_Attack_Slice'):k==='hammer'?'2H_Melee_Attack_Chop':k==='axe'?'1H_Melee_Attack_Chop':['1H_Melee_Attack_Slice_Diagonal','1H_Melee_Attack_Slice_Horizontal','1H_Melee_Attack_Chop'][a.combo||0]}
 else if(a.charge){n='Spellcast_Raise';t=.6}
 else if(a.parry){n='Blocking'}
 else if(a.hurt>.05){n='Hit_A';t=clamp(1-a.hurt*3,0,.99);fade=30}
 else if(a.air){n='Jump_Idle'}
 else if(a.swim){n='Walking_A';speed=.7}
 else if(a.strafe){n=a.strafe>0?'Running_Strafe_Left':'Running_Strafe_Right';speed=.75}
 else if(a.move>.7){n='Running_A';speed=clamp(a.move*1.15,.8,1.4)}
 else if(a.move>.08){n='Walking_A';speed=clamp(a.move*2,.8,1.6)}
 else if(a.sit)n='Sit_Floor_Idle';
 const act=m.act(n)||m.act('Idle');
 if(m.cur!==act){if(t!==null)act.time=0;m.cur=act}
 for(const k in m.acts){const x=m.acts[k],w=x.getEffectiveWeight(),goal=x===act?1:0;x.setEffectiveWeight(dt?w+(goal-w)*Math.min(1,dt*fade):goal);if(x!==act&&x.getEffectiveWeight()<.01)x.setEffectiveWeight(0)}
 if(t!==null){act.timeScale=0;act.time=t*act.getClip().duration}else{act.timeScale=speed}
 m.mixer.update(dt);
 m.obj.rotation.x=a.swim?1.1:0;m.obj.position.y=a.swim?-.2:0;
}
/* creature */
const HUM={goblin:{m:'Rogue',s:.6,tint:0x55d040,k:.62,w:'pugnale'},skeleton:{m:'Skeleton_Warrior',s:.78,w:'spada_villaggio'},archer:{m:'Skeleton_Mage',s:.76,w:'bastone'},minion:{m:'Skeleton_Minion',s:.7,w:'ascia'},bandit:{m:'Rogue_Hooded',s:.8,tint:0x8a3050,k:.45,w:'ascia'},boss:{m:'Knight',s:1.75,tint:0x3a2a5a,k:.68,w:'spezzacorona'}};
function creature(type){
 if(HUM[type]){const c=HUM[type],h=actor(c.m,c.s);if(c.tint!==undefined)h.tint(/./,c.tint,c.k);h.weapon(ITEMS[c.w]);
  if(type==='bandit')h.show(CAPE,true);
  if(type==='boss'){const sh=MODELS.weapons.scene.getObjectByName('shield_spikes').clone(true);if(h.off)h.off.add(sh);
   for(const m of h.meshes){m.material.emissive=new THREE.Color(0x33061c)}
   const a=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff2a70,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));a.scale.set(6,6,1);a.position.y=2;h.root.add(a)}
  return{type:'human',root:h.root,h}}
 const root=new THREE.Group(),b=grp(root),legs=[],wings=[];
 if(type==='slime'){const s=part(b,'blob',0x4fe0a0,0,.5,0,1.35,1,1.35);s.material=new THREE.MeshPhongMaterial({color:0x3fd890,transparent:true,opacity:.8,shininess:90,specular:0xffffff});part(b,'blob',0xd8fff0,0,.45,0,.45,.4,.45);for(const x of[-.22,.22]){part(b,'ball',0x10202a,x,.62,.6,.16,.24,.1);part(b,'ball',0xffffff,x+.03,.68,.66,.06,.06,.04)}}
 else if(type==='wolf'||type==='wisp'){const c=type==='wisp'?0x5ac8ff:0x6a6478,d=type==='wisp'?0xd8f4ff:0x3a3648,l2=type==='wisp'?0xffffff:0xb8b0c0;
  part(b,'ball',c,0,.82,.32,.78,.82,.86);part(b,'ball',c,0,.76,-.42,.58,.6,.9);part(b,'ball',l2,0,.66,.46,.55,.55,.55);
  const hd=grp(b,0,1.18,.78);part(hd,'ball',c,0,0,0,.56,.52,.54);part(hd,'cone',l2,0,-.08,.36,.32,.46,.28,Math.PI/2);part(hd,'ball',0x14101c,0,-.06,.6,.13,.11,.1);
  for(const s of[-1,1]){part(hd,'cone4',d,s*.18,.34,-.04,.2,.38,.12,0,0,-s*.25);part(hd,'ball',0xffc820,s*.14,.07,.24,.1,.07,.07)}
  part(b,'cone',d,0,1,-1,.34,.9,.34,-1.95);part(b,'ball',d,0,.98,.55,.66,.6,.5);
  for(const x of[-.24,.24])for(const z of[-.6,.42]){const l=grp(b,x,.68,z);part(l,'taper',c,0,-.18,0,.24,.4,.26);part(l,'taper',d,0,-.48,.02,.15,.34,.16);part(l,'ball',d,0,-.66,.07,.19,.1,.26);legs.push(l)}
  if(type==='wisp'){for(let i=0;i<5;i++)part(b,'oct',0xaaf0ff,0,1.3-i*.04,.35-i*.32,.18,.55,.18,-.5);const g=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0x50c8ff,opacity:.55,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));g.scale.set(3.4,3.4,1);g.position.y=.9;b.add(g)}}
 else if(type==='spider'){part(b,'ball',0x3a2458,0,.82,-.55,1.25,1.05,1.45);part(b,'ball',0x4c3070,0,.68,.42,.82,.66,.85);for(const s of[-1,1]){part(b,'ball',0xff3050,s*.12,.76,.82,.14,.14,.08);part(b,'ball',0xff3050,s*.26,.86,.76,.09,.09,.06);part(b,'cone',0xe8e0d0,s*.14,.45,.8,.11,.28,.11,Math.PI)}part(b,'ball',0xff9030,0,1.33,-.55,.45,.12,.6);
  for(const s of[-1,1])for(let i=0;i<4;i++){const l=grp(b,s*.32,.68,.44-i*.27);part(l,'taper',0x2a1a40,s*.42,.22,0,.14,.95,.14,0,0,-s*1.05);part(l,'cone',0x2a1a40,s*.95,-.12,0,.13,1.15,.13,0,0,Math.PI-s*-.28);legs.push(l)}}
 else if(type==='bat'){b.position.y=1.5;part(b,'ball',0x5a3a80,0,0,0,.64,.6,.58);for(const s of[-1,1]){part(b,'cone4',0x5a3a80,s*.2,.4,0,.19,.42,.12,0,0,-s*.3);part(b,'ball',0xffe040,s*.13,.07,.28,.12,.12,.06);part(b,'cone',0xffffff,s*.07,-.17,.27,.05,.13,.05,Math.PI);const w=grp(b,s*.24,.04,0);part(w,'taper',0x3a2460,s*.45,0,0,.09,.95,.09,0,0,s*1.57);for(let i=0;i<3;i++)part(w,'cone4',0x6a40a0,s*(.3+i*.32),-.02,-.22,.34,.62-i*.08,.03,-1.57);wings.push(w)}}
 return{root,type,b,legs,wings}
}
function animCreature(m,a){const t=a.t;
 if(m.type==='human'){animHuman(m.h,a);return}
 const b=m.b;b.rotation.set(0,0,0);b.scale.set(1,1,1);
 if(m.type==='slime'){const s=Math.sin(a.phase*1.2+t*3)*.12;b.scale.set(1-s*.6,1+s,1-s*.6);b.position.y=a.move*Math.abs(Math.sin(a.phase))*.5}
 else if(m.type==='bat'){b.position.y=1.4+Math.sin(t*4)*.2;m.wings.forEach((w,i)=>w.rotation.z=Math.sin(t*16)*.7*(i?1:-1))}
 else{b.position.y=Math.abs(Math.sin(a.phase))*a.move*.08;m.legs.forEach((l,i)=>{const v=Math.sin(a.phase*(m.type==='spider'?1.6:1)+((i*3)%4<2?0:Math.PI))*a.move*.7;if(m.type==='spider')l.rotation.y=v*.6;else l.rotation.x=v})}
 if(a.atk>=0){const u=Math.sin(a.atk*Math.PI);b.position.z=u*.8;b.rotation.x=a.atk<.45?-.35:u*.25;if(a.atk<.45)b.scale.set(1.06,.92,1.06)}else b.position.z=0;
 if(a.hurt>0)b.rotation.x=-a.hurt;
 if(a.dead){const k=Math.min(1,a.dead*2);b.scale.set(1+k*.3,1-k*.85,1+k*.3);b.position.y=m.type==='bat'?1.4*(1-k):0}
}
let _glow=null;function glowTex(){if(_glow)return _glow;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return _glow=new THREE.CanvasTexture(c)}
