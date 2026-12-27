# kochbuch

[Zum Kochbuch](https://adamsalato.github.io/kochbuch/) · [Rezeptdateien](recipes/) · [Vorlage](Template.md)

Ein Rezept pro Markdown-Datei. Ein Push auf `main` erzeugt die Übersicht, die Kategorien und alle Rezeptseiten neu. Die Suche läuft im Browser und durchsucht Namen, Zutaten, Zubereitung und Schlagwörter. Mit `/` springst du ins Suchfeld. Die Herzen speichern Favoriten nur in diesem Browser.

## Ein Rezept hinzufügen

Im Projektordner mit Python 3.10 oder neuer ausführen. Zum Anlegen brauchst du keine Pakete zu installieren.

```bash
./kochbuch.py neu "Kürbissuppe" -k Suppen -e
```

Das erzeugt `recipes/kuerbissuppe.md` und öffnet die Datei in deinem Editor (`VISUAL`, `EDITOR` oder `vi`). Ohne `-e` legst du nur die Datei an. Mit `python3 kochbuch.py neu` fragt das Terminal Titel und Kategorie ab. Vorhandene Dateien bleiben erhalten.

**Alternativ** kopierst du die Vorlage und bearbeitest sie selbst.

```bash
cp Template.md recipes/kuerbissuppe.md
```

Zutaten und Zubereitung eintragen, dann speichern und veröffentlichen.

```bash
git add recipes/kuerbissuppe.md
git commit -m "Kürbissuppe ergänzen"
git push
```

Für eine neue Kategorie genügt der Eintrag im Rezept. Wenn das letzte Rezept einer Kategorie verschwindet, verschwindet auch ihr Filter. Die Sortierung „Neueste zuerst“ nutzt den ersten Git-Commit der Datei. Bei gleichem Zeitpunkt entscheidet der Titel.

## Beispiel für eine Rezeptdatei

```markdown
---
title: "Zitronenbutter"
category: "Grundrezepte"
time: 5
servings: 4
difficulty: einfach
tags: [vegetarisch, schnell]
---

## Zutaten

- 100 g weiche Butter
- 1 Bio-Zitrone
- Salz

## Zubereitung

1. Zitrone heiß waschen und die gelbe Schale fein abreiben.
2. Butter mit dem Abrieb und etwas Salz verrühren.
```

Erforderlich sind `title`, `category` und ein Rezepttext. Namen mit Doppelpunkt oder Raute in Anführungszeichen setzen. Zeit in Minuten und Portionen als positive ganze Zahlen eintragen oder leer lassen. Auch `cuisine`, `cost` und `tags` sind optional. Überschriften, Listen, Tabellen und Links lassen sich in Markdown schreiben. Rohes HTML erscheint als Text.

Für ein eigenes Bild zum Beispiel `images/kuerbissuppe.jpg` ablegen, im Kopf `image: kuerbissuppe.jpg` ergänzen und vor dem Commit zusätzlich `git add images/kuerbissuppe.jpg` ausführen. JPG, PNG, WebP und AVIF sind möglich. Ohne Bild erscheint die Küchenillustration.

## Lokale Vorschau

Nur für den lokalen Build werden zwei Python-Pakete benötigt. Auf Debian und Ubuntu setzt der erste Befehl das Paket `python3-venv` voraus. Falls beide Pakete bereits installiert sind, reicht der letzte Befehl.

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 kochbuch.py vorschau
```

[Lokale Vorschau öffnen](http://127.0.0.1:8000/). Nach Änderungen mit Strg+C beenden und neu starten. Für den reinen Build genügt `python3 kochbuch.py build`. Der gesamte Ordner `_site/` wird dabei neu erzeugt. Eigene Inhalte immer in `recipes/` und `images/` pflegen.

Tests laufen mit `python3 -m unittest discover -s tests`.

## GitHub Pages

Einmalig im Repository unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** wählen. Dann auf `main` pushen oder den Workflow **Kochbuch veröffentlichen** unter **Actions** manuell starten. Der [Workflow](.github/workflows/pages.yml) testet die Rezepte, baut die Website und lädt nur `_site/` zu Pages hoch. Bei einem Fehler bleibt die letzte erfolgreiche Version online. Fehlerhafte Eingaben stehen im Build-Protokoll zusammen mit dem Dateinamen.

[GitHub erklärt eigene Pages-Workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Startbestand und Gestaltung

Chili con carne und Linsen Moonknight stammen aus AdamCook. Die Zubereitung der Linsen ist ein ergänzter Vorschlag. Zitronenpasta, Bauernsalat, Pizza und Zimtschnecken sind Beispielrezepte. Zum Entfernen die jeweilige Markdown-Datei und ihr Bild löschen und die Änderungen committen.

Die Illustration und die sechs Rezeptbilder sind KI-generiert. Die Schriften [DM Sans](web/fonts/dm-sans-LICENSE.txt) und [Fraunces](web/fonts/fraunces-LICENSE.txt) liegen mit ihren Lizenzen im Projekt. Die Website lädt keine externen Schriftarten oder Skripte.
