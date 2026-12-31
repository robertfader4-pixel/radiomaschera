#!/usr/bin/env node
/* Costruisce il palinsesto settimanale di Radio Maschera:  node tools/build-schedule.mjs
 * Legge catalog/music.json, catalog/voci.json e stations/it/station.json;
 * scrive stations/it/schedule.json (per il player) e schedule.md (da leggere).
 * Stessi dati → stesso palinsesto (seed in station.json). I programmi fissi cominciano in orario:
 * le ultime canzoni prima di un appuntamento sono scelte perché la durata combaci. */
import fs from "node:fs";
const D = "stations/it/", J = f => JSON.parse(fs.readFileSync(f, "utf8"));
const S = J(D + "station.json"), songs = J("catalog/music.json").tracks, voci = J("catalog/voci.json").episodes;
const DAY = 86400, GAP = S.rules.gapSec, SEP = S.rules.songSeparationMin * 60, EVERY = S.rules.songsBetweenSpots;
const hm = x => { const [h, m] = x.split(":").map(Number); return h * 3600 + m * 60; };
const clock = t => String(Math.floor(t / 3600)).padStart(2, "0") + ":" + String(Math.floor(t / 60) % 60).padStart(2, "0");
let seed = S.seed >>> 0;
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const last = new Map(), plays = new Map();
const cap = voci.filter(v => v.kind === "romanzo"), let_ = voci.filter(v => v.kind === "lettura"), pod = voci.filter(v => v.kind === "podcast");
const moodW = (m, x) => { const i = m.indexOf(x); return i < 0 ? .35 : [3, 2, 1.4][i]; };
const partAt = t => S.dayparts.find(p => t >= hm(p.from) && t < hm(p.to)) || S.dayparts.at(-1);
let spotI = 0, voiceI = 0, waterI = 0, sinceSpot = 0;

