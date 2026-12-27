"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const params = new URLSearchParams(location.search);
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
    card.hidden = (category && category !== card.dataset.category)
      || !words.every(word => terms[i].includes(word));
    const link = card.querySelector("a");
    link.search = suffix;
    if (!card.hidden) count++;
  });
  $("#count").textContent = count + (count === 1 ? " Rezept" : " Rezepte");
  $("#empty").hidden = count > 0;
  if (!count) {
    $("#empty h2").textContent = cards.length ? "Keine Treffer" : "Noch keine Rezepte";
    $("#empty p").textContent = cards.length
      ? "Versuche einen anderen Suchbegriff oder wähle eine andere Kategorie." : "";
    $("#empty button").hidden = !cards.length;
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
  input.value = params.get("q") || "";
  if (!filters.some(f => f.dataset.category === category)) category = "";
  if (["az", "time"].includes(params.get("sort"))) sort.value = params.get("sort");
  filters.forEach(f => f.onclick = () => { category = f.dataset.category; update(); });
  views.forEach((v, i) => v.onclick = () => { list = i === 1; update(); });
  sort.onchange = reorder;
  input.oninput = update;
  $("#empty button").onclick = () => {
    input.value = "";
    category = "";
    update();
    input.focus();
  };
  window.addEventListener("pageshow", update);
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
