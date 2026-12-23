# COSMO PIXEL

Un'avventura RPG spaziale a colori e a tutto schermo, giocabile nel browser anche su iPhone.

## Come giocare

- **START**: inizia, metti in pausa o riprendi.
- **Levetta analogica**: trascinala nella direzione desiderata per muovere la navicella; più la allontani dal centro, più vai veloce.
- **A**: vicino a un cartello, una reliquia, un pianeta o alla nave interagisci; altrove spara nella direzione di movimento. Tienilo premuto per sparare continuamente.
- **B**: scatto rapido nella direzione di movimento.
- **SELECT**: apri o chiudi l'inventario.
- **PC**: accedi al terminale di bordo, alla Scatola Nera, all'albero di struttura e alla gestione della squadra.
- **ATLANTE**: consulta le creature incontrate; quelle ancora ignote appaiono come sagome.
- **C**: avvia un incontro vicino a una creatura o usa una capsula durante il combattimento.

Esplora i 16 settori dell'universo e i 16 settori di Verdalia: la percentuale indica quanti settori hai visitato. La mappa in alto mostra i settori scoperti e quello attuale. Atterra su Verdalia con A, esplorala e torna alla nave per ripartire. Ruggine e Lunarga sono visibili nello spazio ma non ancora visitabili. Raccogli reliquie e abbatti depositi minerali per ottenere risorse tecnologiche. I cartelli presentano lore pseudo-accademica e cosmica, subito demolita dalle reazioni volgari e ciniche del protagonista.

I materiali appartengono a quattro categorie: **Bio-polimeri & Fluidi**, **Metalli & Frammenti**, **Cristalli & Ottiche**, **Nuclei & Isotopi**. Nel PC, tocca i quattro nodi collegati alla Scatola Nera per controllare materiali, riparazioni, log e potenziamenti del relativo ramo. Ogni modulo richiede 10 unità e sblocca un log; il nodo centrale raccoglie i log e, dopo quattro riparazioni, il messaggio finale. Chiudi un pannello con la X, con A o toccando fuori. Le capsule si fabbricano dalla barra del PC con un idrogel e un frammento di scafo. La scheda squadra gestisce le creature attive (massimo sei) e l'hangar; i bonus della squadra si applicano alla nave. I potenziamenti collegati ai moduli rimappano i dati del passato e mantengono i propri prerequisiti.

Avvicinati a una creatura e premi A, oppure colpiscila da lontano, per iniziare uno scontro a turni. Le creature della squadra attiva possono combattere con la propria mossa firma e scambiarsi in campo; se la squadra è vuota combatte la nave. Gli HP della squadra si ripristinano a ogni incontro. Attacca, attendi la mossa firma nemica e usa l'impulso sulla debolezza esposta per portarla senza KO nella zona di cattura. Usa una capsula solo quando gli HP sono entro la soglia indicata. In caso di KO o ritirata potrai incontrarla di nuovo. La minimappa mostra la posizione e i riferimenti presenti **solo nei settori visitati**: creature, materiali ancora disponibili, reliquie, cartelli, pianeti e nave.

I progressi vengono salvati localmente sul dispositivo; i salvataggi precedenti vengono migrati automaticamente. Se il salvataggio non è disponibile il gioco mostra un avviso. Su computer puoi usare le frecce o WASD, Z per A, X per B, C per la capsula, P per il PC, L per l'Atlante, Invio per START e Maiusc per SELECT.

Il gioco è statico: apri `index.html` in un browser oppure pubblica la cartella su GitHub Pages. Su iPhone puoi anche aggiungerlo alla schermata Home dal menu Condividi di Safari.

Quando si modificano `style.css` o `game.js`, aggiornare il relativo parametro `v` in `index.html` per evitare che i browser riutilizzino versioni precedenti dei file.

Per eseguire i test di esplorazione e raccolta: `node --test tests/rpg.test.cjs`.
