"""Markdown einmal beim Build rendern. Die veröffentlichte Seite braucht nur einen Dateiserver."""
from dataclasses import dataclass
from hashlib import sha256
from html import escape, unescape
import json
from pathlib import Path
import re
import shutil
from string import Template
import subprocess
from urllib.parse import quote

from markdown_it import MarkdownIt
import yaml

from kochbuch import names_for, slugify

MD = MarkdownIt("commonmark", {"html": False}).enable(["table", "strikethrough"])
CATEGORIES = {
    "Vorspeisen": "starter", "Suppen": "soup", "Salate": "leaf", "Pasta": "pasta", "Pizza": "pizza",
    "Fleisch und BBQ": "grill", "Asiatisch": "rice", "Linsen": "bean", "Brot": "loaf", "Backen": "bread",
    "Fingerfood & Party": "party", "Cocktails und Drinks": "drink", "Saucen und Fonds": "pot",
    "Grundsaucen": "sauce", "Grundtechniken": "knife",
}


@dataclass
class Recipe:
    slug: str
    title: str
    categories: list[str]
    countries: list[str]
    minutes: int | None
    servings: int | None
    difficulty: str
    extras: list[str]
    image: str
    body: str
    added: int | float
    schools: list[str]
    alias: str


def dates(root):
    """Erstellungsreihenfolge aus Git, neue lokale Dateien zuerst."""
    try:
        log = subprocess.check_output(
            ["git", "log", "--diff-filter=A", "--format=%ct", "--name-only", "-z", "--", "recipes/"],
            cwd=root, text=True, stderr=subprocess.DEVNULL)
    except (OSError, subprocess.CalledProcessError):
        return {}
    result = {}
    stamp = 0
    for part in log.split("\0"):
        part = part.strip()
        if part.isdecimal():
            stamp = int(part)
        elif part:
            result.setdefault(part, stamp)
    return result


def read_recipe(path, added):
    source = path.read_text(encoding="utf-8-sig")
    parts = re.split(r"^---[ \t]*$", source, maxsplit=2, flags=re.MULTILINE)
    if len(parts) != 3 or parts[0].strip():
        raise ValueError("YAML-Kopf zwischen zwei Zeilen mit --- fehlt.")
    meta = yaml.safe_load(parts[1])
    if not isinstance(meta, dict):
        raise ValueError("Ungültiger YAML-Kopf.")

    def field(key):
        value = meta.get(key)
        if value is None:
            return ""
        if not isinstance(value, str):
            raise ValueError(f"{key} muss Text sein.")
        return value.strip()

    def number(key):
        if meta.get(key) in (None, ""):
            return None
        value = str(meta[key])
        if not value.isdecimal() or int(value) < 1:
            raise ValueError(f"{key} muss eine positive ganze Zahl sein.")
        return int(value)

    title, categories = field("title"), names_for(meta.get("category"), "category")
    countries = meta.get("countries")
    countries = [] if countries in (None, [], "") else names_for(countries, "countries")
    if not title or not parts[2].strip():
        raise ValueError("Titel, Kategorie und Rezepttext sind erforderlich.")
    tags = meta.get("tags") or []
    if not isinstance(tags, list) or not all(isinstance(t, str) for t in tags):
        raise ValueError("tags muss eine Liste von Texten sein.")
    extras = list(dict.fromkeys(t for t in [field("cuisine"), field("cost"), *tags] if t))
    schools = meta.get("schools", [])
    if not isinstance(schools, list) or not all(c in ("Frankreich", "Italien") for c in schools):
        raise ValueError("schools erwartet eine Liste aus Frankreich und/oder Italien.")
    image = field("image")
    if image and (Path(image).name != image or Path(image).suffix.lower() not in
                  {".jpg", ".jpeg", ".png", ".webp", ".avif"}):
        raise ValueError("image erwartet einen Bilddateinamen ohne Pfad.")
    return Recipe(slugify(path.stem), title, categories, countries, number("time"), number("servings"),
                  field("difficulty"), extras, image, MD.render(parts[2]), added, schools, field("alias"))


def icon(name):
    return f'<svg aria-hidden="true"><use href="#i-{name}"/></svg>'


def metadata(r):
    items = []
    if r.minutes:
        items.append(("clock", f"{r.minutes} Min."))
    if r.difficulty:
        items.append(("level", escape(r.difficulty.capitalize())))
    if r.servings:
        items.append(("people", f'{r.servings} {"Portion" if r.servings == 1 else "Portionen"}'))
    return "".join(f"<span>{icon(key)}{value}</span>" for key, value in items)


def picture(r, prefix="", lazy=False):
    if not r.image:
        return f'<div class="fallback"><img src="{prefix}logo.svg" alt=""></div>'
    loading = ' loading="lazy"' if lazy else ""
    return f'<img src="{prefix}images/{quote(r.image)}" alt=""{loading}>'


def caption(r):
    return escape(" · ".join(r.categories) + (" · " + r.alias if r.alias else ""))


def country_links(r):
    if not r.countries:
        return ""
    links = "".join(f'<a href="../index.html?land={quote(name, safe="")}">{escape(name)}</a>'
                    for name in r.countries)
    return f'<nav class="countries" aria-label="Länder">{links}</nav>'


