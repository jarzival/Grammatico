// =========================================================
// Grammatico – Italienische Grammatik üben
// Aufbau: Daten aus data/themen.json, Fortschritt im localStorage,
// einfache Navigation über den Teil nach # in der Adresse.
// =========================================================

const RUNDE_MAX = 10;                 // Aufgaben pro Übungsrunde
const SPEICHER_KEY = "grammatico.v1"; // Schlüssel für den Fortschritt
const PERSONEN = ["io", "tu", "lui/lei", "noi", "voi", "loro"];
const AKZENTE = ["à", "è", "é", "ì", "ò", "ù", "'"];
// false = „e“ statt „è“ zählt voll als richtig (die richtige Schreibweise wird nur angezeigt)
// true  = fehlender Akzent wird gelb als „Fast“ markiert
const AKZENTE_STRENG = false;

const app = document.getElementById("app");
const backBtn = document.getElementById("back");
let THEMEN = [];

// ---------- Hilfsfunktionen ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// **fett** und *kursiv* in den Texten aus themen.json
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
const mischen = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Antworten vergleichen: Groß/klein, Leerzeichen und Apostroph-Varianten egal
const norm = s => s.normalize("NFC").toLowerCase().trim()
  .replace(/[’‘`´]/g, "'").replace(/\s+/g, " ").replace(/\s*'\s*/g, "'").replace(/[.!?]+$/, "");
const ohneAkzent = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Ergebnis: "ok" | "akzent" (nur Akzent falsch, zählt als richtig) | "falsch"
function pruefe(eingabe, antworten) {
  const e = norm(eingabe);
  if (!e) return "falsch";
  if (antworten.some(a => norm(a) === e)) return "ok";
  if (antworten.some(a => ohneAkzent(norm(a)) === ohneAkzent(e))) return "akzent";
  return "falsch";
}

// ---------- Fortschritt ----------
function ladeFortschritt() {
  try { return JSON.parse(localStorage.getItem(SPEICHER_KEY)) || {}; } catch { return {}; }
}
function speichereRunde(themaId, prozent) {
  const f = ladeFortschritt();
  const alt = f[themaId] || { best: 0, runden: 0 };
  f[themaId] = { best: Math.max(alt.best, prozent), letzte: prozent, runden: alt.runden + 1, datum: new Date().toISOString().slice(0, 10) };
  try { localStorage.setItem(SPEICHER_KEY, JSON.stringify(f)); } catch { /* Speicher voll oder gesperrt */ }
}

// Regel-Tabelle; optional mit markierter Zelle [zeile, spalte] oder ganzer Spalte
function tabelleHtml(tab, zelle = null, spalte = null) {
  const hl = (r, c) => (zelle && zelle[0] === r && zelle[1] === c) || (spalte === c && c > 0);
  return `<div class="table-wrap"><table>
    <thead><tr>${tab.kopf.map((h, c) => `<th class="${spalte === c && c > 0 ? "hl-head" : ""}">${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${tab.zeilen.map((z, r) => `<tr class="${zelle && zelle[0] === r ? "hl-row" : ""}">${z.map((c, i) => `<td class="${hl(r, i) ? "hl" : ""}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>`;
}

// Bei falscher Antwort: Tabelle aus der Regel mit der richtigen Stelle markiert
function zeigeInTabelle(r, a) {
  const tab = r.thema.tabelle;
  if (!tab || (!a.zelle && a.spalte == null)) return;
  app.querySelector("#fb").insertAdjacentHTML("beforeend",
    `<div class="section-title">So steht es in der Regel</div>
     <div class="rule">${tabelleHtml(tab, a.zelle, a.spalte)}</div>`);
}

// ---------- Seiten ----------
function zeigeStart() {
  const f = ladeFortschritt();
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  app.innerHTML = `
    <h2>Ciao! 👋</h2>
    <p class="muted">Wähle ein Thema.</p>
    <div class="topics">
      ${THEMEN.map(t => {
        const p = f[t.id];
        return `<a class="topic" href="#/thema/${t.id}">
          <h3>${esc(t.titel)}</h3>
          <p>${esc(t.untertitel)}</p>
          <div class="bar"><span style="width:${p ? p.best : 0}%"></span></div>
          <div class="stat">${p ? `Bestes Ergebnis ${p.best} % · ${p.runden} ${p.runden === 1 ? "Runde" : "Runden"}` : "Noch nicht geübt"}</div>
        </a>`;
      }).join("")}
    </div>
    ${standalone ? "" : `<p class="install-tip">Tipp: Über „Zum Home-Bildschirm“ (iPhone: Safari → Teilen) bzw. „App installieren“ (Android: Chrome-Menü) wird Grammatico zur App und läuft auch offline.</p>`}
  `;
}

function zeigeThema(t) {
  const tab = t.tabelle;
  app.innerHTML = `
    <h2>${esc(t.titel)}</h2>
    <p class="muted">${esc(t.untertitel)}</p>
    <div class="section-title">Regel</div>
    <div class="rule">
      ${t.regel.map(r => `<p>${md(r)}</p>`).join("")}
      ${tab ? tabelleHtml(tab) : ""}
    </div>
    <a class="btn" href="#/ueben/${t.id}">Üben (${Math.min(RUNDE_MAX, t.uebungen.length)} Aufgaben)</a>
  `;
}

// ---------- Übungsrunde ----------
function starteRunde(t) {
  const runde = {
    thema: t,
    aufgaben: mischen(t.uebungen).slice(0, RUNDE_MAX),
    index: 0,
    richtig: 0,
    zuWiederholen: [],   // falsch beantwortete Aufgaben kommen am Ende noch einmal
    wiederholung: false,
  };
  zeigeAufgabe(runde);
}

function zeigeAufgabe(r) {
  if (r.index >= r.aufgaben.length) {
    if (!r.wiederholung && r.zuWiederholen.length) {
      // Fehler am Ende wiederholen (zählt nicht mehr für das Ergebnis)
      r.wiederholung = true;
      r.ergebnisZahl = r.aufgaben.length;
      r.aufgaben = mischen(r.zuWiederholen);
      r.index = 0;
    } else {
      return zeigeErgebnis(r);
    }
  }
  const a = r.aufgaben[r.index];
  const gesamt = r.aufgaben.length;
  const kopf = `
    <div class="progress-line">
      <span>${r.wiederholung ? "Wiederholung" : esc(r.thema.titel)}</span>
      <span>${r.index + 1} / ${gesamt}</span>
    </div>
    <div class="bar accent"><span style="width:${(r.index / gesamt) * 100}%"></span></div>`;

  if (a.typ === "auswahl") renderAuswahl(r, a, kopf);
  else if (a.typ === "luecke") renderLuecke(r, a, kopf);
  else if (a.typ === "konjugation") renderKonjugation(r, a, kopf);
}

function bewerte(r, a, korrekt) {
  if (!r.wiederholung) {
    if (korrekt) r.richtig++;
    else r.zuWiederholen.push(a);
  }
}

function weiterKnopf(r) {
  const btn = document.createElement("button");
  btn.className = "btn";
  btn.textContent = "Weiter";
  btn.addEventListener("click", () => { r.index++; zeigeAufgabe(r); });
  app.appendChild(btn);
  btn.focus({ preventScroll: true });
}

function feedbackHtml(status, loesung, erklaerung) {
  if (status === "akzent" && !AKZENTE_STRENG) {
    return `<div class="feedback ok"><strong>Richtig!</strong>
      ${loesung ? `<div class="why">Mit Akzent: <span class="sol">${esc(loesung)}</span></div>` : ""}
      ${erklaerung ? `<div class="why">${md(erklaerung)}</div>` : ""}
    </div>`;
  }
  const titel = { ok: "Richtig!", akzent: "Fast – achte auf den Akzent", falsch: "Leider falsch" }[status];
  const cls = { ok: "ok", akzent: "warn", falsch: "bad" }[status];
  return `<div class="feedback ${cls}"><strong>${titel}</strong>
    ${status !== "ok" && loesung ? `<div class="sol">${esc(loesung)}</div>` : ""}
    ${erklaerung ? `<div class="why">${md(erklaerung)}</div>` : ""}
  </div>`;
}

function renderAuswahl(r, a, kopf) {
  app.innerHTML = `${kopf}
    <div class="task-type">Wähle aus</div>
    <p class="q">${md(a.frage)}</p>
    <div class="options">${a.optionen.map((o, i) => `<button class="option" data-i="${i}">${esc(o)}</button>`).join("")}</div>
    <div id="fb"></div>`;
  const buttons = app.querySelectorAll(".option");
  buttons.forEach(b => b.addEventListener("click", () => {
    const gewaehlt = Number(b.dataset.i);
    const korrekt = gewaehlt === a.richtig;
    buttons.forEach(x => { x.disabled = true; });
    buttons[a.richtig].classList.add("ok");
    if (!korrekt) b.classList.add("bad");
    bewerte(r, a, korrekt);
    app.querySelector("#fb").innerHTML = feedbackHtml(korrekt ? "ok" : "falsch", null, a.erklaerung);
    if (!korrekt) zeigeInTabelle(r, a);
    weiterKnopf(r);
  }));
}

function akzentLeiste() {
  return `<div class="accents">${AKZENTE.map(c => `<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
}
// Akzent an der Cursorposition des zuletzt benutzten Feldes einfügen
function verbindeAkzente() {
  let feld = app.querySelector("input.answer");
  app.querySelectorAll("input.answer").forEach(i => i.addEventListener("focus", () => { feld = i; }));
  app.querySelectorAll(".accents button").forEach(b => {
    b.addEventListener("pointerdown", e => e.preventDefault()); // Tastatur bleibt offen
    b.addEventListener("click", () => {
      if (!feld || feld.disabled) return;
      const s = feld.selectionStart ?? feld.value.length, e = feld.selectionEnd ?? s;
      feld.value = feld.value.slice(0, s) + b.dataset.c + feld.value.slice(e);
      feld.focus();
      feld.setSelectionRange(s + 1, s + 1);
    });
  });
}

function renderLuecke(r, a, kopf) {
  app.innerHTML = `${kopf}
    <div class="task-type">Ergänze</div>
    <p class="q">${md(a.satz)}</p>
    ${a.hinweis ? `<p class="hint">(${esc(a.hinweis)})</p>` : ""}
    <form id="f" autocomplete="off">
      <input class="answer" id="in" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Antwort">
      ${akzentLeiste()}
      <button class="btn" type="submit">Prüfen</button>
    </form>
    <div id="fb"></div>`;
  verbindeAkzente();
  const input = app.querySelector("#in");
  input.focus({ preventScroll: true });
  app.querySelector("#f").addEventListener("submit", e => {
    e.preventDefault();
    if (!input.value.trim()) return;
    const status = pruefe(input.value, a.antworten);
    input.disabled = true;
    input.classList.add(status === "falsch" ? "bad" : "ok");
    app.querySelector("#f .btn").remove();
    app.querySelector(".accents").remove();
    bewerte(r, a, status !== "falsch");
    // bei mehreren richtigen Antworten die zeigen, die zur Eingabe passt (z. B. andato/andata)
    const passend = a.antworten.find(x => ohneAkzent(norm(x)) === ohneAkzent(norm(input.value))) || a.antworten[0];
    app.querySelector("#fb").innerHTML = feedbackHtml(status, passend, a.erklaerung);
    if (status === "falsch") zeigeInTabelle(r, a);
    weiterKnopf(r);
  });
}

function renderKonjugation(r, a, kopf) {
  app.innerHTML = `${kopf}
    <div class="task-type">Konjugiere · ${esc(a.zeit)}</div>
    <p class="q"><em>${esc(a.verb)}</em></p>
    <form id="f" autocomplete="off">
      <div class="conj">
        ${PERSONEN.map((p, i) => `<label for="k${i}">${p}</label>
          <input class="answer" id="k${i}" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="${i < 5 ? "next" : "done"}">`).join("")}
      </div>
      ${akzentLeiste()}
      <button class="btn" type="submit">Prüfen</button>
    </form>
    <div id="fb"></div>`;
  verbindeAkzente();
  const inputs = [...app.querySelectorAll(".conj input")];
  inputs[0].focus({ preventScroll: true });
  // Enter springt ins nächste Feld, im letzten wird geprüft
  inputs.forEach((inp, i) => inp.addEventListener("keydown", e => {
    if (e.key === "Enter" && i < inputs.length - 1) { e.preventDefault(); inputs[i + 1].focus(); }
  }));
  app.querySelector("#f").addEventListener("submit", e => {
    e.preventDefault();
    let fehler = 0, akzent = false;
    inputs.forEach((inp, i) => {
      const s = pruefe(inp.value, [a.formen[i]]);
      if (s === "falsch") fehler++;
      if (s === "akzent") akzent = true;
      inp.disabled = true;
      inp.classList.add(s === "falsch" ? "bad" : "ok");
      if (s !== "ok") inp.value = `${inp.value || "–"}  →  ${a.formen[i]}`;
    });
    app.querySelector("#f .btn").remove();
    app.querySelector(".accents").remove();
    const status = fehler ? "falsch" : (akzent ? "akzent" : "ok");
    bewerte(r, a, status !== "falsch");
    app.querySelector("#fb").innerHTML = feedbackHtml(status, null,
      fehler ? `${fehler} von 6 Formen falsch – die richtigen stehen hinter dem Pfeil.` : a.erklaerung);
    if (status === "falsch") zeigeInTabelle(r, a);
    weiterKnopf(r);
  });
}

function zeigeErgebnis(r) {
  const anzahl = r.ergebnisZahl ?? r.aufgaben.length;
  const prozent = Math.round((r.richtig / anzahl) * 100);
  speichereRunde(r.thema.id, prozent);
  const spruch = prozent === 100 ? "Perfetto! 🇮🇹" : prozent >= 80 ? "Molto bene!" : prozent >= 50 ? "Non male – weiter so." : "Dranbleiben, das wird!";
  app.innerHTML = `
    <div class="result">
      <div class="big">${prozent} %</div>
      <p>${r.richtig} von ${anzahl} beim ersten Versuch richtig</p>
      <h2 style="margin-top:1rem">${spruch}</h2>
    </div>
    <a class="btn" href="#/ueben/${r.thema.id}" id="nochmal">Noch eine Runde</a>
    <a class="btn secondary" href="#/thema/${r.thema.id}">Zur Regel</a>
    <a class="btn secondary" href="#/">Alle Themen</a>`;
  // gleicher Hash würde kein hashchange auslösen → direkt neu starten
  app.querySelector("#nochmal").addEventListener("click", e => { e.preventDefault(); starteRunde(r.thema); });
}

// ---------- Navigation ----------
function route() {
  const [, seite, id] = location.hash.split("/");
  const thema = THEMEN.find(t => t.id === id);
  window.scrollTo(0, 0);
  if (seite === "thema" && thema) { backBtn.hidden = false; backBtn.onclick = () => { location.hash = "#/"; }; zeigeThema(thema); }
  else if (seite === "ueben" && thema) { backBtn.hidden = false; backBtn.onclick = () => { location.hash = `#/thema/${id}`; }; starteRunde(thema); }
  else { backBtn.hidden = true; zeigeStart(); }
}

async function start() {
  try {
    const res = await fetch("data/themen.json");
    THEMEN = (await res.json()).themen;
  } catch {
    app.innerHTML = `<p class="muted">Die Inhalte konnten nicht geladen werden. Öffne die App einmal mit Internet, danach geht es auch offline.</p>`;
    return;
  }
  addEventListener("hashchange", route);
  route();
}

// ---------- Offline-Anzeige ----------
const offlineBadge = document.getElementById("offline");
const zeigeOnline = () => { offlineBadge.hidden = navigator.onLine; };
addEventListener("online", zeigeOnline);
addEventListener("offline", zeigeOnline);
zeigeOnline();

// ---------- Service Worker (Offline + Updates) ----------
if ("serviceWorker" in navigator) {
  const banner = document.getElementById("update");
  let updateGeklickt = false;

  navigator.serviceWorker.register("sw.js").then(reg => {
    const zeigeBanner = worker => {
      banner.hidden = false;
      document.getElementById("update-btn").onclick = () => { updateGeklickt = true; worker.postMessage("SKIP_WAITING"); };
    };
    // Eine neue Version wartet schon (z. B. nach dem letzten Öffnen geladen)
    if (reg.waiting && navigator.serviceWorker.controller) zeigeBanner(reg.waiting);
    // Eine neue Version wird gerade geladen
    reg.addEventListener("updatefound", () => {
      const neu = reg.installing;
      neu?.addEventListener("statechange", () => {
        if (neu.state === "installed" && navigator.serviceWorker.controller) zeigeBanner(neu);
      });
    });
    // Beim Zurückkehren in die App nach Updates schauen
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
  }).catch(() => { /* z. B. bei file:// – App läuft dann nur online */ });

  // Erst neu laden, wenn du auf „Neu laden“ getippt hast – nie mitten in einer Übung
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!updateGeklickt) return;
    updateGeklickt = false;
    location.reload();
  });
}

start();
