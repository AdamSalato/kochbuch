"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const params = new URLSearchParams(location.search);
const favoritesOnly = params.has("favoriten");
const storageKey = "kochbuch:favoriten";
const hearts = all(".heart");
let saved = new Set();

function readHearts() {
  try {
    saved = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));
  } catch { /* Bei deaktiviertem Speicher gilt die Auswahl nur für diese Seite. */ }
  for (const heart of hearts) heart.setAttribute("aria-pressed", saved.has(heart.dataset.id));
}
readHearts();
if (favoritesOnly) {
  $("#recipes").removeAttribute("aria-current");
  $("#favorites").setAttribute("aria-current", "page");
}
for (const heart of hearts) {
  heart.onclick = () => {
    const id = heart.dataset.id;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    heart.setAttribute("aria-pressed", saved.has(id));
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
    catch { heart.title = "Speichern ist in diesem Browser deaktiviert."; }
    if ($("#collection")) update();
  };
}

const grid = $("#collection");
const input = $("input");
const sort = $("select");
const cards = all(".card");
const filters = all(".filters button");
const views = all(".views button");
const normalize = text => text.toLowerCase().replaceAll("ß", "ss")
  .normalize("NFD").replace(/\p{M}/gu, "");
const terms = cards.map(c => normalize(c.dataset.search));
let category = params.get("kategorie") || "";
let list = params.has("liste");

function query() {
  const values = new URLSearchParams();
  if (favoritesOnly) values.set("favoriten", "1");
  if (category) values.set("kategorie", category);
  if (input.value) values.set("q", input.value);
  if (list) values.set("liste", "1");
  if (sort.value !== "new") values.set("sort", sort.value);
  return values.size ? "?" + values : "";
}

function update() {
  const words = normalize(input.value).trim().split(/\s+/);
  const suffix = query();
  if (location.search !== suffix && location.protocol !== "file:") {
    history.replaceState(null, "", location.pathname + suffix);
  }
  for (const f of filters) f.setAttribute("aria-pressed", f.dataset.category === category);
  views.forEach((v, i) => v.setAttribute("aria-pressed", i === Number(list)));
  grid.classList.toggle("list", list);
  let count = 0;
  cards.forEach((card, i) => {
    const favorite = saved.has(card.querySelector("button").dataset.id);
    card.hidden = (favoritesOnly && !favorite) || (category && category !== card.dataset.category)
      || !words.every(word => terms[i].includes(word));
    const link = card.querySelector("a");
    link.search = suffix;
    if (!card.hidden) count++;
  });
  $("#count").textContent = count + (count === 1 ? " Rezept" : " Rezepte");
  $("#empty").hidden = count > 0;
  if (!count) {
    const blank = !cards.length || (favoritesOnly && !cards.some(c => saved.has(c.querySelector("button").dataset.id)));
    $("#empty h2").textContent = blank ? (favoritesOnly ? "Noch keine Favoriten" : "Noch keine Rezepte") : "Keine Treffer";
    $("#empty p").textContent = blank ? (favoritesOnly ? "Mit dem Herz am Rezept speicherst du deine Favoriten in diesem Browser." : "")
      : "Versuche einen anderen Suchbegriff oder wähle eine andere Kategorie.";
    $("#empty button").hidden = !cards.length;
    $("#empty button").textContent = blank ? "Alle Rezepte anzeigen" : "Filter zurücksetzen";
    $("#empty button").onclick = () => {
      if (blank) location.href = "index.html";
      else { input.value = ""; category = ""; update(); input.focus(); }
    };
  }
}

function reorder() {
  const ordered = [...cards];
  if (sort.value === "az") {
    ordered.sort((a, b) => a.querySelector("h2").textContent.localeCompare(b.querySelector("h2").textContent, "de"));
  } else if (sort.value === "time") {
    ordered.sort((a, b) => (Number(a.dataset.time) || Infinity) - (Number(b.dataset.time) || Infinity));
  }
  grid.append(...ordered);
  update();
}

if (grid) {
  if (favoritesOnly) $("#heading").textContent = document.title = "Favoriten";
  input.value = params.get("q") || "";
  if (!filters.some(f => f.dataset.category === category)) category = "";
  if (["az", "time"].includes(params.get("sort"))) sort.value = params.get("sort");
  filters.forEach(f => f.onclick = () => { category = f.dataset.category; update(); });
  views.forEach((v, i) => v.onclick = () => { list = i === 1; update(); });
  sort.onchange = reorder;
  input.oninput = update;
  document.addEventListener("keydown", event => {
    if (event.key === "/" && !event.ctrlKey && !event.altKey && !event.metaKey && document.activeElement !== input) {
      event.preventDefault();
      input.focus();
    }
  });
  reorder();
} else {
  $("#back").search = location.search;
  $("#print").onclick = () => window.print();
  for (const li of all(".body ul li")) {
    if (li.querySelector("ul, ol")) continue;
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    const text = document.createElement("span");
    text.append(...li.childNodes);
    label.append(box, text);
    li.append(label);
  }
}
function refresh() {
  readHearts();
  if (grid) update();
}
window.addEventListener("pageshow", refresh);
window.addEventListener("storage", refresh);
