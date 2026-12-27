/* geometria modulare e regione Greenhaven */
'use strict';
const SEA=-0.7;
const C3=c=>new THREE.Color(c);
/* accumulatore di triangoli con colore per vertice */
class Builder{
 constructor(){this.p=[];this.c=[]}
 tri(a,b,c,col){const k=C3(col);for(const v of[a,b,c]){this.p.push(v[0],v[1],v[2]);this.c.push(k.r,k.g,k.b)}}
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
 geo(g,col,x,y,z,ry=0,sx=1,sy=1,sz=1,rx=0,rz=0){const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
  const n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);const a=n.attributes.position.array,k=C3(col);for(let i=0;i<a.length;i+=3){this.p.push(a[i],a[i+1],a[i+2]);this.c.push(k.r,k.g,k.b)}n.dispose()}
 box(x,y,z,w,h,d,col,ry=0,rz=0){this.geo(GEO.box,col,x,y,z,ry,w,h,d,0,rz)}
 mesh(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return new THREE.Mesh(g,MAT)}
}
const MAT=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
MAT.flatShading=true;
const GEO={box:new THREE.BoxGeometry(1,1,1),cone:new THREE.ConeGeometry(.5,1,6),cone4:new THREE.ConeGeometry(.707,1,4),cyl:new THREE.CylinderGeometry(.5,.5,1,7),ico:new THREE.IcosahedronGeometry(.5,0),oct:new THREE.OctahedronGeometry(.5,0),ball:new THREE.SphereGeometry(.5,14,10),blob:new THREE.SphereGeometry(.5,18,12),taper:new THREE.CylinderGeometry(.5,.32,1,8)};
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const rr=(a,b)=>a+rnd()*(b-a);
const hsh=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);return(hsh(xi,zi)*(1-u)+hsh(xi+1,zi)*u)*(1-v)+(hsh(xi,zi+1)*(1-u)+hsh(xi+1,zi+1)*u)*v}
const riverX=z=>28+Math.sin(z/19)*5;
const VILLAGE={x:0,z:6,r:25},ARENA={x:58,z:-52,r:13},BRIDGE={z:6,w:5};
function terrain(x,z){
 let h=noise(x/17,z/17)*3.2+noise(x/6,z/6)*.7-.8;
 const flat=(cx,cz,r,y)=>{const k=clamp((Math.hypot(x-cx,z-cz)-r)/9,0,1);h=y*(1-k)+h*k};
 flat(VILLAGE.x,VILLAGE.z,VILLAGE.r,.3);flat(ARENA.x,ARENA.z,ARENA.r,1.2);
 const rd=Math.abs(x-riverX(z));if(rd<7)h=Math.min(h,-3+Math.max(0,rd-2.5)*.75);
 const e=Math.max(Math.abs(x),Math.abs(z))-78;if(e>0)h+=e*1.3;
 return h;
}
const bridgeX=()=>riverX(BRIDGE.z);
function groundAt(x,z){const bx=bridgeX();if(Math.abs(z-BRIDGE.z)<BRIDGE.w/2&&Math.abs(x-bx)<8.5){const t=(x-bx)/8.5;return Math.max(terrain(x,z),.3+(1-t*t)*1.1)}return terrain(x,z)}
const COLL=[]; /* {x,z,hw,hd,h} */
const solid=(x,z,hw,hd,h=6)=>COLL.push({x,z,hw,hd,h});
function blocked(x,z,r){for(const c of COLL)if(Math.abs(x-c.x)<c.hw+r&&Math.abs(z-c.z)<c.hd+r)return c;return null}
const WINDOWS=[],LAMPS=[];
const CRYSTALS=[],CHESTS=[{id:'c1',x:-55,z:-48,item:'mantello_notte',gold:90},{id:'c2',x:66,z:44,item:'bastone_brace',gold:50},{id:'c3',x:64,z:-61,item:'martello',gold:120}];
/* unisce le copie dei modelli statici: una sola chiamata di disegno per zona */
const CHUNK={};
function prop(name,x,z,s,ry=0,y=null){const src=MODELS.world.scene.getObjectByName(name);if(!src)return;
 const M=new THREE.Matrix4().compose(new THREE.Vector3(x,y===null?terrain(x,z):y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(s,s,s));
 src.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(src.matrixWorld).invert();
 src.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)));
  const key=Math.floor((x+100)/50)+'_'+Math.floor((z+100)/50)+'_'+o.material.uuid;const c=CHUNK[key]||(CHUNK[key]={p:[],n:[],u:[],m:o.material});
  for(const [a,d] of[['position',c.p],['normal',c.n],['uv',c.u]]){const at=g.attributes[a];for(let i=0;i<at.count;i++){d.push(at.getX(i),at.getY(i));if(at.itemSize>2)d.push(at.getZ(i))}}g.dispose()})}
