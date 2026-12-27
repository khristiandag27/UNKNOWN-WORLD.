/* UNKNOWN WORLD - dati di gioco e salvataggio */
'use strict';
const $=id=>document.getElementById(id);
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,pick=a=>a[Math.random()*a.length|0];
const RAR=[['Comune','#b9c0cc'],['Non comune','#5fd068'],['Raro','#4aa8ff'],['Epico','#b76bff'],['Leggendario','#ffa836'],['Mitico','#ff4d7a']];
/* kind: tipo di modello e animazione */
const ITEMS={};
function W(id,n,kind,rar,atk,cd,range,icon,col,price,desc,extra){ITEMS[id]=Object.assign({id,n,slot:'weapon',kind,rar,atk,cd,range,icon,col,price,desc},extra)}
W('spada_villaggio','Spada del villaggio','sword',0,10,.5,2.6,'sword',0xc9d2de,20,'Acciaio onesto, niente di più.');
W('pugnale','Pugnale da caccia','dagger',0,7,.32,2,'dagger',0xc9d2de,15,'Rapido. Critici frequenti.',{crit:12});
W('lama_ombra','Lama del crepuscolo','dagger',3,17,.3,2.2,'dagger',0x9a62ff,420,'Morde più forte di notte.',{crit:22});
W('spadone','Spadone di ferro','great',2,23,.95,3.4,'great',0xaab6c8,160,'Lento, largo, convincente.');
W('ascia','Ascia del boscaiolo','axe',1,15,.7,2.6,'axe',0xd0a060,70,'Gli alberi ringraziano che ora tocchi ai goblin.');
W('martello','Martello da fabbro','hammer',2,27,1.1,2.8,'hammer',0x8d97a8,170,'Spezza le ossa. Letteralmente.');
W('lancia','Lancia da guardia','spear',1,13,.62,4,'spear',0xd9e2ee,75,'Tiene il nemico a distanza.');
W('arco_corto','Arco corto','bow',0,9,.6,16,'bow',0xb07a44,30,'Frecce a distanza.');
W('arco_elfico','Arco di Elderwood','bow',3,19,.55,20,'bow',0x5fd0a0,380,'Il legno vibra da solo.',{crit:14});
W('bastone','Bastone da apprendista','staff',0,9,.65,14,'staff',0x6fd8ff,30,'Dardi arcani.',{el:'arcano',mana:20});
W('bastone_brace','Bastone della brace','staff',2,18,.65,15,'staff',0xff7a30,220,'Dardi di fuoco.',{el:'fuoco',mana:35});
W('spada_gelo','Zanna di gelo','sword',3,24,.5,2.8,'sword',0x80e8ff,460,'Rallenta chi colpisce.',{el:'ghiaccio'});
W('spada_dorata','Spada dorata','sword',4,34,.48,3,'gold',0xffd34d,900,'Luccica più di quanto meriti chi la porta.',{crit:10});
W('spezzacorona','Spezzacorona','great',5,52,.85,3.8,'great',0xff4d7a,2500,'L\'arma del Cavaliere maledetto.',{el:'fulmine',crit:15});
function A(id,n,slot,rar,def,col,price,desc,style,extra){ITEMS[id]=Object.assign({id,n,slot,rar,def,col,price,desc,style},extra)}
A('elmo_cuoio','Cappuccio di cuoio','helmet',0,2,0x8a5a34,25,'Ripara dalla pioggia, poco dal resto.','hood');
A('elmo_ferro','Elmo di ferro','helmet',2,6,0xaab4c4,130,'Con tanto di cresta.','helm');
A('corona','Corona del bosco','helmet',4,7,0xffd34d,600,'+4 Fortuna.','crown',{luk:4});
A('tunica','Corazza di cuoio','armor',0,4,0x9a6a3c,45,'Leggera.','leather');
A('corazza','Corazza di piastre','armor',2,12,0xb8c2d2,240,'Pesante e lucida.','plate');
A('veste','Veste arcana','armor',3,7,0x6a48c8,340,'+40 mana.','robe',{mana:40});
A('guanti','Guanti da lavoro','gloves',0,1,0x6b4326,15,'Niente vesciche.');
A('guanti_ferro','Manopole di ferro','gloves',1,3,0x9aa4b6,80,'Stretta salda.');
A('stivali','Stivali da viandante','boots',0,1,0x4a2f1c,20,'Comodi.');
A('stivali_vento','Stivali del vento','boots',3,3,0x3fd0b0,320,'+12% velocità.','',{speed:.12});
A('mantello','Mantello rosso','cape',0,1,0xc0392b,35,'Fa scena.');
A('mantello_notte','Mantello stellato','cape',3,4,0x2c2a70,360,'+6% critico.','',{crit:6});
A('amuleto','Amuleto di cristallo','acc',2,2,0x66ffe0,200,'+30 vita.','',{hp:30});
const CLASSES={
 guerriero:{n:'Guerriero',d:'Vita alta, colpi pesanti',w:'spada_villaggio',a:{str:8,dex:5,vit:8,int:3,luk:4},sk:['fendente','grido'],col:0x3a6fd8},
 assassino:{n:'Assassino',d:'Veloce, critici',w:'pugnale',a:{str:5,dex:9,vit:5,int:3,luk:6},sk:['lampo','fendente'],col:0x5b3a8e},
 mago:{n:'Mago',d:'Magie elementali',w:'bastone',a:{str:3,dex:4,vit:5,int:10,luk:4},sk:['fuoco','gelo'],col:0x7a3fd0},
 arciere:{n:'Arciere',d:'Attacca da lontano',w:'arco_corto',a:{str:4,dex:9,vit:5,int:4,luk:6},sk:['pioggia','lampo'],col:0x2f8a4a},
 paladino:{n:'Paladino',d:'Difesa e luce',w:'spada_villaggio',a:{str:6,dex:4,vit:9,int:6,luk:3},sk:['cura','fulmine'],col:0xd8a832}
};
const SKILLS={
 fendente:{n:'Turbine',i:'🌀',mp:14,cd:5,type:'aoe',el:'fisico',pow:1.6,r:4},
 grido:{n:'Grido di guerra',i:'📣',mp:18,cd:16,type:'buff'},
 lampo:{n:'Passo lampo',i:'💨',mp:14,cd:6,type:'dash',el:'fisico',pow:2},
 fuoco:{n:'Palla di fuoco',i:'🔥',mp:16,cd:3,type:'ball',el:'fuoco',pow:2.2},
 gelo:{n:'Nova di ghiaccio',i:'❄️',mp:22,cd:8,type:'aoe',el:'ghiaccio',pow:1.3,r:5.5},
 fulmine:{n:'Folgore',i:'⚡',mp:20,cd:6,type:'bolt',el:'fulmine',pow:2.3},
 arcano:{n:'Sciame arcano',i:'✨',mp:30,cd:10,type:'multi',el:'arcano',pow:1},
 pioggia:{n:'Pioggia di frecce',i:'🏹',mp:20,cd:9,type:'rain',el:'fisico',pow:1.5},
 cura:{n:'Luce curativa',i:'💚',mp:24,cd:12,type:'heal'}
};
/* albero abilità: due rami per classe */
const BRANCH={guerriero:['Furia','Baluardo','arcano'],assassino:['Veleno','Ombra','arcano'],mago:['Elementi','Arcano','fulmine'],arciere:['Precisione','Cacciatore','gelo'],paladino:['Giustizia','Fede','fendente']};
function tree(c){const [a,b,s]=BRANCH[c];return[
 {id:'a1',b:a,n:'Danni +12%',dmg:.12},{id:'a2',b:a,n:'Critico +8%',crit:8,req:'a1'},{id:'a3',b:a,n:'Sblocca '+SKILLS[s].n,skill:s,req:'a2'},
 {id:'b1',b:b,n:'Vita +40',hp:40},{id:'b2',b:b,n:'Mana +30',mana:30,req:'b1'},{id:'b3',b:b,n:'Ricariche -25%',cdr:.25,req:'b2'}];}
