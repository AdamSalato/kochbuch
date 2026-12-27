# kochbuch

[Zum Kochbuch](https://adamsalato.github.io/kochbuch/) · [Rezeptdateien](recipes/) · [Vorlage](Template.md)

Ein Rezept pro Markdown-Datei. Ein Push auf `main` erzeugt die Übersicht, die Kategorien und alle Rezeptseiten neu. Die Suche läuft im Browser und durchsucht Namen, Zutaten, Zubereitung, Schlagwörter und Grundtechniken. Mit `/` springst du ins Suchfeld.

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

### Mehrere Kategorien für ein Rezept

Verwende `-k` mehrmals, zum Beispiel `./kochbuch.py neu "Yakitori" -k Asiatisch -k "Fleisch und BBQ"`. Direkt in Markdown genügt eine Liste wie `category: [Grundsaucen, Fleisch und BBQ]`. Ein einzelner Name wie `category: Pasta` funktioniert weiterhin. In der Gesamtansicht erscheint jedes Rezept genau einmal.

### Länder als Tags

Im Feld **Alle Länder** lassen sich die Rezepte nach Land filtern. Der Filter funktioniert zusammen mit Kategorien und Suche. Auf der Rezeptseite öffnet ein Klick auf ein Land die zugehörigen Rezepte. Für die vorhandenen Länder funktioniert auch die Suche nach der Küche, etwa `italienisch` oder `koreanisch Reis`.

Trage im Markdown zum Beispiel `countries: [Frankreich, Italien]` ein. Auch `countries: Italien` ist möglich. Neue Ländernamen erscheinen beim nächsten Build automatisch in der Auswahl. Lass das Feld leer oder verwende `countries: []`, wenn das Rezept keinem Land zugeordnet ist. Die Tags beschreiben die kulinarische Zuordnung, auch bei regionalen Varianten und inspirierten Rezepten. Das Feld `schools` für die Einteilung der Grundsaucen bleibt unabhängig davon.

Im Terminal kannst du `-l` oder `--land` mehrfach verwenden.

```bash
./kochbuch.py neu "Kartoffelgratin" -k Beilagen -l Frankreich -e
./kochbuch.py neu "Flammkuchen" -k Backen -l Frankreich -l Deutschland -e
```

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

Für ein eigenes Bild zum Beispiel `images/kuerbissuppe.jpg` ablegen, im Kopf `image: kuerbissuppe.jpg` ergänzen und vor dem Commit zusätzlich `git add images/kuerbissuppe.jpg` ausführen. JPG, PNG, WebP und AVIF sind möglich. Ohne Bild erscheint das Kochbuch-Logo.

## Grundtechniken ergänzen

Die [Grundtechniken](https://adamsalato.github.io/kochbuch/?kategorie=Grundtechniken) erscheinen als einzeln aufklappbare Anleitungen. Sie liegen in [techniken/](techniken/) und haben keine Rezeptfelder. Für eine neue Anleitung eine passende Datei öffnen und eine Überschrift mit zwei Rauten sowie einen kurzen Text hinzufügen. Für ein neues Kapitel eine eigene Markdown-Datei mit diesem Aufbau anlegen.

```markdown
# Küchengeräte

## Pfeffermühle einstellen

Mahle etwas Pfeffer auf einen hellen Teller. Verstelle den Mahlgrad in kleinen Schritten und vergleiche die Körnung.
```

Der Dateiname bestimmt die Reihenfolge der Kapitel. Nach dem Push durchsucht die Website Kapitel, Titel und Texte automatisch. Die Anleitungen orientieren sich unter anderem am [Ausbildungsrahmenplan für Köchinnen und Köche](https://www.bibb.de/dienst/berufesuche/de/index_berufesuche.php/regulation/Koch_2022.pdf) und am [Glossar zu Schnittformen](https://www.chefsculinar.de/die-fachbegriffe-der-profikoche-teil-ii-50205.htm). Hinweise zur Küchenhygiene folgen dem [BfR](https://www.bfr.bund.de/fragen-und-antworten/thema/lebensmittelinfektionen-im-privathaushalt-quellen-erkennen-risiken-vermeiden) und den [Empfehlungen der FDA zu Eiern](https://www.fda.gov/food/people-risk-foodborne-illness/dairy-and-eggs-food-safety-moms-be).

## Grundsaucen nach Kochschule

Im Filter [Grundsaucen](https://adamsalato.github.io/kochbuch/?kategorie=Grundsaucen) lassen sich die beiden Einteilungen einzeln auswählen. Die Rezepte sind für die heimische Küche formuliert.

| [Frankreich](https://adamsalato.github.io/kochbuch/?kategorie=Grundsaucen&schule=Frankreich) | [Italien](https://adamsalato.github.io/kochbuch/?kategorie=Grundsaucen&schule=Italien) |
| --- | --- |
| Béchamel | Besciamella |
| Velouté | Vellutata comune |
| Sauce Espagnole | Salsa spagnola |
| Sauce tomate | Salsa di pomodoro |
| Sauce Hollandaise | Vellutata di pesce |

Die ersten drei Zeilen teilen sich jeweils ein Rezept. Die Tomatensaucen haben unterschiedliche Ansätze. Fischvelouté zählt in der französischen Einteilung zur Velouté-Familie und in der gewählten italienischen Einteilung separat. Die letzte Tabellenzeile zeigt zwei unterschiedliche Saucen.

Für Frankreich gilt hier die [Fünferliste der Escoffier School](https://www.escoffier.edu/blog/value-of-culinary-education/french-culinary-education-french-cooking-techniques-chefs-need-to-know/). Italienische Kochschulen unterscheiden sich in der Zählweise. Grundlage ist die Übersicht des [Istituto Italiano della Cucina e Pasticceria, S. 7](https://www.study-university.com/wp-content/uploads/2023/06/LEZIONE-MONOTEMATICA-I-SUGHI-DI-TERRA.pdf#page=7).

Mit `alias: Besciamella` erscheint die italienische Bezeichnung auf der Karte und in der Suche. Das optionale Feld `schools: [Frankreich, Italien]` ordnet ein gemeinsames Rezept beiden Listen zu. Ohne dieses Feld erscheinen weitere Rezepte der Kategorie Grundsaucen unter „Weitere Klassiker“. Regionale Saucen wie Pesto und Ragù stehen dort neben Mayonnaise und Vinaigrette.

## Lokale Vorschau

Nur für den lokalen Build werden zwei Python-Pakete benötigt. Auf Debian und Ubuntu setzt der erste Befehl das Paket `python3-venv` voraus. Falls beide Pakete bereits installiert sind, reicht der letzte Befehl.

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 kochbuch.py vorschau
```

[Lokale Vorschau öffnen](http://127.0.0.1:8000/). Nach Änderungen mit Strg+C beenden und neu starten. Für den reinen Build genügt `python3 kochbuch.py build`. Der gesamte Ordner `_site/` wird dabei neu erzeugt. Eigene Inhalte immer in `recipes/`, `techniken/` und `images/` pflegen.

Tests laufen mit `python3 -m unittest discover -s tests`.

## GitHub Pages

Einmalig im Repository unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** wählen. Dann auf `main` pushen oder den Workflow **Kochbuch veröffentlichen** unter **Actions** manuell starten. Der [Workflow](.github/workflows/pages.yml) testet die Rezepte, baut die Website und lädt nur `_site/` zu Pages hoch. Bei einem Fehler bleibt die letzte erfolgreiche Version online. Fehlerhafte Eingaben stehen im Build-Protokoll zusammen mit dem Dateinamen.

[GitHub erklärt eigene Pages-Workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Startbestand und Gestaltung

Chili con carne und Linsen Moonknight stammen aus AdamCook. Die Zubereitung der Linsen ist ein ergänzter Vorschlag. Zitronenpasta, Bauernsalat, Pizza und Zimtschnecken sind Beispielrezepte. Zum Entfernen die jeweilige Markdown-Datei und ihr Bild löschen und die Änderungen committen.

Die bisherigen Rezeptbilder sind KI-generiert. Die Schriften [DM Sans](web/fonts/dm-sans-LICENSE.txt) und [Fraunces](web/fonts/fraunces-LICENSE.txt) liegen mit ihren Lizenzen im Projekt. Die Website lädt keine externen Schriftarten oder Skripte.
