**Lingua:** Italiano | [English](README.md)

# Penguins!

Reskin in stile 2.5D di 3d-puzzle-game-core realizzata con **Three.js** e **Vite**: i giocatori selezionano pinguini animati per colpire bersagli colorati su una griglia 26x26 in un puzzle game ispirato a Pixel Flow.

Ambientato su una spiaggia estiva, il progetto privilegia generazione procedurale, prestazioni leggere e un'architettura offline al 100%. I pinguini animati partono dalla banchina, percorrono una corrente d'acqua e sparano ai target colorati della griglia 26x26, richiedendo di gestire munizioni limitate e cinque slot di attesa.

Il progetto rielabora ed estende le meccaniche condivise di [3d-puzzle-game-core](https://github.com/vale007-web/3d-puzzle-game-core). Per le meccaniche riutilizzate, architettura e storia dello sviluppo si rimanda a quel progetto; questo README documenta il reskin Penguins! e le relative aggiunte visive e di gameplay.

<br>

## Anteprime

<table>
  <tr>
    <td><img src="screenshot/PlayMenu.png" width="220" alt="Anteprima 1" /></td>
    <td><img src="screenshot/Start.png" width="220" alt="Anteprima 2" /></td>
    <td><img src="screenshot/Playing.png" width="220" alt="Anteprima 3" /></td>
    <td><img src="screenshot/Bench.png" width="220" alt="Anteprima 4" /></td>
  </tr>
  <tr>
    <td><img src="screenshot/PauseMenu.png" width="220" alt="Anteprima 5" /></td>
    <td><img src="screenshot/PauseMenuSoundOff.png" width="220" alt="Anteprima 6" /></td>
    <td><img src="screenshot/Victory.png" width="220" alt="Anteprima 7" /></td>
    <td><img src="screenshot/GameOver.png" width="220" alt="Anteprima 8" /></td>
  </tr>
</table>

> **Demo Giocabile:** Prova la build direttamente nel browser → **[Gioca a Penguins!](https://vale007-web.github.io/penguins-3d-puzzle-game/)**

<br>

## Indice

- [Anteprime](#anteprime)
- [Stack tecnologico e strumenti](#stack-tecnologico-e-strumenti)
- [Avvio rapido (configurazione locale)](#avvio-rapido-configurazione-locale)
- [Regole e condizioni di vittoria/sconfitta](#regole-e-condizioni-di-vittoriasconfitta)
- [Funzionalità principali e stile visivo](#funzionalità-principali-e-stile-visivo)
- [Metodologia di sviluppo e collaborazione con l'IA](#metodologia-di-sviluppo-e-collaborazione-con-lia)
- [Asset personalizzati e generazione procedurale](#asset-personalizzati-e-generazione-procedurale)
- [Struttura del progetto](#struttura-del-progetto)
- [Note legali e diritti d'uso](#note-legali-e-diritti-duso)

<br>

## Stack tecnologico e strumenti

* **Motore / Grafica:** Three.js nativo (WebGL)
* **Bundler e strumento di build:** Vite (ES Modules)
* **Linguaggio:** JavaScript (ES6+)
* **Architettura:** Logica modulare divisa tra `main.js`, `scene.js`, `grid.js`, `stands.js`, `boxes.js`, `ui.js`, `audio.js`, `effects.js` e `config.js`
* **Modellazione 3D:** Blender (modellazione low-poly personalizzata, UV mapping e texturing esportati in `.glb`)
* **Rendering:** GLTF/GLB per i modelli 3D personalizzati
* **Audio:** Web Audio API con effetti sonori sintetizzati (`penguin_click.wav`, `cube_break.wav`)
* **UI e layout:** Overlay HTML5 / CSS3 reattivi con flexbox moderno e stile personalizzato
* **Pipeline degli asset:** Modelli GLTF/GLB personalizzati e generazione programmatica dell'audio

<br>

## Avvio rapido (configurazione locale)

Per eseguire il progetto in locale, assicurati di avere installato **Node.js (LTS)**, quindi esegui:

1. Installa le dipendenze
npm install
2. Avvia il server di sviluppo
npm run dev

Apri il browser all'URL del server Vite fornito dal terminale (ad esempio `http://localhost:5173/penguins-3d-puzzle-game/`) e clicca su **"Tap to Play"** per iniziare. Per lo sviluppo, usa Vite: un server statico come Live Server non sostituisce la risoluzione dei moduli npm.

<br><br>

## Regole e condizioni di vittoria/sconfitta

### Stato di vittoria

* **Livello completato:** Si attiva immediatamente quando tutti i target cromatici della griglia centrale 26x26 vengono abbinati e cancellati.

### Condizioni di fine partita

1. **Banchina d'attesa piena:** Si attiva quando un pinguino completa il giro e tutti e 5 gli slot della banchina d'attesa sono occupati.
2. **Blocchi esauriti:** Si attiva quando non restano blocchi utilizzabili né proiettili in volo prima di completare la griglia.
3. **Stallo cromatico:** Si attiva quando nessun blocco ancora utilizzabile ha un colore corrispondente a un target esposto e raggiungibile sulla griglia.

<br><br>

## Funzionalità principali e stile visivo

* **Ambiente procedurale:** Spiaggia sabbiosa curva, piano oceanico dinamico con gradiente cromatico verticale invertito (più luminoso/basso vicino alla spiaggia, blu più profondo in alto) e piattaforma di sabbia procedurale che ospita i pinguini.
* **Effetti dinamici dell'acqua:** Traccia personalizzata della corrente d'acqua con fusione fluida del gradiente alpha alle estremità e particelle di schizzo rimbalzanti, allungate e allineate al flusso lungo i bordi.
* **Gameplay interattivo:** Meccaniche dei pinguini proiettile (palle di neve sparate con precisione dal livello del becco) che colpiscono cubi della griglia con effetto distruttivo all'impatto (esplosione di particelle + nuvola di polvere).
* **Suite UI/UX rifinita:**

  * **Schermata iniziale ("Tap to Play"):** Overlay professionale di avvio che garantisce la conformità all'autoplay audio del browser.
  * **Barra UI superiore:** Layout reattivo con intestazione "Ocean Cleanup", barra dinamica del progresso, contatore dei cubi distrutti e pulsante di pausa. Progettata con regole CSS fluide per adattarsi agli schermi mobili ultra-alti (ad esempio, schermi esterni pieghevoli).
  * **Menu pausa interattivo:** Include pulsante di ripresa, pulsante più scuro per il riavvio, interruttore audio con stato dinamico rosso/verde e cursore del volume degli effetti sonori collegato allo stato di muto.
  * **Modal tematici:** Popup di vittoria e sconfitta a forma di scheda arrotondata, con bordi colorati vivaci e pulsanti di azione rimbalzanti.
* **Asset 3D personalizzati e vegetazione:** Include una palma tropicale personalizzata, modellata e texturizzata (`src/assets/models/palm.glb`) posizionata in basso a sinistra, incorniciata da pietre grigie low-poly procedurali in basso a destra.
* **Illuminazione estiva e atmosfera:** Particelle dorate della luce estiva alla deriva (`THREE.Points`).

<br>

## Metodologia di sviluppo e collaborazione con l'IA

Il progetto è stato realizzato usando un flusso di lavoro unico e altamente ottimizzato di **collaborazione Dual-AI**, che combina **Gemini** e **GitHub Copilot**:

1. **Gemini (Strategia e vincoli):** Usato come collaboratore per l'architettura e l'ingegneria dei prompt. Le richieste di modifica grezze venivano sottoposte a Gemini, che le trasformava in prompt tecnici precisi e altamente strutturati, dotati di vincoli rigorosi e guardrail sulle prestazioni.
2. **GitHub Copilot (Implementazione):** I prompt ottimizzati generati da Gemini venivano quindi inseriti direttamente in Copilot in VS Code, che disponeva del contesto completo del progetto ed eseguiva inserimenti di codice e modifiche ai file con precisione. Questo ha massimizzato l'efficienza dei token e ridotto al minimo i cicli di iterazione.
3. **Raffinamento manuale del codice e messa a punto:** L'autore ha mantenuto la supervisione pratica durante tutto il processo, effettuando modifiche dirette, debug, correzioni della logica, regolazioni dei parametri e rifiniture per garantire precisione assoluta e qualità visiva.

<br>

## Asset personalizzati e generazione procedurale

* **Modellazione 3D (Blender):** I modelli dei pinguini, della palma tropicale, del pontile, della palla di neve e delle tavole da surf (`src/assets/models/...`) sono stati modellati, mappati UV e texturizzati personalmente dall'autore in Blender, per mantenere un'estetica low-poly unica e stilizzata.
* **Generazione audio (Python):** Gli effetti sonori sono stati sintetizzati programmaticamente ed esportati come file `.wav` tramite script Python personalizzati, garantendo una riproduzione offline leggera e immediata tramite Web Audio API.

<br>

## Struttura del progetto
```
├── index.html          # Punto di ingresso HTML e contenitore overlay dell'interfaccia
├── package.json        # Dipendenze e script
├── package-lock.json   # Versioni bloccate delle dipendenze npm
├── vite.config.js      # Configurazione di build Vite
├── public/
│   └── favicon.svg     # Icona del sito
└── src/
    ├── audio.js        # Effetti sonori
    ├── assets/
    │   ├── models/     # Modelli 3D personalizzati in formato GLB
    │   ├── sfx/        # Effetti sonori
    │   └── textures/   # Texture utilizzate dal progetto
    ├── boxes.js        # Blocchi del giocatore e abbinamento dei colori
    ├── config.js       # Configurazione generale
    ├── effects.js      # Effetti visivi
    ├── grid.js         # Griglia dei target e logica di cancellazione
    ├── main.js         # Punto di ingresso e sincronizzazione del ciclo di gioco
    ├── scene.js        # Configurazione scena Three.js, camera, illuminazione e ciclo di rendering
    ├── stands.js       # Tracciato del nastro, supporti e movimento lungo le curve
    ├── style.css       # Stile generale dell'interfaccia
    └── ui.js           # Conteggio punteggio, animazioni del modal vittoria/sconfitta e sottotitoli dinamici
```

<br>

## Note legali e diritti d'uso

**© 2026 Valerio Galfano. Tutti i diritti riservati.**

Questo progetto — inclusi il codice sorgente, l'architettura software, i modelli 3D, i file audio e le texture presenti in questa repository — è realizzato dall'autore, ad eccezione delle librerie di terze parti soggette alle rispettive licenze. Il gameplay si ispira a Pixel Flow, mentre lo stile visivo dei modelli 3D dei pinguini realizzati dall'autore si ispira a Fish of Fortune; tutti i marchi, i nomi e i diritti sulle proprietà intellettuali originali appartengono ai rispettivi proprietari. Il progetto si basa sull'architettura modulare di 3d-puzzle-game-core.

- **Scopo:** Questo progetto è stato sviluppato come pezzo per il portfolio personale con l'obiettivo di mostrare competenze di technical art, sviluppo web 3D e logica di gioco interattiva a potenziali clienti, recruiter e figure di valutazione.
- **Restrizioni:** È severamente vietato l'uso non autorizzato, la copia, la ridistribuzione, la modifica, l'esposizione pubblica o lo sfruttamento commerciale di qualsiasi parte del codice sorgente, dell'architettura, dei modelli 3D, dei file audio o delle texture di questo repository senza previa autorizzazione scritta esplicita da parte dell'autore.