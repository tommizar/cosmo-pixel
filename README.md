# COSMO PIXEL

Un'avventura RPG spaziale a colori e a tutto schermo, giocabile nel browser anche su iPhone.

## Come giocare

- **START**: inizia o apre il menu, mettendo in pausa anche gli scontri. Dal menu accedi alla Mappa generale, al PC, all'Atlante, al Diario, alla squadra, all'inventario e alle impostazioni di musica, SFX e volume condiviso.
- **Levetta analogica**: trascinala nella direzione desiderata per muovere la navicella; più la allontani dal centro, più vai veloce.
- **A**: interagisci con l'oggetto o la creatura più vicina; sui depositi raccogli direttamente il materiale. Altrove spara nella direzione di movimento; tienilo premuto per sparare continuamente.
- **C**: usa una capsula durante il combattimento.

Esplora due universi e otto settori, ciascuno con due o tre pianeti, un satellite e, in alcuni casi, un asteroide. La boa **SETTORI** permette di scegliere un altro settore dello stesso universo; i due wormhole portano invece nell'altro universo solo dopo una conferma esplicita. Ogni settore e superficie è suddiviso in 16 zone per la minimappa e le percentuali dell'HUD. Atterra sui corpi con A e torna alla nave per ripartire; cartelli e terminali si leggono con A.

Lo spazio e i corpi minori offrono materiali comuni e rottami. Sui pianeti, analizza la sonda e usa A sul nodo in tre fasi distinte: galleria e pozzo fino al nucleo sui mondi rocciosi, discesa sul fondale sugli oceanici, analisi e filtraggio dell'atmosfera sui gassosi. L'estrazione finale produce materiale raro e una reliquia di lore; i nodi già completati nei salvataggi precedenti permettono di recuperare la reliquia senza duplicare i materiali. La Mappa generale nel menu START riassume lo stato di universi, settori e corpi; il Diario registra reliquie, echi, scansioni, incontri, catture, moduli e log.

Lo spazio aperto, i satelliti e gli asteroidi non ospitano creature: ogni pianeta ospita al massimo una creatura attiva, sempre ingaggiabile solo con A. L'Atlante contiene 14 creature selezionate, ciascuna con una sprite originale in `assets/creatures/`; le sei specie escluse non appaiono più nel mondo, ma restano archiviate se presenti in un vecchio salvataggio, senza perdere squadra o collezione. Velùm è stato rinominato Velox; Troll di palude è diventato il Troll gigante e stupido. Creature e progressi dei salvataggi precedenti sono conservati. Raccogli reliquie e abbatti depositi minerali per ottenere risorse tecnologiche. I cartelli presentano lore pseudo-accademica e cosmica, subito demolita dalle reazioni volgari e ciniche del protagonista.

I materiali appartengono a quattro categorie: **Bio-polimeri & Fluidi**, **Metalli & Frammenti**, **Cristalli & Ottiche**, **Nuclei & Isotopi**. Nel PC, tocca i quattro nodi collegati alla Scatola Nera per controllare materiali, riparazioni, log e potenziamenti del relativo ramo. Ogni modulo richiede 10 unità e sblocca un log; il nodo centrale raccoglie i log e, dopo quattro riparazioni, il messaggio finale. Chiudi un pannello con la X, con A o toccando fuori. Le capsule si fabbricano dalla barra del PC con un idrogel e un frammento di scafo. La scheda squadra gestisce le creature attive (massimo sei) e l'hangar; i bonus della squadra si applicano alla nave. I potenziamenti collegati ai moduli rimappano i dati del passato e mantengono i propri prerequisiti.

Avvicinati a una creatura e premi A per iniziare uno scontro a turni: la sola prossimità e i proiettili non avviano incontri. Il duello mostra illustrazioni pixel-art, piattaforme, barre HP e mosse in un layout verticale ispirato ai classici giochi portatili; le creature della squadra attiva possono usare la propria mossa firma e scambiarsi in campo. Se la squadra è vuota combatte la nave. Gli HP della squadra si ripristinano a ogni incontro. Attacca, attendi la mossa firma nemica e usa l'impulso sulla debolezza esposta per portarla senza KO nella zona di cattura. Usa una capsula solo quando gli HP sono entro la soglia indicata. In caso di KO o ritirata potrai incontrarla di nuovo. La minimappa mostra la posizione e i riferimenti presenti **solo nei settori visitati**: creature, materiali ancora disponibili, reliquie, cartelli, pianeti e nave.

La nuova partita presenta una breve introduzione saltata automaticamente per i salvataggi precedenti. Il Diario riassume la lore, i moduli e i log sbloccati. I progressi e le impostazioni audio vengono salvati localmente sul dispositivo; i salvataggi precedenti vengono migrati automaticamente. Se il salvataggio non è disponibile il gioco mostra un avviso. Su computer puoi usare le frecce o WASD, Z per A, C per la capsula, P per il PC, L per l'Atlante, Invio per START e Maiusc per l'inventario.

Il gioco è statico: apri `index.html` in un browser oppure pubblica la cartella su GitHub Pages. Su iPhone puoi anche aggiungerlo alla schermata Home dal menu Condividi di Safari.

La musica principale è generata in tempo reale con Web Audio, senza file audio o librerie: parte alla prima interazione, si interrompe quando la pagina è nascosta e riprende al ritorno. Il modulo `music.js` espone `CosmoMusic.create()`, con `start("main")`, `stop()` (in dissolvenza) e `setVolume()`; l'identificativo della traccia permette di aggiungerne altre, ad esempio per i combattimenti.

Quando si modificano `style.css`, `game.js` o `music.js`, aggiornare il relativo parametro `v` in `index.html` per evitare che i browser riutilizzino versioni precedenti dei file.

Per eseguire i test: `node --test tests/*.test.cjs`.
