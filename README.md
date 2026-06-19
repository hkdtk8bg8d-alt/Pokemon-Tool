# Blaze Black 2 Redux – Pokédex-Dashboard

Eigenständige Web-App (reines HTML/JS, kein Build-Framework) zum Durchsuchen der
Pokémon aus dem ROM-Hack **Blaze Black 2 / Volt White 2 Redux**.

**Phase 1 ist umgesetzt: Generation 1 (Pokédex #1–151).** Spätere Generationen
lassen sich mit demselben Pipeline-Schritt ergänzen.

## Funktionen

- **Suche** auf Deutsch *oder* Englisch sowie nach Pokédex-Nummer.
- **Statuswerte** als Balken – mit Redux-Endwert *und* Originalwert; geänderte
  Werte sind mit ▲/▼ und der Differenz markiert.
- **Profil**: Fähigkeiten, Entwicklungsbedingungen, wildes Item, Fangrate.
- **Typ-Verteidigung** (Immunitäten, Schwächen, Resistenzen) – vorgerechnet.
- **Lvl-Up-Attacken, TM/VM, Lehrer-Attacken** mit Typ/Kategorie/Stärke/Genauigkeit
  und Effekt-Tooltip beim Überfahren.
- **Fundorte** je Pokémon (Ort, Methode, Level, Wahrscheinlichkeit).
- **Fangrechner** nach der Gen-5-Formel (Fangrate, Ziel-KP, Ball, Statuszustand
  als editierbare Eingaben).

## Starten

Die App ist statisch. Einfach öffnen:

```
app/index.html
```

Sie funktioniert direkt per Doppelklick (`file://`), weil die Daten als JS
eingebettet sind (`app/data/gen1.js`, setzt `window.REDUX_DATA`) – kein
`fetch`/Server nötig. Zum Selbst-Hosten den Ordner `app/` ausliefern.

## Datenherkunft

Statt die Redux-Änderungen mühsam aus den Hack-Doku-Textdateien zu *diffen*,
nutzt das Projekt die bereits fertig strukturierten Endwerte aus dem
[BlazeBlack2ReduxWiki](https://github.com/SmilingZero/BlazeBlack2ReduxWiki).
Dessen `scrapedJSON/` enthält pro Pokémon die **fertigen Redux-Werte** (inkl.
`VANILLA STATS` als Original-Vergleich), vollständige Move-/TM-Listen,
Entwicklungen, vorgerechnete Typ-Verteidigung und eine invertierte
Encounter-Tabelle.

Die benötigten Quelldateien (#1–151, Encounter-Tabelle, Move-Beschreibungen)
liegen reproduzierbar unter `data/wiki_source/`.

### Dataset neu bauen

```
python3 scripts/build_dataset.py
```

Erzeugt `app/data/gen1.js` aus `data/wiki_source/`. Deutsche Namen und die
Standard-Gen-5-Fangraten für #1–151 sind im Skript hinterlegt (Redux ändert in
Gen 1 keine Fangraten – Änderungen betreffen nur Unown und die Beldum-Reihe).

## Projektstruktur

```
app/
  index.html        # UI-Gerüst
  style.css
  app.js            # Such-/Detail-Logik + Fangrechner
  data/gen1.js      # generierte Daten (window.REDUX_DATA)
data/wiki_source/   # vendored Quelldaten aus dem Wiki-Repo (Gen 1)
scripts/build_dataset.py
PROJECT_BRIEF.md    # ursprüngliches Briefing
*.txt               # Original-Doku des Hacks (v1.4.1)
```

## Noch offen / nächste Schritte

- **Gen 2–5** durch Vendoring der restlichen `scrapedJSON/pokemon/`-Dateien und
  Erweitern von `GEN1_RANGE`/Namens-/Fangraten-Tabellen.
- **Move-Verfügbarkeit über Entwicklungen** kennzeichnen (z.B. „nur vor der
  Entwicklung lernbar"): Datenbasis ist vorhanden, Logik noch nicht umgesetzt.
- Optional: offizielle Sprites einbinden (`speciesImageLookup.json` im Wiki-Repo).
```
