# UNKNOWN WORLD — vertical slice (Capitolo 1: Greenhaven)

## Avvio
Non c'è nulla da compilare. Online: apri il link della pagina.
In locale: nella cartella esegui `python -m http.server` e apri http://localhost:8000
(serve internet: Three.js r128 arriva da cdnjs).

## File
- index.html  interfaccia e stile
- data.js     armi, armature, classi, abilità, nemici, missioni, salvataggio
- world.js    geometria modulare e regione
- actors.js   personaggio a componenti, armi, creature, animazioni
- game.js     movimento, camera, combattimento, IA, bottino
- ui.js       HUD, inventario, abilità, negozi, creazione personaggio
- assets.js   icone, fendenti e suoni forniti dall'utente
- models.js   carica i file .glb

## Licenze
- Three.js r128: MIT (https://github.com/mrdoob/three.js)
- Icone, effetti di fendente e suoni in assets.js: pacchetti forniti dall'utente (icone Raven Fantasy e altri).
  Le licenze NON sono state verificate: controllarle prima di condividere o vendere il gioco.
- Personaggi, armi, edifici, alberi, montagne: KayKit (Kay Lousberg), CC0, da github.com/KayKit-Game-Assets; alleggeriti (animazioni inutili rimosse, texture ridotte).
- GLTFLoader e SkeletonUtils di Three.js r128: MIT.
- Creature, terreno, acqua, cielo, erba e icone di armature: codice del progetto.

## Limiti noti
Solo Greenhaven; un boss; niente musica né multigiocatore;
salvataggio solo nel browser; provato in Chrome con grafica software, non su un telefono vero.
