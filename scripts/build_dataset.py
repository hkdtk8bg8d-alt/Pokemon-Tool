#!/usr/bin/env python3
"""Build the standalone Gen-1 dataset for the Blaze Black 2 Redux dashboard.

Primary source: the SmilingZero/BlazeBlack2ReduxWiki repo, vendored under
``data/wiki_source/``. Those files already contain the *finished* Redux
end-values per Pokemon (STATS + VANILLA STATS, full move/TM lists, evolutions,
type defenses) plus an inverted per-Pokemon encounter table -- so no diffing
against a vanilla baseline is required.

Output: ``app/data/gen1.js`` which assigns ``window.REDUX_DATA`` so the app
works even when opened directly from the filesystem (file://), with no fetch.

Run:  python3 scripts/build_dataset.py
"""

import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "data", "wiki_source")
OUT = os.path.join(ROOT, "app", "data", "gen1.js")

GEN1_RANGE = range(1, 152)  # National Dex #1-151

# German Gen-1 names, keyed by National Dex number (mapped by number, not by
# the English name, to stay robust against the wiki's Nidoran-gender spelling).
DE_NAMES = {
    1: "Bisasam", 2: "Bisaknosp", 3: "Bisaflor", 4: "Glumanda", 5: "Glutexo",
    6: "Glurak", 7: "Schiggy", 8: "Schillok", 9: "Turtok", 10: "Raupy",
    11: "Safcon", 12: "Smettbo", 13: "Hornliu", 14: "Kokuna", 15: "Bibor",
    16: "Taubsi", 17: "Tauboga", 18: "Tauboss", 19: "Rattfratz", 20: "Rattikarl",
    21: "Habitak", 22: "Ibitak", 23: "Rettan", 24: "Arbok", 25: "Pikachu",
    26: "Raichu", 27: "Sandan", 28: "Sandamer", 29: "Nidoran♀", 30: "Nidorina",
    31: "Nidoqueen", 32: "Nidoran♂", 33: "Nidorino", 34: "Nidoking", 35: "Piepi",
    36: "Pixi", 37: "Vulpix", 38: "Vulnona", 39: "Pummeluff", 40: "Knuddeluff",
    41: "Zubat", 42: "Golbat", 43: "Myrapla", 44: "Duflor", 45: "Giflor",
    46: "Paras", 47: "Parasek", 48: "Bluzuk", 49: "Omot", 50: "Digda",
    51: "Digdri", 52: "Mauzi", 53: "Snobilikat", 54: "Enton", 55: "Entoron",
    56: "Menki", 57: "Rasaff", 58: "Fukano", 59: "Arkani", 60: "Quapsel",
    61: "Quaputzi", 62: "Quappo", 63: "Abra", 64: "Kadabra", 65: "Simsala",
    66: "Machollo", 67: "Maschock", 68: "Machomei", 69: "Knofensa",
    70: "Ultrigaria", 71: "Sarzenia", 72: "Tentacha", 73: "Tentoxa",
    74: "Kleinstein", 75: "Georok", 76: "Geowaz", 77: "Ponita", 78: "Gallopa",
    79: "Flegmon", 80: "Lahmus", 81: "Magnetilo", 82: "Magneton", 83: "Porenta",
    84: "Dodu", 85: "Dodri", 86: "Jurob", 87: "Jugong", 88: "Sleima",
    89: "Sleimok", 90: "Muschas", 91: "Austos", 92: "Nebulak", 93: "Alpollo",
    94: "Gengar", 95: "Onix", 96: "Traumato", 97: "Hypno", 98: "Krabby",
    99: "Kingler", 100: "Voltobal", 101: "Lektrobal", 102: "Owei",
    103: "Kokowei", 104: "Tragosso", 105: "Knogga", 106: "Kicklee",
    107: "Nockchan", 108: "Schlurp", 109: "Smogon", 110: "Smogmog",
    111: "Rihorn", 112: "Rizeros", 113: "Chaneira", 114: "Tangela",
    115: "Kangama", 116: "Seeper", 117: "Seemon", 118: "Goldini", 119: "Golking",
    120: "Sterndu", 121: "Starmie", 122: "Pantimos", 123: "Sichlor",
    124: "Rossana", 125: "Elektek", 126: "Magmar", 127: "Pinsir", 128: "Tauros",
    129: "Karpador", 130: "Garados", 131: "Lapras", 132: "Ditto", 133: "Evoli",
    134: "Aquana", 135: "Blitza", 136: "Flamara", 137: "Porygon",
    138: "Amonitas", 139: "Amoroso", 140: "Kabuto", 141: "Kabutops",
    142: "Aerodactyl", 143: "Relaxo", 144: "Arktos", 145: "Zapdos",
    146: "Lavados", 147: "Dratini", 148: "Dragonir", 149: "Dragoran",
    150: "Mewtu", 151: "Mew",
}