// sette puntate di capitoli consecutivi, di durata simile (la più lunga è la più corta possibile)
const puntate = {}; {
  const cut = max => { const out = [[]]; let sum = 0; for (const c of cap) { if (sum + c.duration > max) { out.push([]); sum = 0; } out.at(-1).push(c); sum += c.duration; } return out; };
  let max = Math.max(...cap.map(c => c.duration)); while (cut(max).length > 7) max += 5;
  const seven = cut(max); [1, 2, 3, 4, 5, 6, 0].forEach((wd, i) => { puntate[wd] = [...(seven[i] || [])]; });
  puntate[0].push(...voci.filter(v => v.kind === "alternativo"));
}
const songFor = (abs, prefer, avoid) => {
  const fresh = s => abs - (last.get(s.id) ?? -1e9);
  let c = songs.filter(s => fresh(s) >= SEP && !avoid.has(s.id));
  const p = prefer && c.filter(s => s.cap.includes(prefer) && fresh(s) >= 2 * 3600);
  if (p && p.length) return p[Math.floor(rnd() * p.length)];
  if (!c.length) c = [...songs].sort((a, b) => fresh(b) - fresh(a)).slice(0, 6);
  const moods = partAt(abs % DAY).moods, w = c.map(s => moodW(moods, s.mood) / (1 + (plays.get(s.id) || 0)) ** 2);
  let r = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < c.length; i++) if ((r -= w[i]) <= 0) return c[i];
  return c.at(-1);
};
// canzoni che riempiono esattamente «rem» secondi (scarto minimo, mai oltre)
function fit(rem, abs) {
  const c = songs.filter(s => abs - (last.get(s.id) ?? -1e9) >= SEP).sort((a, b) => (plays.get(a.id) || 0) - (plays.get(b.id) || 0) || rnd() - .5).slice(0, 34);
  let best = { gap: 1e9, set: [] };
  const go = (i, left, set) => {
    if (left < best.gap - .01) best = { gap: left, set: [...set] };
    if (best.gap < 2 || set.length === 4) return;
    for (let k = i; k < c.length && best.gap >= 2; k++) if (c[k].duration + GAP <= left) go(k + 1, left - c[k].duration - GAP, [...set, c[k]]);
  };
  go(0, rem, []);
  return best.set;
}
const days = [];
for (let wd = 0; wd < 7; wd++) {
  const items = []; let t = 0;
  const song = s => { items.push([+t.toFixed(2), s.id]); last.set(s.id, wd * DAY + t); plays.set(s.id, (plays.get(s.id) || 0) + 1); t += s.duration + GAP; sinceSpot++; };
  const voice = (v, rerun) => { items.push(rerun ? [+t.toFixed(2), v.id, 1] : [+t.toFixed(2), v.id]); t += v.duration + GAP; };
  // uno spot con la voce ogni quattro (circa uno all’ora), gli altri sono acqua e campane; quelli «notte» solo di notte
  const spot = () => {
    const [n1, n2] = S.rules.notte.map(hm), night = t >= n1 || t < n2;
    const water = S.spots.filter(x => !x.voce), voice_ = S.spots.filter(x => x.voce && (night || x.when !== "notte"));
    const x = spotI % 4 === 1 && voice_.length ? voice_[(voiceI++) % voice_.length] : water[(waterI++) % water.length]; spotI++;
    items.push([+t.toFixed(2), x.id]); t += x.duration + GAP; sinceSpot = 0;
  };
  const block = (list, rerun) => {
    spot(); let talk = 0;
    list.forEach((v, i) => {
      voice(v, rerun); talk += v.duration;
      const novel = v.kind === "romanzo", end = i === list.length - 1;
      if (!end && (!novel || talk >= S.audioromanzo.songEveryMin * 60 || list[i + 1].kind !== v.kind)) { song(songFor(wd * DAY + t, novel ? v.n : null, new Set())); talk = 0; }
    });
  };
  const n = Math.floor((wd + 6) % 7);
  const events = [
    [hm(S.audioromanzo.replica), () => block(puntate[(wd + 6) % 7], true)],
    [hm(S.letture.at), () => block(let_)],
    [hm(S.podcast.at), () => block(wd === 0 ? pod : [pod[n % pod.length]])],
    [hm(S.audioromanzo.at), () => block(puntate[wd])],
    [DAY, null]
  ];
  for (const [at, run] of events) {
    for (;;) {
      const rem = at - t;
      if (rem < 100) break;
      if (sinceSpot >= EVERY && rem > 120) { spot(); continue; }
      if (rem < 960) { const f = fit(rem, wd * DAY + t); if (!f.length) break; f.forEach(song); break; }
      song(songFor(wd * DAY + t, null, new Set()));
    }
    if (at - t > 12 || t > at + GAP) console.warn(`giorno ${wd}, ${clock(at)}: scarto ${(at - t).toFixed(1)} s`);
    t = at; if (run) run();
  }
  days.push({ weekday: wd, items });
}
const library = {};
for (const s of songs) library[s.id] = { title: s.title, artist: s.artist, from: s.scene ? `${s.disc} · ${s.scene}` : s.disc, voice: "song", duration: s.duration, src: s.src, img: s.img, testo: s.testo };
for (const v of voci) library[v.id] = { title: v.title, from: v.from, issue: v.issue, desc: v.desc, duration: v.duration, src: v.src, img: v.img };
for (const x of S.spots) library[x.id] = { title: S.name, from: `${S.strings.spot} · ${x.music}`, voice: "spot", duration: x.duration, src: x.src };
fs.writeFileSync(D + "schedule.json", JSON.stringify({ station: S.id, name: S.name, timezone: S.timezone, note: "Generato da tools/build-schedule.mjs: non modificare a mano.", dayparts: S.dayparts.map(({ from, to, name, desc }) => ({ from, to, name, desc })), days, library }));
let md = `# ${S.name}: palinsesto\n\n${S.tagline}. Orari: ${S.strings.timeNote}.\n\n| Ora | Programma | Che cosa va in onda |\n|---|---|---|\n` + S.dayparts.map(p => `| ${p.from}–${p.to} | **${p.name}** | ${p.desc} |`).join("\n") + "\n";
for (const wd of [1, 2, 3, 4, 5, 6, 0]) { md += `\n## ${S.strings.weekdays[wd]}\n\n`; for (const [t, id, rr] of days[wd].items) { const x = library[id]; if (x.voice !== "spot") md += `- ${clock(t)} ${x.voice ? "♪" : "🎙"} ${x.title}${rr ? " (replica)" : ""}\n`; } }
fs.writeFileSync(D + "schedule.md", md);
const p = [...plays.values()]; let minSep = 1e9; { const L = {}; days.forEach(d => d.items.forEach(([t, id]) => { if (library[id].voice === "song") { const a = d.weekday * DAY + t; if (L[id] != null) minSep = Math.min(minSep, a - L[id]); L[id] = a; } })); }
console.log(`${songs.length} canzoni; ascolti a settimana per canzone: ${Math.min(...p)}–${Math.max(...p)}; distanza minima ${(minSep / 60).toFixed(0)} min; voci usate ${new Set(days.flatMap(d => d.items.map(i => i[1])).filter(i => !library[i].voice)).size}/${voci.length}`);