function flush(scene){for(const k in CHUNK){const c=CHUNK[k],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(c.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(c.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(c.u,2));
 const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:c.m.map,side:c.m.side}));m.castShadow=m.receiveShadow=true;scene.add(m)}}
function building(name,x,z,s,ry,w,d){prop(name,x,z,s,ry);const swap=Math.abs(Math.sin(ry))>.5;solid(x,z,(swap?d:w)*s*.46,(swap?w:d)*s*.46,s*1.5)}
function isPath(x,z){return Math.min(Math.abs(z-6)+(x>-30&&x<48?0:99),Math.abs(x)+(z>-20&&z<52?0:99),Math.hypot(x,z-6)-8,x>40&&x<60?Math.abs(z-6+(x-40)*2.9)/2:99)}
function groundTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 x.fillStyle='#b8b18a';x.fillRect(0,0,256,256);
 let seed=918273;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<5200;i++){const v=(105+rnd()*85)|0;x.fillStyle=`rgba(${v},${v+((rnd()*12)|0)},${v-((rnd()*18)|0)},${.08+rnd()*.16})`;const r=.4+rnd()*2.2;x.beginPath();x.arc(rnd()*256,rnd()*256,r,0,Math.PI*2);x.fill()}
 for(let i=0;i<150;i++){x.strokeStyle='rgba(70,80,48,.10)';x.lineWidth=.5+rnd();x.beginPath();const a=rnd()*256,b=rnd()*256;x.moveTo(a,b);x.lineTo(a+(rnd()-.5)*16,b+(rnd()-.5)*16);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(28,28);t.anisotropy=4;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;return t;
}
function buildGround(scene){
 const g=new THREE.PlaneBufferGeometry(192,192,192,192);g.rotateX(-Math.PI/2);const p=g.attributes.position,col=[];
 const lerp=(a,b,t)=>a.lerp(C3(b),clamp(t,0,1));
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=terrain(x,z);p.setY(i,y);
  const n=noise(x/5,z/5),n2=noise(x/13+9,z/13+4);const k=C3(0x6fb944);lerp(k,0x9ccf4e,(n2-.35)*2);lerp(k,0x4d9c46,(n-.5)*1.8);
  if(x>33)lerp(k,0x2f7c52,(x-33)/8);
  const pd=isPath(x+noise(x,z)-.5,z+noise(z,x)-.5);if(pd<3)lerp(k,0xcaa46c,(3-pd)/1.6);
  if(Math.hypot(x,z-6)<9)lerp(k,(Math.floor(x*.9)+Math.floor(z*.9))%2?0xc8bca8:0xb6aa9a,(9-Math.hypot(x,z-6))/1.5);
  const ad=Math.hypot(x-ARENA.x,z-ARENA.z);if(ad<ARENA.r+2)lerp(k,ad<4||Math.abs(ad-8)<.7?0x5c4a86:0x8d87a8,(ARENA.r+2-ad)/2);
  if(y<SEA+.6)lerp(k,0xe2cf94,(SEA+.6-y)*2.2);if(y<SEA-.6)lerp(k,0x4a7a86,(SEA-.6-y));
  if(y>5)lerp(k,0x8f93a8,(y-5)/2);if(y>10)lerp(k,0xf4f6ff,(y-10)/3);
  k.offsetHSL(0,0,(hsh(x,z)-.5)*.035);col.push(k.r,k.g,k.b)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:groundTexture()}));m.receiveShadow=true;scene.add(m);
}
const uTime={value:0};
function buildGrass(scene){
 const g=new THREE.BufferGeometry(),P=[],C=[],N=[];const base=C3(0x6aae44),tip=C3(0xa6d65c);
 for(let i=0;i<5;i++){const a=i*1.9,r=i?.22:0,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.24+(i%3)*.07,w=.07,dx=Math.cos(a+1.2)*w,dz=Math.sin(a+1.2)*w;
  for(const [vx,vy,vz,c] of[[x-dx,0,z-dz,base],[x+dx,0,z+dz,base],[x+Math.cos(a)*.1,h,z+Math.sin(a)*.1,tip]]){P.push(vx,vy,vz);C.push(c.r,c.g,c.b);N.push(0,1,0)}
  const n=P.length;for(const k of[3,1,2]){const j=k*3;P.push(P[n-j],P[n-j+1],P[n-j+2]);C.push(C[n-j],C[n-j+1],C[n-j+2]);N.push(0,1,0)}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 const m=new THREE.MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{s.uniforms.uTime=uTime;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 wp=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed.x+=sin(uTime*1.8+wp.x*.35+wp.z*.2)*.16*position.y*position.y*4.;')};
 /* a zone, così quelle fuori vista non vengono disegnate */
 const cells={};const d=new THREE.Object3D();
 for(let i=0;i<26000;i++){const x=rr(-72,72),z=rr(-72,72),h=terrain(x,z);if(h<SEA+.7||h>5||isPath(x,z)<2.6||Math.hypot(x-ARENA.x,z-ARENA.z)<ARENA.r+1||blocked(x,z,.3))continue;(cells[(x+100)/24|0+''+'_'+((z+100)/24|0)]||(cells[(x+100)/24|0+''+'_'+((z+100)/24|0)]=[])).push([x,h,z])}
 for(const k in cells){const L=cells[k],geo=g.clone(),im=new THREE.InstancedMesh(geo,m,L.length);let cx=0,cz=0;for(const [x,,z] of L){cx+=x/L.length;cz+=z/L.length}
  L.forEach(([x,h,z],i)=>{d.position.set(x-cx,h,z-cz);d.rotation.y=rr(0,6);const s=rr(.7,1.35);d.scale.set(s,s,s);d.updateMatrix();im.setMatrixAt(i,d.matrix)});
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),26);im.position.set(cx,0,cz);im.receiveShadow=true;scene.add(im)}
}
function buildWater(scene){
 const g=new THREE.PlaneBufferGeometry(24,192,24,192);g.rotateX(-Math.PI/2);const p=g.attributes.position,depth=[];
 for(let i=0;i<p.count;i++)depth.push(SEA-terrain(p.getX(i)+28,p.getZ(i)));g.setAttribute('depth',new THREE.Float32BufferAttribute(depth,1));
 const u={uTime,uSky:{value:C3(0x9fd8ff)},uLight:{value:1}};
 const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:'attribute float depth;uniform float uTime;varying float vD;varying vec3 vP;void main(){vD=depth;vec3 q=position;q.y+=sin(q.x*1.3+uTime*1.7)*.05+sin(q.z*.7-uTime*1.2)*.07;vec4 w=modelMatrix*vec4(q,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform float uTime,uLight;uniform vec3 uSky;varying float vD;varying vec3 vP;void main(){if(vD<-.05)discard;float d=clamp(vD/1.8,0.,1.);vec3 c=mix(vec3(.27,.84,.84),vec3(.07,.33,.66),d);float w=sin(vP.x*2.1+sin(vP.z*1.3+uTime)*1.5+uTime*1.3)*sin(vP.z*1.7-uTime*1.6+sin(vP.x+uTime*.7));c+=smoothstep(.72,.98,w)*.35;float foam=1.-smoothstep(.05,.4,vD+sin(vP.x*5.+vP.z*4.+uTime*3.)*.08);c=mix(c,vec3(1.),foam*.85);vec3 v=normalize(cameraPosition-vP);c=mix(c,uSky,pow(1.-max(v.y,0.),3.)*.6);gl_FragColor=vec4(c*uLight,.72+d*.2+foam*.2);}'});
 const w=new THREE.Mesh(g,m);w.position.set(28,SEA,0);scene.add(w);w.userData.u=u;return w}