# Standard Gen-5 catch rates for #1-151. Redux only changes catch rates for
# Unown (#201) and the Beldum line (#374-376) -- none in Gen 1 -- so these are
# the in-game values. The app exposes catch rate as an editable field anyway.
CATCH_RATES = {
    1: 45, 2: 45, 3: 45, 4: 45, 5: 45, 6: 45, 7: 45, 8: 45, 9: 45, 10: 255,
    11: 120, 12: 45, 13: 255, 14: 120, 15: 45, 16: 255, 17: 120, 18: 45,
    19: 255, 20: 127, 21: 255, 22: 90, 23: 255, 24: 90, 25: 190, 26: 75,
    27: 255, 28: 90, 29: 235, 30: 120, 31: 45, 32: 235, 33: 120, 34: 45,
    35: 150, 36: 25, 37: 190, 38: 75, 39: 170, 40: 50, 41: 255, 42: 90,
    43: 255, 44: 120, 45: 45, 46: 190, 47: 75, 48: 190, 49: 75, 50: 255,
    51: 50, 52: 255, 53: 90, 54: 190, 55: 75, 56: 190, 57: 75, 58: 190,
    59: 75, 60: 255, 61: 120, 62: 45, 63: 200, 64: 100, 65: 50, 66: 180,
    67: 90, 68: 45, 69: 255, 70: 120, 71: 45, 72: 190, 73: 60, 74: 255,
    75: 120, 76: 45, 77: 190, 78: 60, 79: 190, 80: 75, 81: 190, 82: 60,
    83: 45, 84: 190, 85: 45, 86: 190, 87: 75, 88: 190, 89: 75, 90: 190,
    91: 60, 92: 190, 93: 90, 94: 45, 95: 45, 96: 190, 97: 75, 98: 225,
    99: 60, 100: 190, 101: 60, 102: 90, 103: 45, 104: 190, 105: 75, 106: 45,
    107: 45, 108: 45, 109: 190, 110: 60, 111: 120, 112: 60, 113: 30, 114: 45,
    115: 45, 116: 225, 117: 75, 118: 225, 119: 60, 120: 225, 121: 60, 122: 45,
    123: 45, 124: 45, 125: 45, 126: 45, 127: 45, 128: 45, 129: 255, 130: 45,
    131: 45, 132: 35, 133: 45, 134: 45, 135: 45, 136: 45, 137: 45, 138: 45,
    139: 45, 140: 45, 141: 45, 142: 45, 143: 25, 144: 3, 145: 3, 146: 3,
    147: 45, 148: 45, 149: 45, 150: 3, 151: 45,
}

STAT_KEYS = ["HP", "ATK", "DEF", "SPA", "SPD", "SPE"]

# Spelling variants used in the per-Pokemon learnsets vs. the move description
# file. Resolved to the canonical move name so every reference has full data.
MOVE_ALIASES = {
    "SolarBeam": "Solar Beam",
    "ThunderPunch": "Thunder Punch",
    "U-Turn": "U-turn",
}


