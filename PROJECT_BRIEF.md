# Pokémon Blaze Black 2 / Volt White 2 Redux – Dashboard

## Ziel
Eine eigenständige Web-App (HTML/JS), um Pokémon aus dem ROM-Hack "Blaze Black 2 Redux"
zu durchsuchen (Name auf Deutsch ODER Englisch), mit:
- Stats
- Entwicklungsbedingungen (Level, Item, Sonderbedingung)
- Lvl-Up-Moveset (inkl. Kennzeichnung: Move evolution-exklusiv? Erst nach Evo lernbar? Gar nicht mehr?)
- TM-Kompatibilität
- Fundorte (Route, Methode, Wahrscheinlichkeit)
- Catchrate-Rechner (Gen-5-Fangformel)

## Bisherige Entscheidungen
- **Format**: Eigenständige HTML/JS-Datei(en), kein React-Artifact – soll selbst gehostet werden.
- **Umfang**: Schrittweise nach Generation. **Phase 1 = Gen 1 (Pokédex #1–151)**, danach Gen 2–5.
- **Datenstrategie (Hybrid)**: Redux-Änderungen aus den Originaldateien sind 100% verbindlich.
  Für Felder, die Redux NICHT verändert (z.B. Stats von ca. 70% der Pokémon), wird mit
  allgemeinem Pokémon-Wissen (Standard-Pokédex-Werte) aufgefüllt – im UI klar als
  "Redux-bestätigt" vs. "Standardwert" kennzeichnen.
- **TM-Kompatibilität**: Die Dateien dokumentieren nur NEU hinzugekommene TM-Kompatibilität
  durch Redux (z.B. "Now compatible with TM34"), nicht die volle Liste. Volle Basis-Liste
  fehlt noch als Datenquelle.

## Datenquellen
### Vom Nutzer hochgeladene Dateien (Original-Doku des Hacks, v1.4.1)
Liegen unter `data/` (Zeilenenden bereits auf Unix normalisiert):
- `pokemon_changes.txt` – Kernfile: pro Pokémon Stats-/Fähigkeits-/Typ-Änderungen,
  TM-Zusätze, **komplettes neues Lvl-Up-Moveset** (21542 Zeilen, alle 649 Mons)
- `evolution_changes.txt` – Liste aller geänderten Evolutionsmethoden
- `type_changes.txt` – Liste aller geänderten Typ-Kombinationen (+ Hinweis: kanonische
  Gen-6-Fairy-Retcons wie Clefairy/Togepi/Ralts sind NICHT separat gelistet, gelten aber)
- `wild_area_changes.txt` – Route-für-Route Encounter-Daten (Methode, Level, %-Chance)
- `legendary_locations.txt` – Legendary-Fundorte/Quest-Ablauf
- `gift_pokemon.txt` – Geschenk-Pokémon & Spezialbegegnungen
- `trade_changes.txt` – Tausch-NPCs
- `item_changes.txt` – Item-Änderungen, u.a. TM-Fundorte (ab Zeile ~80, Format "TMxx Name")
- `Trainer_Changes.txt`, `Changelog.txt` – eher nachrangig für dieses Projekt
- `gen1_changes_raw.txt` – bereits extrahierter Ausschnitt (#001–151) aus pokemon_changes.txt

Hinweis: `Gift_Pokemon.txt`, `Trade_Changes.txt`, `Evolution_Changes.txt`, `Type_Changes.txt`
etc. kamen ursprünglich nur als Chat-Text an, nicht als Datei – sind hier aber bereits
als .txt gesichert.

### Bekanntes Wiki (gleiche Daten, aber fertig aufbereitet)
- Seite: https://smilingzero.github.io/BlazeBlack2ReduxWiki/
- Quell-Repo: https://github.com/SmilingZero/BlazeBlack2ReduxWiki
  - Enthält Ordner `data/` und `scrapedJSON/` – das sind sehr wahrscheinlich die
    **fertig strukturierten Rohdaten** (vollständige Stats, volle TM-Liste, volle
    Encounter-Liste pro Pokémon), die die Wiki-Seiten generieren (`makePokemonDocs.py`,
    `pokemonDocWriter.py`, `encounterTableWriter.py`).
  - **Empfehlung für Claude Code**: Dieses Repo klonen und `data/` bzw. `scrapedJSON/`
    inspizieren – das könnte das komplette Vanilla-Baseline-Problem lösen (keine
    Diffs mehr nötig, sondern fertige Endwerte je Pokémon).
  - In der Browser-Umgebung dieses Chats war das nicht zugänglich: GitHub blockiert
    automatisierten Zugriff auf rohe Dateien (`raw.githubusercontent.com`) und einzelne
    Wiki-Seiten haben ein Navigationsmenü mit allen 649 Pokémon-Links, das jede Seite
    auf >10.000 Tokens Overhead aufbläst, bevor der eigentliche Inhalt kommt.

## Offene Punkte / nächste Schritte
1. Pokémon_Changes.txt für Gen 1 vollständig parsen (Stats/Ability/Typ-Diffs,
   TM-Zusätze, Lvl-Up-Moveset) → JSON.
2. Vanilla-Baseline für Gen 1 (Stats/Typ/Fähigkeiten/Evolution für die ~70%
   unveränderten Mons) ergänzen – idealerweise aus dem Wiki-Repo statt aus Wissen.
3. Wild_Area_Changes.txt parsen → pro Pokémon eine Fundort-Liste bauen (Format:
   Abschnitte je Route mit "~~~~~ Routenname ~~~~~", dann Encounter-Tabellen
   nach Methode: Grass/Surf/Fish/Shaking Spots etc., teils zwei Spalten
   Normal vs. Dark Spot/o.ä.).
4. Deutsch/Englisch-Namensliste für die Suche (für Gen 1 unkritisch, ich bin mir
   bei Gen-1-Namen sehr sicher; für spätere Gens ggf. verifizieren).
5. Catchrate-Rechner: Gen-5-Fangformel implementieren, Catch-Rate-Wert als
   editierbares Eingabefeld (Redux ändert nur 3 Pokémon-Catchrates – diese stehen
   in pokemon_changes.txt, suche nach "Catch Rate").
6. UI: Suche (DE/EN), Detailansicht mit Stats/Evolution/Moves/TMs/Fundorte,
   "Redux-bestätigt" vs. "Standardwert"-Kennzeichnung.
