/* Radio Maschera come app: installazione e service worker.
 * Con «#app» nell'indirizzo si aprono subito le istruzioni (utile da condividere). */
(function () {
  const $ = s => document.querySelector(s), bt = $("#app"), box = $("#appBox");
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
  const inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (inApp) return;
  let ask = null;
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua), mac = !ios && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua);
  const guide = ios ? ["Su iPhone e iPad bastano tre tocchi:", ["Apri questa pagina in Safari.", "Tocca Condividi (il quadrato con la freccia in su).", "Scegli «Aggiungi alla schermata Home» e poi «Aggiungi»."]]
    : android ? ["Su Android bastano pochi tocchi:", ["Apri questa pagina in Chrome.", "Tocca il menu ⋮ in alto a destra.", "Scegli «Installa app» o «Aggiungi a schermata Home»."]]
    : mac ? ["Su Mac, con Safari:", ["Apri il menu «File».", "Scegli «Aggiungi al Dock»."]]
    : ["Sul computer, con Chrome o Edge:", ["Cerca l’icona di installazione a destra nella barra degli indirizzi.", "Se non la vedi, apri il menu del browser e scegli «Installa Radio Maschera»."]];
  function help() {
    $("#appIntro").textContent = guide[0];
    $("#appSteps").replaceChildren(...guide[1].map(t => { const li = document.createElement("li"); li.textContent = t; return li; }));
    box.showModal();
  }
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; });
  addEventListener("appinstalled", () => { bt.hidden = true; if (box.open) box.close(); });
  bt.hidden = false;
  bt.onclick = async () => {
    if (!ask) return help();
    const e = ask; ask = null; e.prompt(); await e.userChoice;
  };
  box.querySelector(".x").onclick = () => box.close();
  box.addEventListener("click", e => { if (e.target === box) box.close(); });
  if (location.hash === "#app") help();
})();
