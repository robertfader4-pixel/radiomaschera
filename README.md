# Radio Maschera

La radio di «Maschera di Venezia», il romanzo di Roberto Fader. Solo in italiano, 24 ore su 24, ora di Mosca.
Pagina: https://robertfader4-pixel.github.io/radiomaschera/

- `index.html`, `player/style.css`: la pagina.
- `player/player.js`: il lettore «in diretta». `player/maschera.js`: immagini, testi, galleria, cambio di radio.
- `catalog/music.json`: 64 canzoni. L’audio di solito non si copia: `src` punta ai siti di musica di Luis; «Il labirinto dei tuoi baci» e «Alba sulla Serenissima» stanno in `audio/canzoni/` e li usa anche Onda alla Fader (non cancellarli). `cap` = capitoli legati alla canzone, `img` = immagini (indici in `catalog/immagini.json`).
- `catalog/voci.json`: 62 capitoli letti, 2 del finale alternativo, 6 letture B1, 5 podcast.
- `testi/`: i testi delle canzoni.
- `audio/sigle/`: acqua e campane, senza voce, generate da `tools/sigle.py`.
- `audio/podcast/`: i podcast che non stanno su un altro sito («La città sotto Venezia», «Duecento anni e una domenica»; quest’ultimo lo usa anche Onda alla Fader).
- `audio/spot/`: spot con la voce di Natalia (ElevenLabs) sulla musica del romanzo; «ultima candela» solo dalle 22:30 alle 6:00.
- `stations/it/station.json`: nome, programmi, regole.
- `node tools/build-schedule.mjs`: rigenera `stations/it/schedule.json` e `schedule.md` (non modificarli a mano).

## Aggiungere una canzone

Aggiungerla in `catalog/music.json` (con la durata esatta in secondi), il testo in `testi/`, poi `node tools/build-schedule.mjs`.

## L'altra radio

Il pulsante «Cambia radio» porta a [Тајни талас](https://github.com/robertfader4-pixel/radio-secreta), e viceversa. Con `#avvia` nell'indirizzo l'altra radio parte da sola. Tutte e due hanno `noindex`.

## L'app

La radio si installa come app (PWA): `manifest.webmanifest`, `sw.js`, `player/app.js`, icone in `app/`. Il pulsante «Scarica l'app» la installa; `https://robertfader4-pixel.github.io/radiomaschera/#app` apre subito le istruzioni. Le novità del sito arrivano da sole nell'app. L'audio è in diretta e serve internet.
