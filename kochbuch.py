#!/usr/bin/env python3
"""Rezepte anlegen, prüfen und als statisches Kochbuch ausgeben."""
import argparse
import functools
import http.server
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys
import unicodedata

ROOT = Path(__file__).resolve().parent


def slugify(title):
    title = title.casefold().translate(str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue"}))
    title = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode()
    slug = re.sub("[^a-z0-9]+", "-", title).strip("-")
    if not slug:
        raise ValueError("Für den Dateinamen werden Buchstaben oder Zahlen benötigt.")
    return slug


def names_for(value, field):
    names = [value] if isinstance(value, str) else value
    if not isinstance(names, list) or not names or not all(isinstance(n, str) and n.strip() for n in names):
        raise ValueError(f"{field} erwartet einen Namen oder eine Liste von Namen.")
    return list(dict.fromkeys(n.strip() for n in names))


def create(root, title, category, countries=None):
    title = title.strip()
    names = names_for(category, "category")
    category = names[0] if len(names) == 1 else names
    if not title:
        raise ValueError("Bitte Titel und Kategorie angeben.")
    path = root / "recipes" / (slugify(title) + ".md")
    if path.stem == "template":
        raise ValueError("Template ist für die Vorlage reserviert.")
    template = (root / "Template.md").read_text(encoding="utf-8")
    fields = {"title": title, "category": category}
    if countries:
        fields["countries"] = names_for(countries, "countries")
    for key, value in fields.items():
        template, count = re.subn(
            rf"^{key}:.*$", lambda _: f"{key}: {json.dumps(value, ensure_ascii=False)}",
            template, count=1, flags=re.MULTILINE)
        if not count:
            raise ValueError(f"In Template.md fehlt das Feld {key}.")
    path.parent.mkdir(exist_ok=True)
    with path.open("x", encoding="utf-8") as file:
        file.write(template)
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    new = commands.add_parser("neu", help="Eine neue Markdown-Datei aus Template.md erstellen")
    new.add_argument("titel", nargs="?")
    new.add_argument("-k", "--kategorie", action="append", help="Kategorie, mehrfach möglich")
    new.add_argument("-l", "--land", action="append", help="Land, mehrfach möglich")
    new.add_argument("-e", "--edit", action="store_true", help="Anschließend im Editor öffnen")
    commands.add_parser("build", help="Website nach _site/ schreiben")
    serve = commands.add_parser("vorschau", help="Lokal bauen und anzeigen")
    serve.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    if args.command == "neu":
        title = args.titel or input("Rezeptname: ")
        category = args.kategorie or ("Sonstiges" if args.titel else
                                      input("Kategorie [Sonstiges]: ") or "Sonstiges")
        path = create(ROOT, title, category, args.land)
        print(f"Angelegt: {path.relative_to(ROOT)}")
        if args.edit:
            editor = os.getenv("VISUAL") or os.getenv("EDITOR") or "vi"
            subprocess.run([*shlex.split(editor), str(path)], check=True)
        return
    try:
        from build import build
    except ModuleNotFoundError as error:
        sys.exit(f"{error.name} fehlt. Bitte python3 -m pip install -r requirements.txt ausführen.")
    count = build(ROOT)
    print(f"{count} Rezepte in _site/ erstellt.")
    if args.command == "vorschau":
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT / "_site")
        with http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
            print(f"http://127.0.0.1:{args.port}/ (Strg+C zum Beenden)", flush=True)
            server.serve_forever()


if __name__ == "__main__":
    try:
        main()
    except FileExistsError as error:
        sys.exit(f"Datei existiert bereits: {error.filename}")
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
    except KeyboardInterrupt:
        pass
