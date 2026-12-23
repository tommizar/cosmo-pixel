# COSMO PIXEL

Un'avventura RPG spaziale a colori e a tutto schermo, giocabile nel browser anche su iPhone.

## Come giocare

- **START**: inizia, metti in pausa o riprendi.
- **Levetta analogica**: trascinala nella direzione desiderata per muovere la navicella; più la allontani dal centro, più vai veloce.
- **A**: vicino a un cartello, una reliquia, un pianeta o alla nave interagisci; altrove spara nella direzione di movimento. Tienilo premuto per sparare continuamente.
- **B**: scatto rapido nella direzione di movimento.
- **SELECT**: apri o chiudi l'inventario.

Esplora i 16 settori dell'universo e i 16 settori di Verdalia: la percentuale indica quanti settori hai visitato. La mappa in alto mostra i settori scoperti e quello attuale. Atterra su Verdalia con A, esplorala e torna alla nave per ripartire. Ruggine e Lunarga sono visibili nello spazio ma non ancora visitabili. Raccogli reliquie e spara a rocce e cristalli per ottenere materiali; i loro utilizzi saranno introdotti in futuro. I cartelli presentano lore pseudo-accademica e cosmica, subito demolita dalle reazioni volgari e ciniche del protagonista.

I progressi vengono salvati localmente sul dispositivo; se il salvataggio non è disponibile il gioco mostra un avviso. Su computer puoi usare le frecce o WASD, Z per A, X per B, Invio per START e Maiusc per SELECT.

Il gioco è statico: apri `index.html` in un browser oppure pubblica la cartella su GitHub Pages. Su iPhone puoi anche aggiungerlo alla schermata Home dal menu Condividi di Safari.

Quando si modificano `style.css` o `game.js`, aggiornare il relativo parametro `v` in `index.html` per evitare che i browser riutilizzino versioni precedenti dei file.

Per eseguire i test di esplorazione e raccolta: `node --test tests/rpg.test.cjs`.
