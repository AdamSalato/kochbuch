"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const params = new URLSearchParams(location.search);
const grid = $("#collection");
const input = $("input");
const sort = $(".ordering select");
const country = $("#country");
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
const countries = cards.map(c => JSON.parse(c.dataset.countries));
const countryNames = new Map(all("#country option").filter(o => o.value)
  .map(o => [normalizeText(o.value), o.value]));
// Nur ganze Suchwörter als Land behandeln, z. B. „USA“ statt „zusammen“.
const aliases = {
  Argentinien: ["argentinisch"], Australien: ["australisch"], China: ["chinesisch"],
  Deutschland: ["deutsch"], Frankreich: ["französisch", "franzoesisch"],
  Griechenland: ["griechisch"], Italien: ["italienisch"], Japan: ["japanisch"],
  Mexiko: ["mexikanisch"], Südkorea: ["korea", "suedkorea", "koreanisch", "südkoreanisch"],
  Thailand: ["thai", "thailändisch", "thailaendisch"], Uruguay: ["uruguayisch"],
  USA: ["amerikanisch", "us-amerikanisch"]
};
for (const name of new Set(countries.flat())) {
  for (const alias of aliases[name] || []) countryNames.set(normalizeText(alias), name);
}
const terms = cards.map(c => normalizeText(c.dataset.search));
let category = params.get("kategorie") || "";
let school = params.get("schule") || "";
let list = params.has("liste");

function query() {
  const values = new URLSearchParams();
  if (category) values.set("kategorie", category);
  if (country.value) values.set("land", country.value);
  if (school) values.set("schule", school);
  if (input.value) values.set("q", input.value);
  if (list) values.set("liste", "1");
  if (sort.value !== "new") values.set("sort", sort.value);
  return values.size ? "?" + values : "";
}

function updateGuide(words, hasCountry) {
  const showGuide = !hasCountry && (!category || category === "Grundtechniken");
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
  $(".country").hidden = category === "Grundtechniken" || country.options.length < 2;
  $("#schools").hidden = category !== "Grundsaucen";
  for (const b of schools) b.setAttribute("aria-pressed", b.dataset.school === school);
  const selected = new Set(country.value ? [country.value] : []);
  const words = [];
  const search = normalizeText(input.value).trim();
  for (const word of countryNames.has(search) ? [search] : search.split(/\s+/)) {
    const name = countryNames.get(word) || countryNames.get(word.replace(/(isch|deutsch)e[nmrs]?$/, "$1"));
    if (name && category !== "Grundtechniken") selected.add(name);
    else words.push(word);
  }
  const required = [...selected];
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
      || !required.every(name => countries[i].includes(name))
      || !words.every(word => terms[i].includes(word));
    const link = card.querySelector("a");
    link.search = suffix;
    if (!card.hidden) count++;
  });
  const tutorials = updateGuide(words, required.length > 0);
  const hits = count + tutorials;
  const labels = [];
  if (count) labels.push(count + (count === 1 ? " Rezept" : " Rezepte"));
  if (tutorials) labels.push(tutorials + (tutorials === 1 ? " Anleitung" : " Anleitungen"));
  $("#count").textContent = labels.join(" · ") || "0 Treffer";
  $(".ordering").hidden = $(".views").hidden = !count;
  grid.hidden = !count;
  $("#empty").hidden = hits > 0;
  if (!hits) {
    const blank = !cards.length && !chapters.length;
    $("#empty h2").textContent = blank ? "Noch keine Einträge" : "Keine Treffer";
    $("#empty p").textContent = blank ? ""
      : "Ändere den Suchbegriff, das Land oder die Kategorie.";
    $("#empty button").hidden = blank;
  }
}

function chooseCategory(name) {
  category = name;
  if (category === "Grundtechniken") country.value = "";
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
  if (category !== "Grundtechniken") country.value = countryNames.get(normalizeText(params.get("land") || "")) || "";
  country.onchange = update;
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
    country.value = "";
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
