/* caricamento dei modelli KayKit (CC0), poi avvio del gioco */
'use strict';
window.createImageBitmap=undefined; /* le texture passano da <img>, permesso dalla pagina */
const MODELS={};
(async()=>{
 const names=['Knight','Barbarian','Mage','Rogue','Rogue_Hooded','Skeleton_Warrior','Skeleton_Minion','Skeleton_Mage','world','weapons'];
 const L=new THREE.GLTFLoader(),el=document.getElementById('loading');let done=0;
 try{
  await Promise.all(names.map(async n=>{const r=await fetch(n+'.glb');if(!r.ok)throw new Error(n+' '+r.status);const buf=await r.arrayBuffer();
   MODELS[n]=await new Promise((ok,ko)=>L.parse(buf,'',ok,ko));el.textContent='Caricamento del mondo… '+Math.round(++done/names.length*100)+'%'}));
  for(const s of['game.js','ui.js'])await new Promise((ok,ko)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=ko;document.body.appendChild(e)});
  el.remove();
 }catch(e){el.textContent='Errore di caricamento: '+e.message+' — ricarica la pagina';console.error(e)}
})();