const ENEMIES={
 slime:{n:'Slime',hp:34,atk:6,def:0,spd:2.1,lv:1,xp:14,see:8,res:{fisico:.7,ghiaccio:1.6},drop:['guanti','stivali'],gold:4},
 goblin:{n:'Goblin',hp:46,atk:9,def:2,spd:3.6,lv:2,xp:22,see:11,flee:1,res:{fuoco:1.3},drop:['pugnale','ascia','elmo_cuoio'],gold:9},
 wolf:{n:'Lupo',hp:55,atk:11,def:2,spd:5,lv:3,xp:28,see:13,res:{fuoco:1.4},drop:['tunica','mantello','arco_corto'],gold:6},
 bat:{n:'Pipistrello',hp:24,atk:6,def:0,spd:4.6,lv:2,xp:16,see:11,res:{fulmine:1.5},drop:['stivali'],gold:3},
 spider:{n:'Ragno gigante',hp:66,atk:12,def:3,spd:3.4,lv:4,xp:34,see:10,res:{fuoco:1.6,arcano:.8},drop:['guanti_ferro','lancia','amuleto'],gold:10},
 skeleton:{n:'Scheletro',hp:72,atk:13,def:5,spd:2.9,lv:4,xp:38,see:12,res:{fisico:.85,fuoco:1.3,fulmine:.7},kindW:{hammer:1.5},drop:['martello','elmo_ferro','spadone','bastone_brace'],gold:14},
 bandit:{n:'Bandito',hp:80,atk:14,def:4,spd:3.8,lv:5,xp:44,see:12,flee:1,res:{},drop:['corazza','arco_elfico','lama_ombra','mantello_notte'],gold:28},
 wisp:{n:'Lupo elementale (raro)',hp:150,atk:18,def:6,spd:5.4,lv:7,xp:110,see:13,res:{ghiaccio:.4,fuoco:1.7},drop:['spada_gelo','stivali_vento','veste'],gold:60},
 archer:{n:'Scheletro stregone',hp:52,atk:11,def:3,spd:2.8,lv:5,xp:42,see:15,res:{fisico:1.2,arcano:.6},drop:['bastone_brace','veste','elmo_ferro'],gold:16},
 minion:{n:'Scheletro evocato',hp:40,atk:9,def:2,spd:3.4,lv:4,xp:14,see:30,res:{},drop:['guanti'],gold:4},
 boss:{n:'Cavaliere maledetto',hp:900,atk:24,def:8,spd:3.2,lv:10,xp:500,see:16,res:{fulmine:.6,fuoco:1.2},drop:['spezzacorona'],gold:300,boss:1}
};
const QUESTS=[
 {id:'slime',who:'anziano',n:'Gelatine nel prato',d:'Elimina 4 slime a sud del villaggio.',kill:'slime',need:4,xp:80,gold:40,item:'elmo_cuoio'},
 {id:'lupi',who:'cacciatrice',n:'Ululati nel bosco',d:'Elimina 3 lupi oltre il ponte.',kill:'wolf',need:3,xp:140,gold:60,item:'amuleto'},
 {id:'cristalli',who:'fabbro',n:'Schegge di luce',d:'Raccogli 5 cristalli nel bosco e tra le rovine.',kill:'crystal',need:5,xp:130,gold:80,item:'guanti_ferro'},
 {id:'boss',who:'anziano',n:'Il Cavaliere maledetto',d:'Sconfiggi il boss nelle rovine a nord-est.',kill:'boss',need:1,xp:400,gold:300,item:'corona'}
];
const KEY='unknown-world-1';
let S=null;
function newState(cls,look){const c=CLASSES[cls];return{cls,look,lv:1,xp:0,sp:0,ap:0,attr:{...c.a},nodes:[],inv:[c.w,'tunica','stivali'],eq:{weapon:c.w,armor:'tunica',boots:'stivali'},gold:40,potion:3,ether:2,q:{},crystals:{},chests:{},hp:999,mp:999,x:0,z:14,buff:null,up:{},opt:{snd:1,zoom:13,shadow:1}}}
function loadState(){try{const s=JSON.parse(localStorage.getItem(KEY));return s&&CLASSES[s.cls]?s:null}catch(e){return null}}
function saveState(){if(!S)return false;try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){return false}}