function glow(scene,x,y,z,col,s,op){const g=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));g.scale.set(s,s,1);g.position.set(x,y,z);scene.add(g);return g}
function buildWorld(scene){
 buildGround(scene);
 /* villaggio */
 building('building_tavern_red',-13,-7,5.6,0,1.17,1.33);building('building_church_blue',0,-14,6.4,0,1.03,1.16);building('building_home_B_blue',13,-7,5.4,0,.87,1.1);
 building('building_home_B_yellow',-19,8,5.2,Math.PI/2,.87,1.1);building('building_home_A_red',-13,21,5.8,Math.PI,.79,.85);building('building_home_A_green',13,23,5.8,Math.PI,.79,.85);building('building_home_A_blue',20,-17,5.4,-.3,.79,.85);
 building('building_blacksmith_blue',12,-.5,4,-Math.PI/2,1.29,1.25);building('building_market_yellow',-9.5,1,3.4,Math.PI/2,1.8,1.32);building('building_well_blue',0,6,3.4,0,.65,.75);
 building('building_windmill_red',-25,-20,7,.5,1.13,.82);building('building_tower_A_blue',23,17,5,-Math.PI/2,.99,1.15);building('building_tower_B_red',-24,26,4.6,.8,1.2,1.38);
 for(const [n,x,z,s] of[['barrel',-6.5,-4,5],['barrel',-5.4,-4.4,4.4],['crate_A_big',7,-4,5],['crate_B_small',8,-3.4,5],['crate_long_A',15,1.5,4],['sack',-8,5,6],['wheelbarrow',9,19,4.5],['resource_lumber',-19,-2,4],['resource_stone',17,-3,4],['weaponrack',11,3.2,6],['barrel',-16,14,5],['crate_A_big',17,12,5],['tent',55,34,7],['tent',63,39,7],['tent',52,45,7],['crate_long_A',58,42,4],['barrel',60,35,5]]){prop(n,x,z,s,rr(0,6));solid(x,z,.5,.5,1.2)}
 for(const [x,z,n] of[[-4,13,'flag_blue'],[4,13,'flag_red'],[-4,-3,'flag_red'],[4,-3,'flag_blue']])prop(n,x,z,9,Math.PI/2);
 for(let x=-22;x<=22;x+=5.2)if(Math.abs(x)>4)prop('fence_wood_straight',x,31,4.5,Math.PI/2);
 /* lampioni */
 const b=new Builder();
 for(const [x,z] of[[-4,11],[4,11],[-4,1],[4,1],[-11,9],[17,3.4],[2.8,24],[2.8,38],[-2.8,-6],[20,9]]){const y=terrain(x,z);b.geo(GEO.taper,0x2e2a44,x,y+1.2,z,0,.22,2.4,.22);b.box(x,y+2.45,z,.5,.1,.5,0x2e2a44);b.geo(GEO.oct,0xffdf80,x,y+2.75,z,0,.4,.55,.4);b.geo(GEO.cone4,0x2e2a44,x,y+3.12,z,Math.PI/4,.55,.3,.55);solid(x,z,.14,.14,3);LAMPS.push([x,y+2.75,z])}
 /* ponte ad arco */
 const bx=bridgeX();for(let x=bx-8;x<bx+8;x+=.8){const y=groundAt(x+.4,BRIDGE.z);b.box(x+.4,y-.12,BRIDGE.z,.76,.22,BRIDGE.w,(x*5|0)%2?0xb07c48:0x9a6a3a);for(const s of[-1,1])b.box(x+.4,y+.9,BRIDGE.z+s*2.45,.82,.16,.18,0x6d4326);if((x-bx+8)%2.4<.8)for(const s of[-1,1]){b.box(x+.4,y+.45,BRIDGE.z+s*2.45,.24,1.1,.24,0x5a3620);b.geo(GEO.ball,0xd8b060,x+.4,y+1.08,BRIDGE.z+s*2.45,0,.3,.3,.3)}}
 /* boschi */
 const TREES=['tree_single_A','tree_single_B'],BIG=['trees_A_medium','trees_B_medium','trees_A_large','trees_B_large'];
 for(let i=0;i<460;i++){const x=rr(-74,74),z=rr(-74,74),h=terrain(x,z);if(h<SEA+.7||blocked(x,z,1.2))continue;if(Math.hypot(x,z-6)<31||Math.hypot(x-ARENA.x,z-ARENA.z)<ARENA.r+4||isPath(x,z)<3.5||Math.abs(x-riverX(z))<7)continue;
  const east=x>33;if(!east&&rnd()<.55)continue;const s=rr(3.2,4.8);prop(pick(TREES),x,z,s,rr(0,6));solid(x,z,s*.1,s*.1,s)}
 for(let i=0;i<70;i++){const x=rr(-90,90),z=rr(-90,90);if(Math.max(Math.abs(x),Math.abs(z))<74)continue;prop(pick(BIG),x,z,rr(5,7),rr(0,6))}
 for(let i=0;i<34;i++){const a=i/34*6.283+rr(-.05,.05),r=rr(138,158);prop(pick(['mountain_A_grass_trees','mountain_B_grass_trees','mountain_C_grass']),Math.cos(a)*r,Math.sin(a)*r,rr(14,24),rr(0,6),-1)}
 for(let i=0;i<150;i++){const x=rr(-76,76),z=rr(-76,76);if(Math.hypot(x,z-6)<27||terrain(x,z)<SEA||isPath(x,z)<3||blocked(x,z,.5))continue;const s=rr(3,8);prop(pick(['rock_single_A','rock_single_B','rock_single_C','rock_single_D']),x,z,s,rr(0,6))}
 for(let i=0;i<90;i++){const z=rr(-75,75),x=riverX(z)+rr(-3.6,3.6);if(Math.abs(z-6)<5||terrain(x,z)>SEA-.1)continue;rnd()<.5?prop('waterlily_A',x,z,rr(5,8),rr(0,6),SEA+.08):prop('waterplant_A',x,z,rr(4,6),rr(0,6),SEA-.25)}
 /* fiori */
 for(let i=0;i<900;i++){const x=rr(-60,60),z=rr(-60,60),h=terrain(x,z);if(h<SEA+.6||isPath(x,z)<2.4||blocked(x,z,.3))continue;b.box(x,h+.17,z,.04,.34,.04,0x3c8c3a);b.geo(GEO.oct,pick([0xff6fae,0xffd23a,0xb58cff,0xffffff,0x6fd0ff]),x,h+.4,z,rr(0,3),.2,.12,.2)}
 /* rovine */
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;if(i===5)continue;const x=ARENA.x+Math.cos(a)*(ARENA.r+1),z=ARENA.z+Math.sin(a)*(ARENA.r+1),y=terrain(x,z),h=rr(2,5.5);b.geo(GEO.cyl,0xb4aec8,x,y+h/2,z,a,1.1,h,1.1);b.geo(GEO.cyl,0x8a84a6,x,y+.25,z,a,1.7,.5,1.7);b.box(x,y+h+.15,z,1.6,.35,1.6,0x8a84a6,a+.2);solid(x,z,.7,.7,h);if(i%3===0){b.geo(GEO.oct,0xff4d8a,x,y+h+.8,z,0,.45,.7,.45);glow(scene,x,y+h+.8,z,0xff3080,2.6,.5)}}
 prop('building_destroyed',ARENA.x+1,ARENA.z-18,5.5,.2);solid(ARENA.x+1,ARENA.z-18,3.6,3,5);
 for(let i=0;i<26;i++){const x=ARENA.x+rr(-20,20),z=ARENA.z+rr(-18,20);if(Math.hypot(x-ARENA.x,z-ARENA.z)<ARENA.r+2.5)continue;b.box(x,terrain(x,z)+.3,z,rr(.6,2),rr(.4,1),rr(.6,1.4),0x9d98b0,rr(0,3),rr(-.3,.3))}
 /* grotta segreta */
 for(let i=0;i<9;i++){const a=-.3+i/8*(Math.PI+.6),x=-55+Math.cos(a)*5,z=-48-Math.sin(a)*5;prop(pick(['rock_single_C','rock_single_D']),x,z,17,i);solid(x,z,1.5,1.5,4)}
 for(const s of[-1,0,1]){const x=-55+s*2.4,y=terrain(x,-51);b.geo(GEO.oct,0x66ffe0,x,y+.7,-51,s,.6,1.5,.6);glow(scene,x,y+.9,-51,0x40ffd0,2.4,.5)}
 /* nuovo set di rovine/dungeon: pietra modulare, ingresso, scale e torce */
 const stone=0x77738f,edge=0xaaa3bd,dark=0x343047;
 // ingresso della cripta segreta presso la grotta
 for(const x of[-59.2,-50.8]){const y=terrain(x,-51);b.box(x,y+2.2,-51,1.35,4.4,1.5,stone);b.box(x,y+4.35,-51,1.7,.45,1.8,edge);b.box(x,y+2.2,-50.18,.16,3.8,.12,dark)}
 b.box(-55,terrain(-55,-51)+4.55,-51,10,.65,1.8,edge);
 b.box(-55,terrain(-55,-51)+2.25,-50.12,6.8,3.7,.18,dark);
 b.box(-55,terrain(-55,-51)+.18,-54,8,.35,7,stone);
 for(let i=0;i<5;i++){const z=-53-i*1.35,y=terrain(-55,z);b.box(-55,y+.12,z,6,.24,1.25,i%2?0x77738f:0x918aa8)}
 for(const x of[-58.6,-51.4]){const y=terrain(x,-50.5);b.geo(GEO.taper,0x51445c,x,y+3.1,-49.8,0,.12,1.5,.12);b.geo(GEO.oct,0xffa64d,x,y+4,-49.8,0,.24,.42,.24);glow(scene,x,y+4,-49.8,0xff8a35,3,.42)}
 // piccola necropoli attorno all'arena: sarcofagi e pilastri spezzati
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2,x=ARENA.x+Math.cos(a)*17,z=ARENA.z+Math.sin(a)*17,y=terrain(x,z);b.box(x,y+.38,z,2.7,.75,1.5,0x77738f,a);b.box(x,y+.82,z,2.95,.18,1.7,0xa7a0b8,a);b.box(x,y+1.05,z,1.2,.12,.65,0x514b68,a)}
 for(let i=0;i<6;i++){const x=ARENA.x-8+i*3.2,z=ARENA.z+17,y=terrain(x,z),h=1.5+(i%3)*.65;b.geo(GEO.cyl,stone,x,y+h/2,z,0,.55,h,.55);b.box(x,y+h,z,.9,.22,.9,edge);b.box(x+(i%2?.28:-.28),y+h+.35,z,.12,.65,.12,dark)}
 const m=b.mesh();m.castShadow=true;m.receiveShadow=true;scene.add(m);flush(scene);
 buildGrass(scene);
 const lamps=LAMPS.map(([x,y,z])=>glow(scene,x,y,z,0xffc860,4,0));
 const water=buildWater(scene);
 const clouds=new THREE.Group();for(let i=0;i<14;i++){const c=MODELS.world.scene.getObjectByName(i%2?'cloud_big':'cloud_small').clone(true);c.traverse(o=>{if(o.isMesh)o.material=new THREE.MeshLambertMaterial({map:o.material.map,fog:false,transparent:true,opacity:.9,emissive:0x506070})});c.position.set(rr(-110,110),rr(30,40),rr(-110,110));c.scale.setScalar(rr(2,4));clouds.add(c)}scene.add(clouds);
 /* lucciole */
 const fp=[];for(let i=0;i<220;i++){const x=rr(-60,70),z=rr(-60,60);fp.push(x,terrain(x,z)+rr(.4,2.4),z)}const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));
 const flies=new THREE.Points(fg,new THREE.PointsMaterial({color:0xfff08a,size:.28,map:glowTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(flies);
 const cm=new THREE.MeshPhongMaterial({color:0x7affea,emissive:0x1a9a80,shininess:100,flatShading:true});[[40,22],[46,-18],[62,2],[52,-38],[70,-48],[44,-60],[68,24]].forEach(([x,z],i)=>{const q=new THREE.Mesh(GEO.oct,cm);q.scale.set(.55,1.1,.55);q.position.set(x,terrain(x,z)+1,z);scene.add(q);const g=glow(scene,0,0,0,0x40ffd0,4,.5);scene.remove(g);g.scale.set(4,2.2,1);q.add(g);CRYSTALS.push({i,x,z,m:q})});
 for(const c of CHESTS){const s=new Builder();s.box(0,.4,0,1.2,.8,.8,0x8a5a34);s.geo(GEO.cyl,0xb07a44,0,.8,0,0,.7,1.26,.82,0,Math.PI/2);for(const x of[-.45,.45])s.box(x,.55,0,.12,1.1,.86,0x4a4458);s.box(0,.7,.45,.2,.3,.08,0xffd34d);c.m=s.mesh();c.m.castShadow=true;c.m.position.set(c.x,terrain(c.x,c.z),c.z);scene.add(c.m);solid(c.x,c.z,.6,.4,1)}
 return{water,clouds,flies,lamps};
}
