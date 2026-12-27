"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const params = new URLSearchParams(location.search);
const grid = $("#collection");
const input = $("input");
const sort = $(".sort select");
const picker = $("#category");
const schools = all("#schools button");
const chapters = all(".chapter").map(section => ({
  section,
  rows: Array.from(section.querySelectorAll("details"), item => ({
    item, text: normalizeText(section.querySelector("h3").textContent + " " + item.textContent + " Grundtechniken")
  }))
}));
const cards = all(".card");
const filters = all(".filters button");
const views = all(".views button");
function normalizeText(text) {
  return text.toLowerCase().replaceAll("ß", "ss").normalize("NFD").replace(/\p{M}/gu, "");
}
const categories = cards.map(c => JSON.parse(c.dataset.categories));
const terms = cards.map(c => normalizeText(c.dataset.search));
let category = params.get("kategorie") || "";
let school = params.get("schule") || "";
let list = params.has("liste");

function query() {
  const values = new URLSearchParams();
  if (category) values.set("kategorie", category);
  if (school) values.set("schule", school);
  if (input.value) values.set("q", input.value);
  if (list) values.set("liste", "1");
  if (sort.value !== "new") values.set("sort", sort.value);
  return values.size ? "?" + values : "";
}

function updateGuide(words) {
  const showGuide = !category || category === "Grundtechniken";
  let total = 0;
  for (const {section, rows} of chapters) {
    let count = 0;
    for (const {item, text} of rows) {
      item.hidden = !showGuide || !words.every(word => text.includes(word));
      if (!item.hidden) count++;
    }
    section.hidden = !count;
    total += count;
  }
  $("#guide").hidden = !total;
  return total;
}

function update() {
  picker.value = category;
  $("#schools").hidden = category !== "Grundsaucen";
  for (const b of schools) b.setAttribute("aria-pressed", b.dataset.school === school);
  const words = normalizeText(input.value).trim().split(/\s+/);
  const suffix = query();
  if (location.search !== suffix && location.protocol !== "file:") {
    history.replaceState(null, "", location.pathname + suffix);
  }
  for (const f of filters) f.setAttribute("aria-pressed", f.dataset.category === category);
  views.forEach((v, i) => v.setAttribute("aria-pressed", i === Number(list)));
  grid.classList.toggle("list", list);
  let count = 0;
  cards.forEach((card, i) => {
    const groups = card.dataset.schools;
    const matchesSchool = !school || (school === "extra" ? !groups : groups.split(" ").includes(school));
    card.hidden = !matchesSchool || (category && !categories[i].includes(category))
      || !words.every(word => terms[i].includes(word));
    const link = card.querySelector("a");
    link.search = suffix;
    if (!card.hidden) count++;
  });
  const tutorials = updateGuide(words);
  const hits = count + tutorials;
  const labels = [];
  if (count) labels.push(count + (count === 1 ? " Rezept" : " Rezepte"));
  if (tutorials) labels.push(tutorials + (tutorials === 1 ? " Anleitung" : " Anleitungen"));
  $("#count").textContent = labels.join(" · ") || "0 Treffer";
  $(".actions").hidden = !count;
  grid.hidden = !count;
  $("#empty").hidden = hits > 0;
  if (!hits) {
    const blank = !cards.length && !chapters.length;
    $("#empty h2").textContent = blank ? "Noch keine Einträge" : "Keine Treffer";
    $("#empty p").textContent = blank ? ""
      : "Versuche einen anderen Suchbegriff oder wähle eine andere Kategorie.";
    $("#empty button").hidden = blank;
  }
}

function chooseCategory(name) {
  category = name;
  school = "";
  update();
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
  if (category !== "Grundsaucen" || !schools.some(b => b.dataset.school === school)) school = "";
  for (const f of filters) {
    if (f.dataset.category) picker.add(new Option(f.textContent, f.dataset.category));
    f.onclick = () => chooseCategory(f.dataset.category);
  }
  picker.onchange = () => chooseCategory(picker.value);
  schools.forEach(b => b.onclick = () => { school = b.dataset.school; update(); });
  views.forEach((v, i) => v.onclick = () => { list = i === 1; update(); });
  sort.onchange = reorder;
  input.oninput = update;
  $("#empty button").onclick = () => {
    input.value = "";
    chooseCategory("");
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
