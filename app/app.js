/* Blaze Black 2 Redux – Gen 1 Dashboard
 * Data comes from window.REDUX_DATA (see app/data/gen1.js), generated from the
 * SmilingZero/BlazeBlack2ReduxWiki scrapedJSON by scripts/build_dataset.py.
 */
(function () {
  "use strict";

  const DATA = window.REDUX_DATA;
  if (!DATA) {
    document.body.innerHTML = "<p style='padding:20px'>Daten konnten nicht geladen werden (gen1.js fehlt).</p>";
    return;
  }

  // --- lookup tables -------------------------------------------------------
  const TYPE_DE = {
    Normal: "Normal", Fighting: "Kampf", Flying: "Flug", Poison: "Gift",
    Ground: "Boden", Rock: "Gestein", Bug: "Käfer", Ghost: "Geist",
    Steel: "Stahl", Fire: "Feuer", Water: "Wasser", Grass: "Pflanze",
    Electric: "Elektro", Psychic: "Psycho", Ice: "Eis", Dragon: "Drache",
    Dark: "Unlicht", Fairy: "Fee",
  };
  const TYPE_COLOR = {
    Normal: "#9099a1", Fighting: "#ce4069", Flying: "#8fa8dd", Poison: "#ab6ac8",
    Ground: "#d97746", Rock: "#c7b78b", Bug: "#90c12c", Ghost: "#5269ac",
    Steel: "#5a8ea1", Fire: "#ff9d55", Water: "#4d90d5", Grass: "#63bb5b",
    Electric: "#f4d23c", Psychic: "#f97176", Ice: "#73cec0", Dragon: "#0b6dc3",
    Dark: "#5a5366", Fairy: "#ec8fe6",
  };
  function typeColor(t) { return TYPE_COLOR[t] || "#777"; }
  function typeDE(t) { return TYPE_DE[t] || t; }

  const STAT_DEFS = [
    ["HP", "KP"], ["ATK", "ANG"], ["DEF", "VER"],
    ["SPA", "SP-ANG"], ["SPD", "SP-VER"], ["SPE", "INIT"],
  ];
  const CLASS_DE = { physical: ["Physisch", "phys"], special: ["Speziell", "spec"], status: ["Status", "stat"] };

  // Gen-5 capture mechanics
  const BALLS = [
    { name: "Pokéball (1×)", mult: 1 },
    { name: "Superball (1,5×)", mult: 1.5 },
    { name: "Hyperball (2×)", mult: 2 },
    { name: "Netzball (3× ggü. Wasser/Käfer)", mult: 1, conditional: "net" },
    { name: "Tauchball (3,5× im Wasser)", mult: 3.5 },
    { name: "Flottball (5× in 1. Runde)", mult: 5 },
    { name: "Finsterball (3,5× nachts/Höhle)", mult: 3.5 },
    { name: "Wiederball (3× wenn schon gefangen)", mult: 3 },
    { name: "Timerball (max. 4× nach Runden)", mult: 4 },
    { name: "Meisterball (garantiert)", mult: 255 },
  ];
  const STATUS = [
    { name: "Kein Status (1×)", mult: 1 },
    { name: "Vergiftet / Paralyse / Verbrennung (1,5×)", mult: 1.5 },
    { name: "Schlaf / Eingefroren (2,5×)", mult: 2.5 },
  ];

  // --- state ---------------------------------------------------------------
  const mons = DATA.pokemon;
  const moves = DATA.moves;
  let activeNum = null;

  const $list = document.getElementById("list");
  const $detail = document.getElementById("detail");
  const $search = document.getElementById("search");
  const $tip = document.getElementById("tip");

  // --- helpers -------------------------------------------------------------
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function badge(type) {
    const b = el("span", "badge", typeDE(type));
    b.style.background = typeColor(type);
    return b;
  }
  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }

  // --- list rendering ------------------------------------------------------
  function renderList(filter) {
    $list.innerHTML = "";
    const q = (filter || "").trim().toLowerCase();
    let shown = 0;
    mons.forEach(m => {
      if (q) {
        const hay = (m.nameDE + " " + m.nameEN + " " + m.number + " #" + m.number).toLowerCase();
        if (!hay.includes(q)) return;
      }
      shown++;
      const row = el("div", "row" + (m.number === activeNum ? " active" : ""));
      row.dataset.num = m.number;
      row.appendChild(el("span", "num", "#" + String(m.number).padStart(3, "0")));
      const names = el("div", "names");
      names.appendChild(el("div", "de", esc(m.nameDE)));
      names.appendChild(el("div", "en", esc(m.nameEN)));
      row.appendChild(names);
      const mt = el("div", "mini-types");
      m.types.forEach(t => {
        const dot = el("span");
        dot.style.cssText = "width:12px;height:12px;border-radius:50%;display:inline-block;background:" + typeColor(t);
        dot.title = typeDE(t);
        mt.appendChild(dot);
      });
      row.appendChild(mt);
      row.addEventListener("click", () => selectMon(m.number));
      $list.appendChild(row);
    });
    if (!shown) $list.appendChild(el("div", "row muted", "Keine Treffer"));
  }

  // --- detail rendering ----------------------------------------------------
  function statBar(key, label, m) {
    const v = m.stats[key], van = m.vanillaStats[key];
    const changed = m.statChanged[key];
    const row = el("div", "stat");
    row.appendChild(el("div", "label", label));
    row.appendChild(el("div", "val", v));
    const track = el("div", "track");
    const bar = el("div", "bar");
    const fill = el("div");
    const pct = Math.min(100, (v / 200) * 100);
    fill.style.width = pct + "%";
    fill.style.background = v >= 120 ? "#57c97a" : v >= 80 ? "#a8c93b" : v >= 50 ? "#e0a93b" : "#e5605f";
    bar.appendChild(fill);
    track.appendChild(bar);
    if (changed) {
      const d = v - van;
      track.appendChild(el("span", "delta " + (d > 0 ? "up" : "down"),
        (d > 0 ? "▲" : "▼") + " " + van));
    }
    row.appendChild(track);
    return row;
  }

  function statsCard(m) {
    const c = el("div", "card");
    c.appendChild(el("h3", null, "Statuswerte"));
    let bst = 0, vbst = 0;
    STAT_DEFS.forEach(([k, lbl]) => { c.appendChild(statBar(k, lbl, m)); bst += m.stats[k]; vbst += m.vanillaStats[k]; });
    const bstLine = el("div", "bst", "BST: <b>" + bst + "</b>" + (bst !== vbst ? " <span class='delta " + (bst > vbst ? "up" : "down") + "'>(" + (bst > vbst ? "+" : "") + (bst - vbst) + " ggü. Original " + vbst + ")</span>" : ""));
    c.appendChild(bstLine);
    if (Object.values(m.statChanged).some(Boolean))
      c.appendChild(el("div", "muted", "<span class='tag-changed'>▲▼ = von Redux geändert (Originalwert daneben)</span>"));
    return c;
  }

  function infoCard(m) {
    const c = el("div", "card");
    c.appendChild(el("h3", null, "Profil"));
    const ab = el("div");
    ab.innerHTML = "<b>Fähigkeiten:</b> " + m.abilities.map(esc).join(", ");
    c.appendChild(ab);
    const ev = el("div"); ev.style.marginTop = "8px";
    if (m.evolutions && m.evolutions.length) {
      ev.innerHTML = "<b>Entwicklung:</b><br>" + m.evolutions.map(e =>
        "→ " + esc(e.To) + " <span class='muted'>(" + esc(e.Method) + ")</span>").join("<br>");
    } else {
      ev.innerHTML = "<b>Entwicklung:</b> <span class='muted'>keine</span>";
    }
    c.appendChild(ev);
    if (m.items && Object.keys(m.items).length) {
      const it = el("div"); it.style.marginTop = "8px";
      it.innerHTML = "<b>Wildes Item:</b> " + Object.entries(m.items)
        .map(([k, v]) => esc(k) + " <span class='muted'>(" + esc(v) + ")</span>").join(", ");
      c.appendChild(it);
    }
    const cr = el("div"); cr.style.marginTop = "8px";
    cr.innerHTML = "<b>Fangrate:</b> " + m.catchRate;
    c.appendChild(cr);
    return c;
  }

  function defenseCard(m) {
    const d = m.defenses || {};
    const groups = [
      ["Immun", d["Immune"]], ["4× schwach", d["4x Weak"]], ["2× schwach", d["2x Weak "] || d["2x Weak"]],
      ["½ resistent", d["0.5x Resist"]], ["¼ resistent", d["0.25x Resist"]],
    ];
    const c = el("div", "card");
    c.appendChild(el("h3", null, "Typ-Verteidigung"));
    let any = false;
    groups.forEach(([lbl, arr]) => {
      if (!arr || !arr.length) return;
      any = true;
      const g = el("div", "def-group");
      g.appendChild(el("div", "lbl", lbl));
      const r = el("div", "def-row");
      arr.forEach(t => r.appendChild(badge(t)));
      g.appendChild(r);
      c.appendChild(g);
    });
    if (!any) c.appendChild(el("div", "muted", "Keine Besonderheiten."));
    return c;
  }

  function moveCell(name) {
    const span = el("span", "move-name", esc(name));
    const data = moves[name];
    if (data) {
      span.addEventListener("mouseenter", e => showTip(e, name, data));
      span.addEventListener("mousemove", moveTip);
      span.addEventListener("mouseleave", hideTip);
    }
    return span;
  }

  function moveMeta(name) {
    const d = moves[name];
    const td = [];
    if (!d) return ["–", "–", "–", "–"];
    const cls = CLASS_DE[d.class] || [d.class, "stat"];
    return [
      "<span style='color:" + typeColor(cap(d.type)) + "'>" + typeDE(cap(d.type)) + "</span>",
      "<span class='pill " + cls[1] + "'>" + cls[0] + "</span>",
      d.power == null ? "–" : d.power,
      d.accuracy == null ? "–" : d.accuracy,
    ];
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  function levelMovesCard(m) {
    const c = el("div", "card wide");
    c.appendChild(el("h3", null, "Lvl-Up-Attacken (" + m.levelUpMoves.length + ")"));
    const t = el("table");
    t.innerHTML = "<thead><tr><th class='num'>Lvl</th><th>Attacke</th><th>Typ</th><th>Kat.</th><th class='num'>Stärke</th><th class='num'>Gen.</th></tr></thead>";
    const tb = el("tbody");
    m.levelUpMoves.forEach(lm => {
      const meta = moveMeta(lm.move);
      const tr = el("tr");
      tr.appendChild(td("num", String(lm.level)));
      const nameTd = el("td");
      nameTd.appendChild(moveCell(lm.move));
      tr.appendChild(nameTd);
      tr.appendChild(el("td", null, meta[0]));
      tr.appendChild(el("td", null, meta[1]));
      tr.appendChild(td("num", String(meta[2])));
      tr.appendChild(td("num", String(meta[3])));
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    c.appendChild(t);
    return c;
  }
  function td(cls, html) { return el("td", cls, html); }

  function tmCard(m) {
    const c = el("div", "card");
    c.appendChild(el("h3", null, "TM / VM (" + m.tmMoves.length + ")"));
    if (!m.tmMoves.length) { c.appendChild(el("div", "muted", "Keine.")); return c; }
    const t = el("table");
    t.innerHTML = "<thead><tr><th>TM</th><th>Attacke</th><th>Typ</th></tr></thead>";
    const tb = el("tbody");
    m.tmMoves.forEach(tm => {
      const meta = moveMeta(tm.move);
      const tr = el("tr");
      tr.appendChild(el("td", "muted", esc(tm.machine)));
      const nt = el("td"); nt.appendChild(moveCell(tm.move)); tr.appendChild(nt);
      tr.appendChild(el("td", null, meta[0]));
      tb.appendChild(tr);
    });
    t.appendChild(tb); c.appendChild(t);
    return c;
  }

  function tutorCard(m) {
    if (!m.tutorMoves.length) return null;
    const c = el("div", "card");
    c.appendChild(el("h3", null, "Lehrer-Attacken (" + m.tutorMoves.length + ")"));
    const wrap = el("div", "def-row");
    m.tutorMoves.forEach(name => {
      const p = el("span", "pill stat");
      p.appendChild(moveCell(name));
      wrap.appendChild(p);
    });
    c.appendChild(wrap);
    return c;
  }

  function encounterCard(m) {
    const c = el("div", "card wide");
    const enc = m.encounters || {};
    const locs = Object.keys(enc);
    c.appendChild(el("h3", null, "Fundorte" + (locs.length ? " (" + locs.length + ")" : "")));
    if (!locs.length) {
      c.appendChild(el("div", "muted", "Nicht in der Wildnis fangbar (z.B. Starter, Geschenk, Tausch, Entwicklung oder Legendär)."));
      return c;
    }
    const t = el("table");
    t.innerHTML = "<thead><tr><th>Ort</th><th>Methode</th><th>Level</th><th class='num'>%</th></tr></thead>";
    const tb = el("tbody");
    locs.forEach(loc => {
      flattenEncounters(enc[loc]).forEach((row, i) => {
        const tr = el("tr");
        tr.appendChild(el("td", null, i === 0 ? esc(loc) : ""));
        tr.appendChild(el("td", null, esc(row.method)));
        tr.appendChild(el("td", null, esc(row.level)));
        tr.appendChild(td("num", row.pct != null ? row.pct + "%" : "–"));
        tb.appendChild(tr);
      });
    });
    t.appendChild(tb); c.appendChild(t);
    return c;
  }

  // encounter value is either { method: [ {Level,Spawn Percent} ] } or nested
  // one level deeper ({ "1F": { "Cave": [...] } }). Flatten both shapes.
  function flattenEncounters(obj, prefix) {
    const out = [];
    Object.entries(obj).forEach(([key, val]) => {
      if (Array.isArray(val)) {
        val.forEach(e => out.push({
          method: (prefix ? prefix + " · " : "") + key,
          level: e.Level, pct: e["Spawn Percent"],
        }));
      } else if (val && typeof val === "object") {
        out.push(...flattenEncounters(val, (prefix ? prefix + " · " : "") + key));
      }
    });
    return out;
  }

  // --- catch calculator ----------------------------------------------------
  function catchCard(m) {
    const c = el("div", "card wide");
    c.appendChild(el("h3", null, "Fangrechner (Gen-5-Formel)"));
    const g = el("div", "calc-grid");
    g.innerHTML =
      "<div><label>Fangrate</label><input id='c-rate' type='number' min='0' value='" + m.catchRate + "'></div>" +
      "<div><label>Ziel-KP (%)</label><input id='c-hp' type='number' min='1' max='100' value='100'></div>" +
      "<div><label>Ball</label><select id='c-ball'>" + BALLS.map((b, i) => "<option value='" + i + "'>" + b.name + "</option>").join("") + "</select></div>" +
      "<div><label>Statuszustand</label><select id='c-status'>" + STATUS.map((s, i) => "<option value='" + i + "'>" + s.name + "</option>").join("") + "</select></div>" +
      "<div class='calc-result' id='c-out'></div>";
    c.appendChild(g);

    function recompute() {
      const rate = parseFloat(g.querySelector("#c-rate").value) || 0;
      let hp = parseFloat(g.querySelector("#c-hp").value);
      if (isNaN(hp)) hp = 100;
      hp = Math.max(1, Math.min(100, hp)) / 100;
      const ball = BALLS[+g.querySelector("#c-ball").value];
      const status = STATUS[+g.querySelector("#c-status").value];
      let ballMult = ball.mult;
      if (ball.conditional === "net") ballMult = (m.types.includes("Water") || m.types.includes("Bug")) ? 3 : 1;

      const res = captureChance(rate, hp, ballMult, status.mult);
      const out = g.querySelector("#c-out");
      const cls = res.perThrow >= 0.8 ? "high" : res.perThrow >= 0.35 ? "mid" : "low";
      out.innerHTML =
        "<div class='pct " + cls + "'>" + (res.perThrow * 100).toFixed(1) + "%</div>" +
        "<div class='detail'>Fangchance pro Wurf" +
        (res.guaranteed ? " — <b>garantierter Fang</b>" : "") +
        "<br>a-Wert: " + res.a.toFixed(1) + " · Wackel-Chance je Ruck: " + (res.shake * 100).toFixed(1) + "%</div>";
    }
    g.addEventListener("input", recompute);
    g.addEventListener("change", recompute);
    recompute();
    return c;
  }

  // Gen-5 capture math. hpFrac is the target's remaining HP fraction (0-1).
  function captureChance(rate, hpFrac, ballMult, statusMult) {
    const a = (1 - (2 / 3) * hpFrac) * rate * ballMult * statusMult;
    if (a >= 255) return { a, shake: 1, perThrow: 1, guaranteed: true };
    if (a <= 0) return { a: 0, shake: 0, perThrow: 0, guaranteed: false };
    const b = 65536 / Math.pow(255 / a, 3 / 16);
    const shake = Math.min(1, b / 65536);
    return { a, shake, perThrow: Math.pow(shake, 4), guaranteed: false };
  }

  // --- tooltip -------------------------------------------------------------
  function showTip(e, name, d) {
    const cls = CLASS_DE[d.class] || [d.class, ""];
    $tip.innerHTML = "<b>" + esc(name) + "</b> · <span style='color:" + typeColor(cap(d.type)) + "'>" + typeDE(cap(d.type)) + "</span> · " + cls[0] +
      "<br>Stärke " + (d.power == null ? "–" : d.power) + " · Gen. " + (d.accuracy == null ? "–" : d.accuracy) + " · AP " + (d.pp == null ? "–" : d.pp) +
      (d.priority ? " · Prio " + d.priority : "") +
      "<br><span class='muted'>" + esc(d.effect || "") + "</span>";
    $tip.style.display = "block";
    moveTip(e);
  }
  function moveTip(e) {
    const pad = 14;
    let x = e.clientX + pad, y = e.clientY + pad;
    const r = $tip.getBoundingClientRect();
    if (x + r.width > window.innerWidth) x = e.clientX - r.width - pad;
    if (y + r.height > window.innerHeight) y = e.clientY - r.height - pad;
    $tip.style.left = x + "px";
    $tip.style.top = y + "px";
  }
  function hideTip() { $tip.style.display = "none"; }

  // --- selection -----------------------------------------------------------
  function selectMon(num) {
    activeNum = num;
    const m = mons.find(x => x.number === num);
    [...$list.querySelectorAll(".row")].forEach(r => r.classList.toggle("active", +r.dataset.num === num));
    const r = $list.querySelector(".row.active");
    if (r && r.scrollIntoView) r.scrollIntoView({ block: "nearest" });

    $detail.innerHTML = "";
    const head = el("div", "detail-head");
    head.appendChild(el("span", "num", "#" + String(m.number).padStart(3, "0")));
    head.appendChild(el("h2", null, esc(m.nameDE)));
    head.appendChild(el("span", "en", esc(m.nameEN)));
    const tb = el("div", "type-badges");
    m.types.forEach(t => tb.appendChild(badge(t)));
    head.appendChild(tb);
    $detail.appendChild(head);

    const cards = el("div", "cards");
    cards.appendChild(statsCard(m));
    cards.appendChild(infoCard(m));
    cards.appendChild(defenseCard(m));
    cards.appendChild(catchCard(m));
    cards.appendChild(levelMovesCard(m));
    cards.appendChild(tmCard(m));
    const tut = tutorCard(m);
    if (tut) cards.appendChild(tut);
    cards.appendChild(encounterCard(m));
    $detail.appendChild(cards);
    location.hash = num;
  }

  // --- init ----------------------------------------------------------------
  $search.addEventListener("input", () => renderList($search.value));
  renderList("");
  const fromHash = parseInt(location.hash.replace("#", ""), 10);
  selectMon(fromHash >= 1 && fromHash <= mons.length ? fromHash : mons[0].number);
})();
