/* Radio Maschera: immagini, testi, galleria, personaggi e passaggio all'altra radio. */
(async function () {
  const $ = s => document.querySelector(s);
  // arrivano dal lettore; l'ultimo evento può precedere il caricamento delle immagini
  let track = null, ready = false;
  document.addEventListener("radiofader:track", e => { track = e.detail; if (ready) onTrack(); });

  // Cambia radio: se stai ascoltando, l'altra radio riparte da sola
  $("#switch").addEventListener("click", e => { if (document.body.classList.contains("on")) e.currentTarget.hash = "avvia"; else e.currentTarget.hash = ""; });
  // nell'app l'altra radio si apre in una finestra a parte: qui facciamo silenzio, così non suonano insieme
  $("#switch").addEventListener("click", () => setTimeout(() => { if (matchMedia("(display-mode: standalone)").matches && document.body.classList.contains("on")) $("#play").click(); }, 0));

  const get = f => fetch(f, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  let I; try { I = await get("catalog/immagini.json"); } catch { return; }
  const G = I.immagini;

  // ---- la scena: immagini legate al brano, poi Natalia, poi altre del romanzo
  const [a, b] = document.querySelectorAll("#frame img"); let front = a, queue = [], seen = [], k = 0, timer = null, wanted = 0, fresh = true;
  function show(i) {
    const g = G[i], back = front === a ? b : a, my = ++wanted;
    const im = new Image();
    im.onload = () => {
      if (my !== wanted) return;
      const tall = g.h > g.w;
      back.src = g.src; back.alt = g.t; back.className = tall ? "tall on" : "on"; front.classList.remove("on"); front.alt = ""; front = back;
      $("#mirror").src = g.src; $("#mirror").className = tall ? "tall" : "";
      $("#caption").textContent = g.t;
      $("#alone").style.backgroundImage = `url("${g.src}")`;
    };
    im.src = g.src;
  }
  function next() { if (document.hidden) return; 
    // nei canti, un'immagine già vista da poco (ultime 30) lascia il posto alla successiva
    let i = queue[k++ % queue.length];
    for (let n = 0; fresh && n < queue.length && seen.includes(i); n++) i = queue[k++ % queue.length];
    seen.push(i); if (seen.length > 30) seen.shift();
    show(i);
  }
  const shuffle = x => { for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  function onTrack() {
    const x = track.track;
    lyrics(x);
    if (x.voice === "spot" && queue.length) return; // la sigla non cambia scena
    const own = x.img || [], rest = shuffle(G.map((_, i) => i).filter(i => !own.includes(i)));
    queue = !own.length ? [I.natalia[Math.floor(Math.random() * I.natalia.length)], ...rest]
      : x.voice ? [...shuffle([...own]), I.natalia[Math.floor(Math.random() * I.natalia.length)], ...rest] : own; // nei capitoli, solo le immagini del capitolo
    fresh = !!x.voice; k = 0; clearInterval(timer); next(); timer = setInterval(next, 22000);
  }

  // ---- il testo
  let asked = null;
  async function lyrics(x) {
    if (x.voice === "spot") return;
    asked = x; const box = $("#testoBox");
    if (!x.testo) { box.hidden = true; return; }
    try {
      const r = await fetch(x.testo); if (!r.ok) throw 0; const t = await r.text(); if (asked !== x) return;
      $("#testoT").textContent = x.title; $("#testo").textContent = t.trim(); $("#testo").scrollTop = 0; box.hidden = false;
    } catch { if (asked === x) box.hidden = true; }
  }

  // ---- galleria
  const dlg = $("#big"), dimg = dlg.querySelector("img"); let at = 0;
  const open = i => { at = (i + G.length) % G.length; dimg.src = G[at].src; dimg.alt = G[at].t; dlg.querySelector("p").textContent = G[at].t; if (!dlg.open) dlg.showModal(); };
  $("#strip").append(...G.map((g, i) => {
    const bt = document.createElement("button"); bt.type = "button"; bt.title = g.t;
    const im = new Image(g.w, g.h); im.loading = "lazy"; im.alt = g.t; im.src = g.src; bt.append(im); bt.onclick = () => open(i); return bt;
  }));
  dlg.querySelector(".x").onclick = () => dlg.close();
  dlg.querySelector(".pv").onclick = () => open(at - 1);
  dlg.querySelector(".nx").onclick = () => open(at + 1);
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", e => { if (e.key === "ArrowLeft") open(at - 1); if (e.key === "ArrowRight") open(at + 1); });

  // ---- personaggi
  $("#people").append(...I.personaggi.map(p => {
    const el = document.createElement("article"), im = new Image(600, 900), h = document.createElement("h4"), t = document.createElement("p");
    im.loading = "lazy"; im.alt = ""; im.src = p.src; h.textContent = p.name; t.textContent = p.text; el.append(im, h, t); return el;
  }));

  ready = true; if (track) onTrack();

  // ---- stasera nell'audioromanzo
  try {
    const S = await get("stations/it/schedule.json");
    const wd = new Date(new Date().toLocaleString("en-US", { timeZone: S.timezone })).getDay();
    const c = S.days.find(d => d.weekday === wd).items.filter(i => i[1].startsWith("capitolo-") && !i[2]).map(i => +i[1].slice(-2));
    const el = $("#tonight"), bb = document.createElement("b");
    bb.textContent = "L’audioromanzo, stasera alle 21:00."; 
    el.append(bb, ` Capitoli ${c[0]}–${c.at(-1)}${wd === 0 ? " e il finale alternativo" : ""}. Replica domani alle 10:00, ora di Mosca.`); el.hidden = false;
  } catch { }
})();