def canon_move(name):
    return MOVE_ALIASES.get(name, name)


def load_json(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def main():
    encounters = load_json(os.path.join(SRC, "pokemonEncounters.json"))
    raw_moves = load_json(os.path.join(SRC, "moves_with_descriptions.json"))
    move_by_name = {m["Name"]: m for m in raw_moves}

    pokemon = []
    used_move_names = set()
    missing_encounters = []
    missing_de = []

    for num in GEN1_RANGE:
        recs = load_json(os.path.join(SRC, "pokemon", f"{num:03d}.json"))
        rec = recs[0]
        name_en = rec["Name"]

        stats = {k: rec["STATS"][k] for k in STAT_KEYS}
        vanilla = {k: rec["VANILLA STATS"][k] for k in STAT_KEYS}
        stat_changed = {k: stats[k] != vanilla[k] for k in STAT_KEYS}

        lvl_moves = [
            {"level": m["Level"], "move": canon_move(m["Move"])} for m in rec.get("Level Up Moves", [])
        ]
        tm_moves = [
            {"machine": m["Machine"], "move": canon_move(m["Name"])} for m in rec.get("TM Moves", [])
        ]
        tutor_moves = [canon_move(n) for n in rec.get("Tutor Moves", [])]

        for m in lvl_moves:
            used_move_names.add(m["move"])
        for m in tm_moves:
            used_move_names.add(m["move"])
        for m in tutor_moves:
            used_move_names.add(m)

        enc = encounters.get(name_en, {})
        if not enc:
            missing_encounters.append((num, name_en))

        name_de = DE_NAMES.get(num)
        if not name_de:
            missing_de.append(num)

        pokemon.append({
            "number": num,
            "nameEN": name_en,
            "nameDE": name_de,
            "types": rec.get("TYPE", []),
            "abilities": rec.get("Ability", []),
            "stats": stats,
            "vanillaStats": vanilla,
            "statChanged": stat_changed,
            "evolutions": rec.get("Evolutions", []),
            "items": rec.get("Items", {}),
            "defenses": rec.get("Defenses", {}),
            "levelUpMoves": lvl_moves,
            "tmMoves": tm_moves,
            "tutorMoves": tutor_moves,
            "catchRate": CATCH_RATES.get(num),
            "encounters": enc,
        })

    moves = {}
    missing_move_data = []
    for name in sorted(used_move_names):
        m = move_by_name.get(name)
        if not m:
            missing_move_data.append(name)
            continue
        moves[name] = {
            "power": m.get("Power"),
            "pp": m.get("PP"),
            "accuracy": m.get("Accuracy"),
            "type": m.get("Type"),
            "class": m.get("Damage Class"),
            "effect": m.get("Effect"),
            "priority": m.get("Priority"),
        }

    data = {
        "meta": {
            "generation": 1,
            "title": "Blaze Black 2 Redux – Gen 1",
            "source": "SmilingZero/BlazeBlack2ReduxWiki (scrapedJSON)",
            "count": len(pokemon),
        },
        "pokemon": pokemon,
        "moves": moves,
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write("// Auto-generated by scripts/build_dataset.py -- do not edit by hand.\n")
        fh.write("window.REDUX_DATA = ")
        fh.write(payload)
        fh.write(";\n")

    print(f"Wrote {OUT}")
    print(f"  pokemon: {len(pokemon)}")
    print(f"  moves:   {len(moves)}")
    if missing_de:
        print(f"  WARN missing DE names: {missing_de}")
    if missing_encounters:
        print(f"  note: {len(missing_encounters)} mons have no wild encounters "
              f"(legendaries/gift/trade/evo-only), e.g. {missing_encounters[:5]}")
    if missing_move_data:
        print(f"  WARN moves without description data: {missing_move_data}")


if __name__ == "__main__":
    main()