def card(r, index):
    text = unescape(re.sub(r"<[^>]*>", " ", r.body))
    search = " ".join([r.title, *r.categories, *r.countries, r.difficulty, r.alias, *r.extras, *r.schools, *text.split()])
    return f"""<article class="card" data-categories="{escape(json.dumps(r.categories, ensure_ascii=False))}"
        data-countries="{escape(json.dumps(r.countries, ensure_ascii=False))}"
        data-schools="{' '.join(r.schools)}" data-time="{r.minutes or ''}" data-search="{escape(search)}">
      <a href="r/{r.slug}.html">
        <div class="photo">{picture(r, lazy=index >= 3)}</div>
        <div class="caption">
          <div class="eyebrow">{caption(r)}</div>
          <h2>{escape(r.title)}</h2>
          <div class="meta">{metadata(r)}</div>
        </div>
      </a>
    </article>"""


def filters(recipes, tutorials):
    names = {name for r in recipes for name in r.categories}
    if tutorials:
        names.add("Grundtechniken")
    names = sorted(names, key=lambda n: (list(CATEGORIES).index(n) if n in CATEGORIES else 99, n.casefold()))
    return "".join(
        f'<button data-category="{escape(name)}" aria-pressed="false">'
        f'{icon(CATEGORIES.get(name, "tag"))}{escape(name)}</button>' for name in names)


def guide(root):
    """Je Markdown-Datei ein Kapitel, je H2 eine kurze Anleitung."""
    chapters = []
    for path in sorted((root / "techniken").glob("*.md")):
        if path.is_symlink() or path.name.startswith("."):
            continue
        source = path.read_text(encoding="utf-8-sig").strip()
        chapter, *items = re.split(r"^## +", source, flags=re.MULTILINE)
        if not chapter.startswith("# ") or not items:
            raise ValueError(f"{path.name}: Kapitel mit # und Anleitungen mit ## beginnen.")
        rows = []
        for item in items:
            title, _, body = item.partition("\n")
            if not title.strip() or not body.strip():
                raise ValueError(f"{path.name}: Anleitung ohne Überschrift oder Inhalt.")
            rows.append(f'<details><summary>{escape(title.strip())}{icon("down")}</summary>'
                        f'<div>{MD.render(body.strip())}</div></details>')
        chapters.append(f'<section class="chapter"><h3>{escape(chapter[2:].strip())}</h3>'
                        f'{"".join(rows)}</section>')
    return "\n".join(chapters)


def build(root):
    web = root / "web"
    out = root / "_site"
    tutorials = guide(root)
    dates_by_path = dates(root)
    recipes = []
    seen = set()
    for path in sorted((root / "recipes").iterdir()):
        if path.suffix.lower() != ".md" or path.stem.lower() == "template" or path.name.startswith("."):
            continue
        try:
            if path.is_symlink() or not path.is_file():
                raise ValueError("Reguläre Datei erwartet.")
            r = read_recipe(path, dates_by_path.get(path.relative_to(root).as_posix(), float("inf")))
            if r.slug in seen:
                raise ValueError(f"Doppelter Dateiname nach Vereinheitlichung: {r.slug}")
            if r.image:
                pic = root / "images" / r.image
                if pic.is_symlink() or not pic.is_file():
                    raise ValueError(f"Bild images/{r.image} fehlt oder ist ein Link.")
            seen.add(r.slug)
            recipes.append(r)
        except (ValueError, yaml.YAMLError) as error:
            raise ValueError(f"{path.name}: {error}") from error
    recipes.sort(key=lambda r: (-r.added, r.title.casefold()))

    def template(name):
        return Template((web / name).read_text(encoding="utf-8"))

    base, home, detail = (template(f"{name}.html") for name in ("base", "home", "detail"))
    symbols = (web / "icons.svg").read_text(encoding="utf-8")
    if out.exists():
        shutil.rmtree(out)
    (out / "r").mkdir(parents=True)
    (out / "images").mkdir()
    shutil.copytree(web / "fonts", out / "fonts")
    for name in ["app.js", "style.css", "logo.svg"]:
        shutil.copyfile(web / name, out / name)

    version = sha256((web / "style.css").read_bytes() + (web / "app.js").read_bytes()).hexdigest()[:10]

    def write(path, title, prefix, content):
        html = base.substitute(title=escape(title), prefix=prefix, content=content, symbols=symbols,
                               version=version)
        (out / path).write_text(html, encoding="utf-8")

    write("index.html", "Kochbuch", "", home.substitute(
        filters=filters(recipes, tutorials), tutorials=tutorials,
        countries="".join(f"<option>{escape(name)}</option>" for name in
                          sorted({name for r in recipes for name in r.countries}, key=str.casefold)),
        cards="\n".join(card(r, i) for i, r in enumerate(recipes))))
    for r in recipes:
        if r.image:
            shutil.copyfile(root / "images" / r.image, out / "images" / r.image)
        write(f"r/{r.slug}.html", r.title + " · Kochbuch", "../", detail.substitute(
            name=escape(r.title), category=caption(r), photo=picture(r, "../"),
            meta=metadata(r), countries=country_links(r), extras=escape(" · ".join(r.extras)), body=r.body))
    return len(recipes)
