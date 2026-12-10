'use strict';
// Etappe 2: Waldhütten, versteckte Bunker, geheime Labore mit Story
const WILD = {};
WILD.LORE = [
  ['Projekt LAZARUS', 'Kessler-Biochem, Werk Ratingen-West. Interne Notiz: „Die Bundeswehr finanziert unser Zellregenerations-Programm vollständig. Ziel: Soldaten, deren Wunden in Stunden heilen. Codename LAZARUS. Absolute Geheimhaltung.“'],
  ['Probandenbericht 14', '„Proband 14 heilt eine Schnittwunde in 40 Minuten. Nebenwirkungen: hohes Fieber, Lichtscheu, Gereiztheit. Er hat heute einen Pfleger gebissen. Wir erhöhen die Dosis trotzdem – der Auftraggeber drängt.“'],
  ['Zwischenfall Labor 2', '„Der Pfleger ist nach 9 Stunden gestorben – und wieder aufgestanden. Der Erreger wird über Bisse übertragen. Labor 2 ist abgeriegelt. Drei Kollegen sind noch drin. Wir hören sie an der Tür kratzen.“'],
  ['Befehl: Sperrzone', 'Fernschreiben Wehrbereichskommando: „Ratingen wird ab sofort Sperrgebiet. Alle Ausfallstraßen werden blockiert. Zivilisten bleiben in ihren Häusern. Die Öffentlichkeit erfährt von einem Chemieunfall.“'],
  ['Die gelbe Grenze', '„Die Armee hat entlang der Stadtgrenze Strahlenquellen vergraben – eine Barriere, die kein Infizierter überlebt. Wir haben gewarnt: Die Strahlung verändert den Erreger. Am Rand leuchten sie jetzt grün.“'],
  ['Serum K-7', '„Serum K-7 stoppt die Verwandlung bei frischen Bissen in 6 von 10 Fällen. Für die Massenproduktion fehlen Geräte und Zeit. Ich verstecke die Formel in den alten Bunkern im Wald. Irgendwer muss sie finden.“ – Dr. H. Wendt'],
  ['Tagebuch Dr. Wendt', '„Die Soldaten haben das Werk gestürmt und alles verbrannt, was nach LAZARUS aussah. Sie suchen mich. Ich gehe in den Wald, zu den Bunkern aus dem Kalten Krieg. Nachts höre ich die Horden ziehen – sie folgen dem Lärm der Stadt.“'],
  ['Patient Null', '„Proband 14 ist nicht gestorben. Er ist der Ursprung, und er ist noch da draußen. Solange er lebt, mutiert der Erreger weiter. Wer das liest: Bringt die Formel K-7 zu den Überlebenden. Das ist unsere einzige Chance.“ – letzte Seite'],
];
WILD.read = () => (G.lore = G.lore || []);
// Wird am Ende von genWorld aufgerufen (eigener Zufall: alte Welten bleiben gleich)
WILD.gen = (seed, setDoor, overlapsB) => {
  const rng = RNG(seed ^ 0x3c1d9); let bid = WORLD.buildings.reduce((m, b) => Math.max(m, b.id), 0) + 1;
  const free = (x, y, r) => inYellow(x, y) && !inWater(x, y) && !nearWater(x, y, 60) && polyEdgeDist(x, y, GEO.yellow) > 600 && !WORLD.plots.some(o => dist(x, y, o.x, o.y) < o.r + r + 150) && !WORLD.safes.some(o => dist(x, y, o.x, o.y) < o.r + r + 400)
    && !WORLD.ebunkers.some(o => dist(x, y, o.x, o.y) < o.r + r + 400) && !(WORLD.ebase && dist(x, y, WORLD.ebase.x, WORLD.ebase.y) < 1800) && roadDist(x, y, r + 40)[0] > r + 20;
  const add = (b) => { if (overlapsB(b, 40)) return false; b.id = bid++; setDoor(b, 1); WORLD.buildings.push(b); const r = Math.hypot(b.w, b.h) / 2; WORLD.bhash.insert(b, b.x - r, b.y - r, b.x + r, b.y + r);
    for (const t of WORLD.thash.query(b.x - r - 40, b.y - r - 40, b.x + r + 40, b.y + r + 40)) if (dist(t.x, t.y, b.x, b.y) < r + 40) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
    const dx = b.door.x + b.door.nx * 60, dy = b.door.y + b.door.ny * 60; for (const t of WORLD.thash.query(dx - 90, dy - 90, dx + 90, dy + 90)) if (dist(t.x, t.y, dx, dy) < 90) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
    return true; };
  const pick = (n, pred, r, make) => { const out = []; for (let i = 0; i < n * 400 && out.length < n; i++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (!pred(x, y) || !free(x, y, r)) continue; if (out.some(o => dist(o.x, o.y, x, y) < 2200)) continue; const b = make(x, y); if (add(b)) out.push(b); } return out; };
  const forestOrLand = (x, y) => inForest(x, y) || (!WORLD.bhash.query(x - 900, y - 900, x + 900, y + 900).length);
  WORLD.huts = pick(10, (x, y) => inForest(x, y), 60, (x, y) => ({ x, y, w: 78, h: 62, a: rng.range(0, TAU), kind: 'huette', roof: 'gable', seed: rng.int(1, 1e9), name: 'Waldhütte' }));
  WORLD.stashes = pick(5, forestOrLand, 40, (x, y) => ({ x, y, w: 54, h: 44, a: rng.range(0, TAU), kind: 'versteck', roof: 'bunker', seed: rng.int(1, 1e9), name: 'Alter Bunkereingang' }));
  const LN = ['Kessler-Biochem Werk West', 'Forschungslabor Hösel', 'Außenstelle Angertal'];
  WORLD.labs = pick(3, (x, y) => !inForest(x, y), 160, (x, y) => ({ x, y, w: 240, h: 170, a: rng.range(-0.5, 0.5), kind: 'labor', roof: 'flat', poi: true, color: '#1b5e20', brand: '#ffffff', seed: rng.int(1, 1e9) }));
  WORLD.labs.forEach((b, i) => { b.name = LN[i] || 'Labor'; b.lore = [i * 2, i * 2 + 1]; });
  WORLD.stashes.forEach((b, i) => { b.lore = i < 2 ? [6 + i] : []; });
};
// Innenräume der neuen Gebäude
WILD.interior = (I, kind, rng, place, along, wallV) => {
  const { W, H } = I; const zomb = (n, types) => { for (let i = 0; i < n; i++) for (let k = 0; k < 20; k++) { const x = rng.int(1, W - 2), y = rng.int(1, H - 5); if (I.grid[y][x] === 0 && !I.furn.some(f => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h)) { I.zombies.push(mkZombie(x * T + T / 2, y * T + T / 2, rng.pick(types), rng)); break; } } };
  const dossiers = () => (I.b.lore || []).forEach((ch, j) => { const o = place('dossier', j ? W - 3 : 2, 1) || place('dossier', rng.int(2, W - 3), rng.int(1, 3)); if (o) o.ch = ch; });
  if (kind === 'huette') {
    I.floor = 'wood'; place('bed', 1, 1); place('fridge', W - 2, 1, 0, 'farm'); place('kitchen', W - 3, 1, 0, 'farm'); place('crate', 1, H - 3, 0, 'hunt'); place('gunsafe', W - 2, H - 3, 0, 'hunt'); place('table', 5, 4);
    zomb(rng.int(0, 1), ['walker', 'crawler']);
  } else if (kind === 'versteck') {
    I.floor = 'concrete'; place('armory', 1, 1, 0, 'stash'); place('gunsafe', W - 2, 1, 0, 'stash'); place('cot', 1, 4); place('crate', W - 2, 4, 0, 'stash'); place('crate', W - 3, 4, 0, 'tools');
    I.items.push({ x: (W / 2) * T, y: 3 * T, a: 0, item: mkItem('keycard') }); dossiers(); zomb(rng.int(0, 2), ['soldier', 'crawler']);
  } else if (kind === 'labor') {
    I.floor = 'tile'; I.light = 0.35; wallV(W / 2 | 0, 1, H - 2, rng.int(3, H - 5));
    for (let y = 4; y < H - 3; y += 3) { place('hbed', 2, y, 0, 'lab'); place('medcab', 1, y, 0, 'lab'); }
    for (let x = (W / 2 | 0) + 2; x < W - 2; x += 3) place('desk', x, 4, 0, 'lab'); place('medcab', W - 2, H - 4, 0, 'lab'); dossiers();
    zomb(rng.int(4, 6), ['glow', 'glow', 'runner', 'brute', 'walker']);
  }
};
WILD.readLore = (f) => {
  const L = WILD.read(); const ch = f.ch; const [t, txt] = WILD.LORE[ch]; const isNew = !L.includes(ch);
  if (isNew) { L.push(ch); P.caps += 60; G.stats.lore = L.length; }
  UI.info(`Geheimakte ${ch + 1}/8 · ${t}`, `<p class="lore">${txt}</p><p class="muted">${isNew ? '+60 D-Mark für den Fund. ' : ''}Gefunden: ${L.length}/8 Akten. ${L.length < 8 ? 'Weitere Akten liegen in den Laboren (Schlüsselkarte nötig) und in versteckten Bunkern im Wald.' : ''}</p>`);
  if (isNew && L.length === 8) { P.caps += 1500; G.stats.loreDone = 1; msg('★ Alle Geheimakten gefunden! Du kennst den Ursprung der Apokalypse. +1500 D-Mark', 'good'); }
  else if (isNew) msg(`Geheimakte gefunden (${L.length}/8) – im Menü unter „Akten“ nachlesbar.`, 'good');
};
WILD.loreHTML = () => { const L = WILD.read(); return WILD.LORE.map(([t, txt], i) => L.includes(i) ? `<div class="talkh">${i + 1}. ${t}</div><p class="lore">${txt}</p>` : `<div class="talkh muted">${i + 1}. ???</div>`).join('') + `<p class="muted">${L.length}/8 gefunden.</p>`; };
WILD.reset = () => { G.lore = []; G.labsOpen = []; };
WILD.save = () => ({ lore: G.lore || [], labs: G.labsOpen || [] });
WILD.load = (d) => { WILD.reset(); if (!d) return; G.lore = (d.lore || []).filter(n => n >= 0 && n < 8); G.labsOpen = d.labs || []; };
