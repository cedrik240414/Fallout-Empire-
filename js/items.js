// ===== Gegenstände, Waffen, Beutetabellen und realistische Icons =====
'use strict';
const ITEMS = {
  // Nahkampf
  messer: { n: 'Küchenmesser', cat: 'weapon', stack: 1, v: 6, w: { type: 'melee', dmg: 18, rate: 2.6, range: 30, arc: 0.9, noise: 40, knock: 40 } },
  baseball: { n: 'Baseballschläger', cat: 'weapon', stack: 1, v: 12, w: { type: 'melee', dmg: 30, rate: 1.35, range: 42, arc: 1.3, noise: 60, knock: 110 } },
  brechstange: { n: 'Brechstange', cat: 'weapon', stack: 1, v: 14, w: { type: 'melee', dmg: 34, rate: 1.15, range: 40, arc: 1.1, noise: 70, knock: 90 } },
  machete: { n: 'Machete', cat: 'weapon', stack: 1, v: 22, w: { type: 'melee', dmg: 44, rate: 1.5, range: 40, arc: 1.2, noise: 40, knock: 60 } },
  axt: { n: 'Feuerwehraxt', cat: 'weapon', stack: 1, v: 30, w: { type: 'melee', dmg: 64, rate: 0.85, range: 44, arc: 1.2, noise: 70, knock: 140 } },
  // Schusswaffen
  glock: { n: 'Glock 17', cat: 'weapon', stack: 1, v: 60, w: { type: 'gun', ammo: '9mm', mag: 17, dmg: 28, rate: 5, spread: 0.05, noise: 750, reload: 1.4, speed: 1400, range: 650, recoil: 0.04 } },
  p99: { n: 'Walther P99', cat: 'weapon', stack: 1, v: 65, w: { type: 'gun', ammo: '9mm', mag: 15, dmg: 30, rate: 5, spread: 0.045, noise: 750, reload: 1.4, speed: 1400, range: 650, recoil: 0.04 } },
  revolver: { n: 'S&W .357 Revolver', cat: 'weapon', stack: 1, v: 80, w: { type: 'gun', ammo: '357', mag: 6, dmg: 62, rate: 2.2, spread: 0.035, noise: 950, reload: 2.4, speed: 1600, range: 750, recoil: 0.12 } },
  mp5: { n: 'H&K MP5', cat: 'weapon', stack: 1, v: 160, w: { type: 'gun', ammo: '9mm', mag: 30, dmg: 24, rate: 12, auto: true, spread: 0.08, noise: 850, reload: 2.0, speed: 1400, range: 650, recoil: 0.03 } },
  shotgun: { n: 'Remington 870', cat: 'weapon', stack: 1, v: 140, w: { type: 'gun', ammo: '12g', mag: 6, dmg: 15, pellets: 9, rate: 1.25, spread: 0.2, noise: 1200, reload: 3.2, speed: 1100, range: 380, recoil: 0.18 } },
  g36: { n: 'H&K G36', cat: 'weapon', stack: 1, v: 260, w: { type: 'gun', ammo: '556', mag: 30, dmg: 38, rate: 10, auto: true, spread: 0.035, noise: 1300, reload: 2.4, speed: 2000, range: 1000, recoil: 0.04 } },
  ak: { n: 'AK-47', cat: 'weapon', stack: 1, v: 240, w: { type: 'gun', ammo: '762', mag: 30, dmg: 42, rate: 9.5, auto: true, spread: 0.06, noise: 1350, reload: 2.6, speed: 1900, range: 950, recoil: 0.06 } },
  k98: { n: 'Mauser K98k', cat: 'weapon', stack: 1, v: 180, w: { type: 'gun', ammo: '8mm', mag: 5, dmg: 120, rate: 0.85, spread: 0.01, noise: 1400, reload: 3.5, speed: 2400, range: 1300, recoil: 0.2, pierce: 2 } },
  // Munition
  '9mm': { n: '9mm Munition', cat: 'ammo', stack: 90, v: 0.6 },
  '357': { n: '.357 Magnum', cat: 'ammo', stack: 48, v: 1.2 },
  '12g': { n: 'Schrotpatronen 12/70', cat: 'ammo', stack: 40, v: 1.4 },
  '556': { n: '5,56×45 Munition', cat: 'ammo', stack: 90, v: 1.5 },
  '762': { n: '7,62×39 Munition', cat: 'ammo', stack: 90, v: 1.5 },
  '8mm': { n: '8×57 IS Patronen', cat: 'ammo', stack: 40, v: 2.2 },
  // Essen
  suppe: { n: 'Dosensuppe', cat: 'food', stack: 4, v: 6, food: 30, water: 8 },
  ravioli: { n: 'Ravioli (Dose)', cat: 'food', stack: 4, v: 7, food: 38 },
  eintopf: { n: 'Erbseneintopf', cat: 'food', stack: 4, v: 8, food: 45, water: 4 },
  thunfisch: { n: 'Thunfisch (Dose)', cat: 'food', stack: 5, v: 5, food: 24 },
  chips: { n: 'Paprika-Chips', cat: 'food', stack: 5, v: 3, food: 15, water: -6 },
  schoko: { n: 'Schokoriegel', cat: 'food', stack: 8, v: 3, food: 12, stam: 20 },
  knaecke: { n: 'Knäckebrot', cat: 'food', stack: 5, v: 3, food: 20, water: -5 },
  apfel: { n: 'Apfel', cat: 'food', stack: 6, v: 2, food: 10, water: 6 },
  brot: { n: 'Altes Brot', cat: 'food', stack: 3, v: 2, food: 18, water: -4 },
  hundefutter: { n: 'Hundefutter', cat: 'food', stack: 4, v: 2, food: 22, rad: 3 },
  // Trinken
  wasser: { n: 'Wasserflasche', cat: 'drink', stack: 4, v: 5, water: 42 },
  cola: { n: 'Cola', cat: 'drink', stack: 6, v: 4, water: 25, food: 5 },
  energy: { n: 'Energy Drink', cat: 'drink', stack: 6, v: 5, water: 20, stam: 60 },
  bier: { n: 'Altbier', cat: 'drink', stack: 6, v: 4, water: 15 },
  saft: { n: 'Apfelsaft', cat: 'drink', stack: 4, v: 4, water: 32, food: 5 },
  dreckwasser: { n: 'Schmutziges Wasser', cat: 'drink', stack: 4, v: 1, water: 30, rad: 10 },
  // Medizin
  verband: { n: 'Verband', cat: 'med', stack: 6, v: 6, hp: 20, bleed: true },
  medkit: { n: 'Erste-Hilfe-Kasten', cat: 'med', stack: 3, v: 25, hp: 65, bleed: true, allw: true },
  schiene: { n: 'Schiene', cat: 'med', stack: 3, v: 14, splint: true },
  antibio: { n: 'Antibiotika', cat: 'med', stack: 4, v: 22, cure: true },
  schmerz: { n: 'Schmerztabletten', cat: 'med', stack: 8, v: 5, hp: 12 },
  jod: { n: 'Jodtabletten', cat: 'med', stack: 8, v: 10, rad: -30 },
  radaway: { n: 'Entstrahlungs-Infusion', cat: 'med', stack: 3, v: 30, rad: -75 },
  // Sonstiges / Handelswaren
  kanister: { n: 'Benzinkanister (10 L)', cat: 'fuel', stack: 1, v: 18, fuel: 10 },
  leerkanister: { n: 'Leerer Kanister', cat: 'misc', stack: 1, v: 3 },
  zigaretten: { n: 'Zigaretten', cat: 'misc', stack: 10, v: 4 },
  uhr: { n: 'Armbanduhr', cat: 'misc', stack: 3, v: 15 },
  schmuck: { n: 'Goldkette', cat: 'misc', stack: 3, v: 30 },
  handy: { n: 'Altes Handy', cat: 'misc', stack: 3, v: 10 },
  werkzeug: { n: 'Werkzeugkasten', cat: 'misc', stack: 1, v: 16, repair: 40 },
  klebeband: { n: 'Panzertape', cat: 'misc', stack: 5, v: 4, repair: 10 },
  batterie: { n: 'Batterien', cat: 'misc', stack: 10, v: 2, battery: 35 },
  boeller: { n: 'Böller-Köder (lockt Zombies weg)', cat: 'misc', stack: 5, v: 12, lure: true },
  fleisch: { n: 'Wildfleisch (gebraten)', cat: 'food', stack: 5, v: 8, food: 38 },
  fell: { n: 'Tierfell', cat: 'misc', stack: 5, v: 14 },
  saat_kartoffel: { n: 'Saatkartoffeln', cat: 'misc', stack: 10, v: 4 }, saat_karotte: { n: 'Karottensamen', cat: 'misc', stack: 10, v: 3 }, saat_kohl: { n: 'Kohlsamen', cat: 'misc', stack: 10, v: 4 }, saat_tomate: { n: 'Tomatensamen', cat: 'misc', stack: 10, v: 3 },
  kartoffel: { n: 'Kartoffel', cat: 'food', stack: 10, v: 3, food: 14 }, karotte: { n: 'Karotte', cat: 'food', stack: 10, v: 2, food: 10, water: 3 }, kohl: { n: 'Kohlkopf', cat: 'food', stack: 5, v: 4, food: 20 }, tomate: { n: 'Tomate', cat: 'food', stack: 10, v: 2, food: 8, water: 8 },
  ei: { n: 'Ei', cat: 'food', stack: 12, v: 2, food: 12 }, verdorben: { n: 'Verdorbenes Essen', cat: 'misc', stack: 10, v: 0 },
  akte: { n: 'Geheimakte', cat: 'misc', stack: 1, v: 40, lore: true },
  keycard: { n: 'Labor-Schlüsselkarte', cat: 'misc', stack: 1, v: 60 },
  bretter: { n: 'Bretter', cat: 'misc', stack: 8, v: 3 },
  reifen: { n: 'Ersatzreifen', cat: 'misc', stack: 2, v: 25 },
  motoroel: { n: 'Motoröl', cat: 'misc', stack: 4, v: 12 },
  bp_solar: { n: 'Bauplan: Solarpanel', cat: 'misc', stack: 1, v: 120, bp: 'solar' },
  bp_turret: { n: 'Bauplan: Selbstschussanlage', cat: 'misc', stack: 1, v: 200, bp: 'turret' },
  bp_efence: { n: 'Bauplan: Elektrozaun', cat: 'misc', stack: 1, v: 150, bp: 'efence' },
  goldplatte: { n: 'Goldene Schallplatte', cat: 'misc', stack: 1, v: 2000 },
  rohfleisch: { n: 'Rohes Wildfleisch', cat: 'food', stack: 5, v: 4, food: 9, raw: 1 }, bratkartoffel: { n: 'Bratkartoffeln', cat: 'food', stack: 6, v: 6, food: 32 },
  kofferradio: { n: 'Kofferradio', cat: 'misc', stack: 1, v: 25, radio: 1 }, putzzeug: { n: 'Waffen-Reinigungsset', cat: 'misc', stack: 4, v: 12, clean: 1 },
  medkoffer: { n: 'Quarantäne-Medizinkoffer', cat: 'misc', stack: 1, v: 0 },
  // Ausrüstung
  turnbeutel: { n: 'Turnbeutel', cat: 'backpack', stack: 1, v: 12, slots: 4 },
  schulrucksack: { n: 'Schulrucksack', cat: 'backpack', stack: 1, v: 35, slots: 8 },
  wanderrucksack: { n: 'Wanderrucksack', cat: 'backpack', stack: 1, v: 80, slots: 14 },
  // Etappe 5: Kleidungsschichten (Oberteil, Jacke, Hose, Schuhe, Handschuhe)
  tshirt: { n: 'T-Shirt', cat: 'cloth', slot: 'shirt', stack: 1, v: 4, col: '#8a8a7a' }, bandshirt: { n: 'Bandshirt „Toxic Ratingen“', cat: 'cloth', slot: 'shirt', stack: 1, v: 9, col: '#1e1e1e' }, karohemd: { n: 'Karohemd', cat: 'cloth', slot: 'shirt', stack: 1, v: 7, col: '#8a2a2a', warm: 0.1 }, pullover: { n: 'Wollpullover', cat: 'cloth', slot: 'shirt', stack: 1, v: 12, col: '#4a5a6a', warm: 0.35 },
  regenjacke: { n: 'Regenjacke', cat: 'cloth', slot: 'jacket', stack: 1, v: 18, col: '#d8b020', dry: 0.3 }, winterjacke: { n: 'Winterjacke', cat: 'cloth', slot: 'jacket', stack: 1, v: 30, col: '#2a3a5a', warm: 0.9, dry: 0.7, spd: -0.03 }, jeansjacke: { n: 'Jeansjacke', cat: 'cloth', slot: 'jacket', stack: 1, v: 12, col: '#3a5a8a', warm: 0.25 },
  jeans: { n: 'Jeans', cat: 'cloth', slot: 'pants', stack: 1, v: 6, col: '#2a3a5a' }, cargohose: { n: 'Cargohose', cat: 'cloth', slot: 'pants', stack: 1, v: 20, col: '#5a5a3a', slots: 2 }, jogginghose: { n: 'Jogginghose', cat: 'cloth', slot: 'pants', stack: 1, v: 6, col: '#5a5a5a', spd: 0.03 }, thermohose: { n: 'Thermohose', cat: 'cloth', slot: 'pants', stack: 1, v: 18, col: '#2a2a2a', warm: 0.4 },
  turnschuhe: { n: 'Turnschuhe', cat: 'cloth', slot: 'shoes', stack: 1, v: 8, col: '#e0e0e0', spd: 0.04 }, wanderstiefel: { n: 'Wanderstiefel', cat: 'cloth', slot: 'shoes', stack: 1, v: 18, col: '#5a3a1a', warm: 0.1, quiet: 0.1 }, kampfstiefel: { n: 'Kampfstiefel', cat: 'cloth', slot: 'shoes', stack: 1, v: 26, col: '#151515', spd: 0.02, warm: 0.1 }, gummistiefel: { n: 'Gummistiefel', cat: 'cloth', slot: 'shoes', stack: 1, v: 8, col: '#2e5a2e', dry: 0.8, mud: 1, spd: -0.03 },
  arbeitshandschuhe: { n: 'Arbeitshandschuhe', cat: 'cloth', slot: 'gloves', stack: 1, v: 8, col: '#b08a40', melee: 0.12 }, winterhandschuhe: { n: 'Winterhandschuhe', cat: 'cloth', slot: 'gloves', stack: 1, v: 9, col: '#6a2a2a', warm: 0.2 }, taktikhandschuhe: { n: 'Taktische Handschuhe', cat: 'cloth', slot: 'gloves', stack: 1, v: 24, col: '#222222', reload: 0.15, melee: 0.05 },
  karte1: { n: 'Zugangskarte Stufe 1 (Grün)', cat: 'misc', stack: 1, v: 120, card: 1 }, karte2: { n: 'Zugangskarte Stufe 2 (Gelb)', cat: 'misc', stack: 1, v: 260, card: 2 }, karte3: { n: 'Zugangskarte Stufe 3 (Rot)', cat: 'misc', stack: 1, v: 480, card: 3 },
  bunkerplan: { n: 'Alter Bunkerplan', cat: 'misc', stack: 1, v: 90, plan: 1 }, nachtsicht: { n: 'Nachtsichtgerät', cat: 'misc', stack: 1, v: 700, nv: 1 }, flugschreiber: { n: 'Flugschreiber', cat: 'misc', stack: 1, v: 420 },
  spieluhr: { n: 'Alte Spieluhr', cat: 'misc', stack: 1, v: 60 }, kamera: { n: 'Sofortbildkamera', cat: 'misc', stack: 1, v: 70 }, leuchtstein: { n: 'Leuchtender Stein', cat: 'misc', stack: 1, v: 300 }, pinsel: { n: 'Farbverschmierter Pinsel', cat: 'misc', stack: 1, v: 40 }, rostschluessel: { n: 'Rostiger alter Schlüssel', cat: 'misc', stack: 1, v: 30 },
  briefe: { n: 'Unzustellbarer Brief', cat: 'misc', stack: 3, v: 1 }, symbol: { n: 'Gegenstand mit Symbol', cat: 'misc', stack: 5, v: 5 }, schachfigur: { n: 'Geschnitzte Schachfigur', cat: 'misc', stack: 1, v: 90 }, goldzwerg: { n: 'Goldener Gartenzwerg', cat: 'misc', stack: 1, v: 900 }, mondsamen: { n: 'Mondsamen', cat: 'misc', stack: 1, v: 20 }, mondblume: { n: 'Mondblume', cat: 'med', stack: 1, v: 200 },
  gitarre: { n: 'Gitarre', cat: 'misc', stack: 1, v: 60 }, mundharmonika: { n: 'Mundharmonika', cat: 'misc', stack: 1, v: 25 }, trommel: { n: 'Trommel', cat: 'misc', stack: 1, v: 45 }, gericht: { n: 'Eigenes Gericht', cat: 'food', stack: 5, v: 20, food: 55, water: 10 }, pokal: { n: 'Pokal', cat: 'misc', stack: 1, v: 50 },
  probe: { n: 'Gewebeprobe', cat: 'misc', stack: 20, v: 3 }, fahrzeug: { n: 'Fahrzeug', cat: 'misc', stack: 1, v: 0 },
  tarnanzug: { n: 'Tarnanzug „Nachtfalke“', cat: 'cloth', slot: 'jacket', stack: 1, v: 520, col: '#4a5a3a', warm: 0.3, dry: 0.4, quiet: 0.45 },
  nanomed: { n: 'Nano-Heilspray', cat: 'med', stack: 3, v: 260, hp: 100, allw: 1, cure: 1, rad: -40 },
  ekg7: { n: 'Prototyp EKG-7 (schallgedämpft)', cat: 'weapon', stack: 1, v: 2200, base: 'g36', tint: '#2a3a4a', rare: 1, w: { type: 'gun', ammo: '762n', mag: 40, dmg: 64, rate: 9, auto: true, spread: 0.02, noise: 260, reload: 2.1, speed: 2400, range: 1200, recoil: 0.03 } },
  angel: { n: 'Angel', cat: 'misc', stack: 1, v: 15, rod: 1 }, fisch: { n: 'Roher Fisch', cat: 'food', stack: 6, v: 4, food: 8, raw: 1 }, bratfisch: { n: 'Gebratener Fisch', cat: 'food', stack: 6, v: 10, food: 34 },
  schlafsack: { n: 'Schlafsack', cat: 'misc', stack: 1, v: 22, sack: 1 },
  militaerrucksack: { n: 'Militärrucksack', cat: 'backpack', stack: 1, v: 150, slots: 20 },
  lederjacke: { n: 'Lederjacke', cat: 'armor', stack: 1, v: 30, armor: 0.12, col: '#3a2418' },
  motorrad: { n: 'Motorrad-Schutzkombi', cat: 'armor', stack: 1, v: 55, armor: 0.2, col: '#1c1c1e' },
  feuerwehr: { n: 'Feuerwehr-Einsatzjacke', cat: 'armor', stack: 1, v: 70, armor: 0.25, col: '#b8901c', label: 'FEUERWEHR' },
  weste: { n: 'Polizei-Schutzweste', cat: 'armor', stack: 1, v: 90, armor: 0.35, col: '#263238', label: 'POLIZEI' },
  abc: { n: 'ABC-Schutzanzug', cat: 'armor', stack: 1, v: 140, armor: 0.15, rad: 0.7, col: '#6a7a3a', label: 'ABC' },
  bwweste: { n: 'Bundeswehr-Plattenträger', cat: 'armor', stack: 1, v: 160, armor: 0.5, col: '#5b6236' },
  sek: { n: 'SEK-Einsatzrüstung', cat: 'armor', stack: 1, v: 260, armor: 0.58, col: '#14181c', label: 'SEK', helmet: true },
  exo: { n: 'Schwere Exo-Rüstung', cat: 'armor', stack: 1, v: 900, armor: 0.75, rad: 0.4, slow: 0.15, col: '#4a4f55', helmet: true },
};
for (const k in ITEMS) ITEMS[k].id = k;

// Beutetabellen: [id, Gewicht, min, max]

// ===== Erweitertes Waffenarsenal (beim Händler kaufbar) =====
// base = Modell/Icon-Vorlage, sc = Größe, tint = Farbton fürs Icon
Object.assign(ITEMS, {
  bajonett: { n: 'KM2000 Kampfmesser', cat: 'weapon', stack: 1, v: 18, base: 'messer', sc: 1.05, w: { type: 'melee', dmg: 26, rate: 2.8, range: 32, arc: 0.9, noise: 30, knock: 45 } },
  spaten: { n: 'Klappspaten', cat: 'weapon', stack: 1, v: 20, base: 'brechstange', sc: 0.9, w: { type: 'melee', dmg: 40, rate: 1.3, range: 40, arc: 1.2, noise: 60, knock: 100 } },
  katana: { n: 'Katana', cat: 'weapon', stack: 1, v: 70, base: 'machete', sc: 1.3, tint: '#b0b8c0', w: { type: 'melee', dmg: 62, rate: 1.5, range: 50, arc: 1.3, noise: 30, knock: 70 } },
  vorschlag: { n: 'Vorschlaghammer', cat: 'weapon', stack: 1, v: 55, base: 'axt', sc: 1.1, tint: '#555', w: { type: 'melee', dmg: 95, rate: 0.6, range: 46, arc: 1.3, noise: 90, knock: 240 } },
  p8: { n: 'H&K P8 (Bundeswehr)', cat: 'weapon', stack: 1, v: 75, base: 'p99', w: { type: 'gun', ammo: '9mm', mag: 15, dmg: 31, rate: 5.5, spread: 0.04, noise: 760, reload: 1.3, speed: 1400, range: 680, recoil: 0.04 } },
  usp: { n: 'H&K USP .45', cat: 'weapon', stack: 1, v: 95, base: 'glock', sc: 1.05, w: { type: 'gun', ammo: '45acp', mag: 12, dmg: 40, rate: 4.5, spread: 0.04, noise: 820, reload: 1.4, speed: 1300, range: 680, recoil: 0.06 } },
  glock18: { n: 'Glock 18 (Vollauto)', cat: 'weapon', stack: 1, v: 130, base: 'glock', w: { type: 'gun', ammo: '9mm', mag: 33, dmg: 24, rate: 17, auto: true, spread: 0.1, noise: 780, reload: 1.6, speed: 1400, range: 600, recoil: 0.04 } },
  deagle: { n: 'Desert Eagle .50', cat: 'weapon', stack: 1, v: 220, base: 'glock', sc: 1.3, tint: '#9a9a98', w: { type: 'gun', ammo: '50ae', mag: 7, dmg: 105, rate: 2.2, spread: 0.035, noise: 1300, reload: 1.8, speed: 1700, range: 820, recoil: 0.2, pierce: 2 } },
  uzi: { n: 'IMI Uzi', cat: 'weapon', stack: 1, v: 150, base: 'mp5', sc: 0.8, w: { type: 'gun', ammo: '9mm', mag: 32, dmg: 22, rate: 15, auto: true, spread: 0.1, noise: 820, reload: 1.9, speed: 1400, range: 600, recoil: 0.03 } },
  ump: { n: 'H&K UMP45', cat: 'weapon', stack: 1, v: 210, base: 'mp5', sc: 1.05, w: { type: 'gun', ammo: '45acp', mag: 25, dmg: 33, rate: 10, auto: true, spread: 0.07, noise: 880, reload: 2.1, speed: 1300, range: 680, recoil: 0.04 } },
  p90: { n: 'FN P90', cat: 'weapon', stack: 1, v: 280, base: 'mp5', sc: 0.95, tint: '#3a3d34', w: { type: 'gun', ammo: '57', mag: 50, dmg: 28, rate: 15, auto: true, spread: 0.06, noise: 860, reload: 2.4, speed: 1700, range: 760, recoil: 0.03, pierce: 2 } },
  doppelflinte: { n: 'Doppelflinte', cat: 'weapon', stack: 1, v: 110, base: 'shotgun', sc: 0.9, w: { type: 'gun', ammo: '12g', mag: 2, dmg: 18, pellets: 10, rate: 3, spread: 0.22, noise: 1300, reload: 2.2, speed: 1100, range: 360, recoil: 0.22 } },
  spas: { n: 'Franchi SPAS-12', cat: 'weapon', stack: 1, v: 260, base: 'shotgun', tint: '#222', w: { type: 'gun', ammo: '12g', mag: 8, dmg: 16, pellets: 9, rate: 2.2, spread: 0.19, noise: 1250, reload: 3.4, speed: 1100, range: 400, recoil: 0.18 } },
  aa12: { n: 'AA-12 Automatikflinte', cat: 'weapon', stack: 1, v: 520, base: 'shotgun', sc: 1.05, tint: '#2a2c28', w: { type: 'gun', ammo: '12g', mag: 20, dmg: 15, pellets: 8, rate: 5, auto: true, spread: 0.2, noise: 1300, reload: 3.0, speed: 1100, range: 400, recoil: 0.12 } },
  m4: { n: 'Colt M4A1', cat: 'weapon', stack: 1, v: 300, base: 'g36', tint: '#2a2b2c', w: { type: 'gun', ammo: '556', mag: 30, dmg: 38, rate: 12, auto: true, spread: 0.035, noise: 1300, reload: 2.3, speed: 2000, range: 1000, recoil: 0.035 } },
  famas: { n: 'FAMAS F1', cat: 'weapon', stack: 1, v: 290, base: 'g36', sc: 0.95, tint: '#2e3030', w: { type: 'gun', ammo: '556', mag: 25, dmg: 36, rate: 15, auto: true, spread: 0.045, noise: 1300, reload: 2.4, speed: 2000, range: 950, recoil: 0.04 } },
  hk416: { n: 'H&K HK416', cat: 'weapon', stack: 1, v: 380, base: 'g36', sc: 1.02, tint: '#6b5d45', w: { type: 'gun', ammo: '556', mag: 30, dmg: 42, rate: 11, auto: true, spread: 0.03, noise: 1300, reload: 2.2, speed: 2100, range: 1050, recoil: 0.035 } },
  g3: { n: 'H&K G3', cat: 'weapon', stack: 1, v: 360, base: 'ak', sc: 1.08, tint: '#26282a', w: { type: 'gun', ammo: '762n', mag: 20, dmg: 58, rate: 8, auto: true, spread: 0.045, noise: 1450, reload: 2.6, speed: 2300, range: 1150, recoil: 0.07, pierce: 2 } },
  scar: { n: 'FN SCAR-H', cat: 'weapon', stack: 1, v: 460, base: 'g36', sc: 1.06, tint: '#8a7a55', w: { type: 'gun', ammo: '762n', mag: 20, dmg: 60, rate: 9.5, auto: true, spread: 0.035, noise: 1450, reload: 2.5, speed: 2300, range: 1150, recoil: 0.06, pierce: 2 } },
  svd: { n: 'Dragunow SWD', cat: 'weapon', stack: 1, v: 420, base: 'ak', sc: 1.25, w: { type: 'gun', ammo: '762n', mag: 10, dmg: 130, rate: 2.2, spread: 0.012, noise: 1500, reload: 2.8, speed: 2500, range: 1500, recoil: 0.14, pierce: 3, scope: true } },
  awm: { n: 'Accuracy AWM .338', cat: 'weapon', stack: 1, v: 650, base: 'k98', sc: 1.1, tint: '#4a5a3a', w: { type: 'gun', ammo: '338', mag: 5, dmg: 230, rate: 0.75, spread: 0.006, noise: 1600, reload: 3.4, speed: 2800, range: 1900, recoil: 0.22, pierce: 4, scope: true } },
  barrett: { n: 'Barrett M82 .50', cat: 'weapon', stack: 1, v: 950, base: 'k98', sc: 1.35, tint: '#2a2a2a', w: { type: 'gun', ammo: '50bmg', mag: 10, dmg: 340, rate: 1.2, spread: 0.008, noise: 1900, reload: 3.8, speed: 2900, range: 2200, recoil: 0.3, pierce: 6, scope: true } },
  m249: { n: 'FN M249 MG', cat: 'weapon', stack: 1, v: 720, base: 'g36', sc: 1.2, tint: '#2c2d2a', w: { type: 'gun', ammo: '556', mag: 100, dmg: 36, rate: 13, auto: true, spread: 0.06, noise: 1400, reload: 4.5, speed: 2000, range: 1000, recoil: 0.04, heavy: 0.8 } },
  mg3: { n: 'MG3 (Bundeswehr)', cat: 'weapon', stack: 1, v: 880, base: 'ak', sc: 1.3, tint: '#2a2c26', w: { type: 'gun', ammo: '762n', mag: 100, dmg: 50, rate: 19, auto: true, spread: 0.065, noise: 1600, reload: 5, speed: 2300, range: 1100, recoil: 0.05, heavy: 0.75, pierce: 2 } },
  minigun: { n: 'M134 Minigun', cat: 'weapon', stack: 1, v: 2400, w: { type: 'gun', ammo: '762n', mag: 300, dmg: 46, rate: 42, auto: true, spread: 0.075, noise: 2000, reload: 6, speed: 2300, range: 1100, recoil: 0.02, heavy: 0.55, pierce: 2, spin: true } },
  rpg: { n: 'RPG-7 Raketenwerfer', cat: 'weapon', stack: 1, v: 2000, w: { type: 'gun', ammo: 'rakete', mag: 1, dmg: 460, rate: 0.6, spread: 0.01, noise: 2000, reload: 2.6, speed: 1500, range: 1800, recoil: 0.3, rocket: true, heavy: 0.8 } },
  '45acp': { n: '.45 ACP Munition', cat: 'ammo', stack: 75, v: 1.0 },
  '50ae': { n: '.50 AE Patronen', cat: 'ammo', stack: 35, v: 3.0 },
  '57': { n: '5,7×28 Munition', cat: 'ammo', stack: 150, v: 1.2 },
  '762n': { n: '7,62×51 NATO', cat: 'ammo', stack: 200, v: 1.8 },
  '338': { n: '.338 Lapua Magnum', cat: 'ammo', stack: 30, v: 6 },
  '50bmg': { n: '.50 BMG Patronen', cat: 'ammo', stack: 30, v: 9 },
  rakete: { n: 'PG-7 Rakete', cat: 'ammo', stack: 6, v: 60 },
});
function isPistol(id) { const d = ITEMS[id]; const P3 = ['glock', 'p99', 'revolver']; return !!d && (P3.includes(id) || P3.includes(d.base)); }

const LOOT = {
  biome_city: [['schmuck', 3], ['uhr', 3], ['handy', 3], ['medkit', 1.5], ['verband', 3], ['energy', 2], ['9mm', 2, 8, 20], ['glock', 0.6], ['wanderrucksack', 0.4], ['zigaretten', 3]],
  biome_dorf: [['bretter', 2, 1, 2], ['suppe', 5], ['eintopf', 4], ['brot', 4], ['apfel', 4], ['wasser', 4], ['saft', 3], ['werkzeug', 3], ['klebeband', 3], ['axt', 1], ['k98', 0.25], ['8mm', 0.8, 5, 10], ['batterie', 2]],
  biome_ind: [['reifen', 1.5], ['motoroel', 2], ['bretter', 3, 1, 3], ['kanister', 5], ['leerkanister', 3], ['werkzeug', 4], ['klebeband', 4], ['batterie', 5], ['brechstange', 1.5], ['energy', 2]],
  kitchen: [['suppe', 8], ['ravioli', 7], ['eintopf', 4], ['thunfisch', 6], ['knaecke', 5], ['brot', 4], ['wasser', 6], ['saft', 4], ['cola', 4], ['bier', 3], ['messer', 3], ['hundefutter', 2], ['schoko', 3]],
  fridge: [['wasser', 6], ['cola', 5], ['bier', 6], ['saft', 4], ['apfel', 4], ['dreckwasser', 2], ['energy', 2]],
  wardrobe: [['lederjacke', 1.5], ['motorrad', 0.3], ['turnbeutel', 3], ['schulrucksack', 2], ['zigaretten', 4], ['uhr', 2], ['schmuck', 1], ['batterie', 3], ['baseball', 2], ['verband', 2]],
  night: [['kofferradio', 0.5], ['schmerz', 5], ['handy', 4], ['uhr', 3], ['schmuck', 2], ['zigaretten', 4], ['batterie', 3], ['glock', 0.6], ['9mm', 1.5, 5, 15], ['schoko', 3]],
  bath: [['antibio', 1], ['verband', 6], ['schmerz', 6], ['jod', 2], ['medkit', 1]],
  desk: [['kofferradio', 0.6], ['handy', 4], ['batterie', 4], ['zigaretten', 3], ['schoko', 3], ['klebeband', 2], ['uhr', 1]],
  shelf_food: [['suppe', 8], ['ravioli', 8], ['eintopf', 6], ['thunfisch', 7], ['chips', 8], ['schoko', 7], ['knaecke', 6], ['hundefutter', 3]],
  shelf_drink: [['wasser', 9], ['cola', 6], ['energy', 4], ['bier', 6], ['saft', 6]],
  shelf_drug: [['antibio', 2], ['schiene', 1], ['verband', 7], ['schmerz', 6], ['jod', 3], ['medkit', 1.5], ['batterie', 4], ['wasser', 2]],
  register: [['zigaretten', 5], ['batterie', 3], ['schoko', 3], ['handy', 1]],
  pharmacy: [['antibio', 4], ['schiene', 2], ['verband', 6], ['medkit', 3], ['schmerz', 6], ['jod', 5], ['radaway', 1.5]],
  hospital: [['antibio', 4], ['schiene', 3], ['abc', 0.5], ['verband', 6], ['medkit', 4], ['schmerz', 4], ['jod', 3], ['radaway', 2], ['wasser', 2]],
  locker_police: [['putzzeug', 1.5], ['sek', 0.25], ['glock', 3], ['p99', 3], ['mp5', 1], ['usp', 1], ['ump', 0.5], ['45acp', 2, 8, 24], ['shotgun', 1.2], ['9mm', 6, 10, 30], ['12g', 3, 4, 10], ['weste', 1.2], ['verband', 2], ['batterie', 2]],
  gunsafe: [['putzzeug', 2], ['revolver', 3], ['k98', 2], ['shotgun', 3], ['glock', 2], ['357', 4, 6, 18], ['8mm', 4, 5, 15], ['12g', 4, 6, 14], ['9mm', 4, 10, 30]],
  military: [['putzzeug', 2], ['bp_turret', 0.08], ['bp_efence', 0.1], ['bp_solar', 0.1], ['exo', 0.12], ['abc', 0.6], ['sek', 0.2], ['g36', 3], ['ak', 1], ['p8', 1.5], ['g3', 0.8], ['mg3', 0.3], ['762n', 2, 20, 60], ['556', 6, 15, 45], ['762', 2, 15, 30], ['bwweste', 1.5], ['militaerrucksack', 1.5], ['medkit', 3], ['eintopf', 3], ['wasser', 3], ['radaway', 1]],
  ebunker: [['keycard', 0.8], ['rpg', 0.5], ['rakete', 1.2, 1, 3], ['m249', 0.6], ['scar', 0.8], ['hk416', 0.8], ['barrett', 0.3], ['awm', 0.3], ['sek', 0.5], ['exo', 0.2], ['abc', 0.5], ['762n', 2, 30, 90], ['50bmg', 0.6, 5, 15], ['medkit', 2], ['radaway', 1]],
  tools: [['brechstange', 4], ['axt', 1.5], ['werkzeug', 3], ['klebeband', 5], ['kanister', 2], ['leerkanister', 3], ['batterie', 3], ['machete', 1.5]],
  garage: [['putzzeug', 0.8], ['reifen', 3], ['motoroel', 3], ['bretter', 3, 1, 3], ['motorrad', 0.6], ['lederjacke', 0.6], ['kanister', 5], ['leerkanister', 3], ['werkzeug', 3], ['klebeband', 4], ['brechstange', 2], ['baseball', 1]],
  fire: [['schiene', 2], ['feuerwehr', 2], ['abc', 0.4], ['axt', 4], ['medkit', 3], ['verband', 4], ['wasser', 4], ['wanderrucksack', 1]],
  fastfood: [['cola', 6], ['chips', 4], ['wasser', 3], ['brot', 3], ['messer', 1]],
  bakery: [['brot', 8], ['knaecke', 4], ['wasser', 2], ['saft', 2]],
  electronics: [['kofferradio', 2], ['batterie', 8], ['handy', 6], ['uhr', 2]],
  corpse_civ: [['wasser', 3], ['schoko', 3], ['zigaretten', 3], ['verband', 2], ['handy', 2], ['uhr', 1], ['9mm', 1, 3, 10], ['glock', 0.4], ['messer', 1], ['brot', 2]],
  corpse_police: [['sek', 0.1], ['glock', 4], ['p99', 2], ['9mm', 6, 8, 24], ['verband', 2], ['weste', 0.8]],
  corpse_soldier: [['exo', 0.04], ['g36', 2], ['556', 6, 10, 40], ['medkit', 2], ['eintopf', 3], ['wasser', 2], ['militaerrucksack', 0.6], ['bwweste', 0.5]],
  corpse_hunter: [['k98', 2], ['8mm', 5, 4, 12], ['shotgun', 1], ['12g', 3, 4, 8], ['wasser', 2], ['messer', 2]],
  zombie: [['zigaretten', 3], ['handy', 2], ['uhr', 1], ['schmuck', 0.5], ['9mm', 0.6, 2, 8], ['schoko', 1], ['verband', 1], ['batterie', 1]],
  car: [['reifen', 0.8], ['motoroel', 0.8], ['wasser', 3], ['cola', 2], ['chips', 2], ['zigaretten', 3], ['verband', 2], ['kanister', 1.2], ['klebeband', 2], ['schulrucksack', 0.5], ['9mm', 0.6, 4, 12], ['handy', 1]],
  church: [['wasser', 3], ['brot', 3], ['verband', 2], ['schmuck', 1]],
  school: [['schulrucksack', 4], ['turnbeutel', 3], ['schoko', 4], ['saft', 3], ['verband', 1]],
  camp: [['wasser', 5], ['suppe', 4], ['ravioli', 3], ['bier', 4], ['zigaretten', 3], ['turnbeutel', 1], ['messer', 1.5], ['verband', 2], ['batterie', 2], ['klebeband', 1], ['saat_kartoffel', 1], ['saat_tomate', 1]],
  prison: [['bp_efence', 0.35], ['sek', 0.4], ['weste', 1.5], ['shotgun', 1.5], ['mp5', 1], ['12g', 2, 4, 12], ['9mm', 3, 10, 30], ['zigaretten', 4], ['brechstange', 1], ['medkit', 1]],
  mall_clothes: [['lederjacke', 3], ['motorrad', 1.2], ['turnbeutel', 3], ['schulrucksack', 2], ['uhr', 2], ['schmuck', 1.5]],
  mall_sport: [['baseball', 3], ['messer', 2], ['turnbeutel', 2], ['schulrucksack', 1.5], ['energy', 3], ['wasser', 3]],
  luggage: [['schmuck', 3], ['uhr', 3], ['handy', 3], ['zigaretten', 3], ['lederjacke', 1], ['schmerz', 2], ['antibio', 1], ['schoko', 3], ['turnbeutel', 1]],
  dutyfree: [['zigaretten', 6], ['schoko', 5], ['bier', 4], ['schmuck', 2], ['uhr', 2]],
  airport: [['bp_turret', 0.3], ['bp_solar', 0.3], ['exo', 0.4], ['abc', 1], ['barrett', 0.5], ['awm', 0.6], ['rpg', 0.25], ['rakete', 0.8, 1, 3], ['50bmg', 1, 5, 15], ['militaerrucksack', 1], ['bwweste', 1], ['medkit', 2], ['radaway', 1]],
  cult: [['revolver', 0.8], ['357', 2, 4, 10], ['12g', 2, 3, 8], ['8mm', 1, 3, 8], ['radaway', 1.5], ['jod', 1], ['schmerz', 1], ['verband', 1.5], ['zigaretten', 1], ['schmuck', 0.6]],
  cultboss: [['ak', 1], ['762', 2, 15, 30], ['medkit', 1.2], ['radaway', 1], ['bp_solar', 0.35], ['bp_efence', 0.35], ['bp_turret', 0.2], ['schmuck', 2], ['uhr', 1], ['abc', 0.3]],
  hunt: [['putzzeug', 1.5], ['k98', 1], ['8mm', 3, 4, 12], ['shotgun', 0.8], ['12g', 2, 3, 8], ['fleisch', 3], ['fell', 2], ['messer', 1], ['wasser', 2]],
  stash: [['bp_solar', 0.15], ['bp_turret', 0.08], ['g36', 1], ['ak', 1], ['556', 3, 15, 40], ['762', 2, 10, 30], ['medkit', 2], ['eintopf', 3], ['bwweste', 0.8], ['kanister', 1.5], ['radaway', 1], ['keycard', 0.4]],
  lab: [['medkit', 3], ['radaway', 3], ['antibio', 2], ['schmerz', 2], ['jod', 1], ['verband', 3], ['abc', 0.4], ['keycard', 0.3]],
  farm: [['saat_kartoffel', 3, 2, 5], ['saat_karotte', 3, 2, 5], ['saat_kohl', 2, 1, 4], ['saat_tomate', 2, 2, 5], ['kartoffel', 2, 1, 4], ['ei', 2, 2, 6], ['apfel', 8], ['brot', 3], ['k98', 0.6], ['8mm', 1, 3, 8], ['shotgun', 0.6], ['12g', 1, 3, 8], ['wasser', 2], ['kanister', 1]],
};
// Später hinzugefügte Einträge verbrauchen keine Welt-Zufallszahlen (sonst verschiebt sich die Weltgenerierung, z. B. Grundstücksgrößen)
const LOOT_LATE = { biome_ind: ['reifen', 'motoroel'], garage: ['reifen', 'motoroel'], car: ['reifen', 'motoroel'], military: ['bp_turret', 'bp_efence', 'bp_solar'], stash: ['bp_solar', 'bp_turret'] };
// Etappe 4: weitere späte Einträge (verbrauchen keine Welt-Zufallszahlen)
for (const [t, l] of Object.entries({"night": ["kofferradio"], "desk": ["kofferradio"], "electronics": ["kofferradio"], "military": ["putzzeug"], "hunt": ["putzzeug"], "garage": ["putzzeug"], "locker_police": ["putzzeug"], "gunsafe": ["putzzeug"]})) LOOT_LATE[t] = (LOOT_LATE[t] || []).concat(l);
// Etappe 8: Kamera
for (const [t, l] of Object.entries({ electronics: [['kamera', 1]], desk: [['kamera', 0.4]], luggage: [['kamera', 0.6]] })) if (LOOT[t]) { for (const e of l) LOOT[t].push(e); LOOT_LATE[t] = (LOOT_LATE[t] || []).concat(l.map(e => e[0])); }
for (const [t, l] of Object.entries({ wardrobe: [['mundharmonika', 0.4]], electronics: [['gitarre', 0.5]], school: [['trommel', 0.8], ['mundharmonika', 0.5]], desk: [['mundharmonika', 0.2]] })) if (LOOT[t]) { for (const e of l) LOOT[t].push(e); LOOT_LATE[t] = (LOOT_LATE[t] || []).concat(l.map(e => e[0])); }
// Etappe 6: Angeln
for (const [t, l] of Object.entries({ hunt: [['angel', 2]], camp: [['angel', 2], ['fisch', 1]], garage: [['angel', 0.6]], wardrobe: [['angel', 0.3]], mall_sport: [['angel', 2]] })) if (LOOT[t]) { for (const e of l) LOOT[t].push(e); LOOT_LATE[t] = (LOOT_LATE[t] || []).concat(l.map(e => e[0])); }
// Etappe 5: Kleidung (späte Einträge, verbrauchen keine Welt-Zufallszahlen)
for (const [t, l] of Object.entries({
  wardrobe: [['tshirt', 4], ['karohemd', 3], ['pullover', 2.5], ['jeansjacke', 1.5], ['winterjacke', 1], ['regenjacke', 1.2], ['jeans', 3], ['jogginghose', 2], ['thermohose', 0.8], ['turnschuhe', 2], ['wanderstiefel', 1], ['gummistiefel', 0.8], ['winterhandschuhe', 1], ['schlafsack', 0.5]],
  mall_clothes: [['tshirt', 4], ['bandshirt', 2], ['karohemd', 3], ['pullover', 3], ['jeansjacke', 2], ['winterjacke', 2], ['regenjacke', 2], ['jeans', 3], ['cargohose', 1.5], ['thermohose', 1.5], ['turnschuhe', 3], ['wanderstiefel', 1.5], ['winterhandschuhe', 2]],
  mall_sport: [['jogginghose', 3], ['turnschuhe', 3], ['regenjacke', 2], ['wanderstiefel', 2], ['schlafsack', 1.5], ['thermohose', 1.5]],
  corpse_civ: [['tshirt', 1], ['jeans', 0.8], ['turnschuhe', 0.6], ['bandshirt', 0.4]],
  corpse_soldier: [['kampfstiefel', 1], ['taktikhandschuhe', 0.6], ['cargohose', 0.8]],
  military: [['kampfstiefel', 1.5], ['taktikhandschuhe', 1], ['cargohose', 1.5], ['schlafsack', 1]],
  camp: [['schlafsack', 2], ['regenjacke', 1], ['wanderstiefel', 1], ['pullover', 1]],
  luggage: [['tshirt', 2], ['pullover', 1.5], ['jeans', 1.5], ['turnschuhe', 1], ['bandshirt', 1]],
  garage: [['arbeitshandschuhe', 2], ['gummistiefel', 1], ['cargohose', 0.6]],
  hunt: [['wanderstiefel', 1], ['winterjacke', 0.6], ['gummistiefel', 0.8], ['schlafsack', 1]],
})) if (LOOT[t]) { for (const e of l) LOOT[t].push(e); LOOT_LATE[t] = (LOOT_LATE[t] || []).concat(l.map(e => e[0])); }
// Etappe 7: Zugangskarten, Bunkerpläne & Tresor-Beute der Geheimbunker
Object.assign(LOOT, {
  gb1: [['medkit', 3], ['556', 3, 30, 60], ['762n', 2, 30, 60], ['g36', 1.5], ['hk416', 0.8], ['bwweste', 1.2], ['radaway', 2], ['nanomed', 0.6], ['bunkerplan', 1], ['nachtsicht', 0.3], ['kanister', 1]],
  gb2: [['medkit', 3], ['762n', 3, 40, 90], ['scar', 1], ['m249', 0.6], ['sek', 0.8], ['abc', 0.8], ['nanomed', 1.2], ['bunkerplan', 1], ['tarnanzug', 0.3], ['nachtsicht', 0.4], ['rakete', 0.6, 1, 2]],
  gb3: [['762n', 3, 60, 120], ['50bmg', 1, 5, 15], ['barrett', 0.6], ['awm', 0.6], ['exo', 0.5], ['rpg', 0.5], ['rakete', 1, 1, 3], ['nanomed', 2], ['tarnanzug', 0.5], ['ekg7', 0.25]],
});
for (const [t, l] of Object.entries({ military: [['karte1', 0.35], ['bunkerplan', 0.4]], ebunker: [['karte1', 1], ['karte2', 0.3], ['bunkerplan', 1]], stash: [['karte1', 0.6], ['bunkerplan', 0.8]], locker_police: [['karte1', 0.2]], corpse_soldier: [['karte1', 0.25], ['bunkerplan', 0.2]], desk: [['bunkerplan', 0.15]] })) if (LOOT[t]) { for (const e of l) LOOT[t].push(e); LOOT_LATE[t] = (LOOT_LATE[t] || []).concat(l.map(e => e[0])); }
function rollLoot(table, rng, n) {
  const all = LOOT[table]; if (!all) return []; const late = LOOT_LATE[table];
  const t = late ? all.filter(e => !late.includes(e[0])) : all; const x = late ? all.filter(e => late.includes(e[0])) : [];
  const total = t.reduce((s, e) => s + e[1], 0), xt = x.reduce((s, e) => s + e[1], 0); const out = [];
  for (let i = 0; i < n; i++) {
    let r = rng() * total;
    for (let e of t) { r -= e[1]; if (r <= 0) { let q = e[2] ? Math.floor(e[2] + rng() * (e[3] - e[2] + 1)) : 1;
      const it = ITEMS[e[0]]; const ex = out.find(o => o.id === e[0] && it.stack > 1); if (ex) ex.q = Math.min(it.stack, ex.q + q); else out.push(XTR.roll(mkItem(e[0], q))); break; } }
  }
  // Späte Funde erst danach austauschen: die Anzahl der Einträge (und damit der Welt-Zufall) bleibt immer gleich
  if (xt) for (let k = 0; k < out.length; k++) if (Math.random() < xt / (total + xt)) { let r2 = Math.random() * xt, f = x[x.length - 1]; for (const c of x) { r2 -= c[1]; if (r2 <= 0) { f = c; break; } } out[k] = XTR.roll(mkItem(f[0], f[2] ? Math.floor(f[2] + Math.random() * (f[3] - f[2] + 1)) : 1)); }
  return out;
}
function mkItem(id, q = 1) { const it = { id, q }; const d = ITEMS[id]; if (d.w && d.w.type === 'gun') it.ammo = Math.floor(Math.random() * d.w.mag * 0.6); if (d.cat === 'fuel') it.fuel = d.fuel; return it; }

// ===================== Icons (realistische Seitenansichten) =====================
const XICON = {}; // weitere Symbole aus späteren Modulen
const ICON = (() => {
  const cache = new Map();
  function P(c, pts, fill, stroke) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 0.8; c.stroke(); } }
  function metal(c, y0, y1, base = '#3a3d42') { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shade(base, 0.45)); g.addColorStop(0.35, base); g.addColorStop(1, shade(base, -0.55)); return g; }
  function wood(c, y0, y1, base = '#7a4a22') { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shade(base, 0.3)); g.addColorStop(0.5, base); g.addColorStop(1, shade(base, -0.45)); return g; }
  function grain(c, x0, y0, x1, y1, n = 7) { c.save(); c.strokeStyle = 'rgba(40,20,5,0.35)'; c.lineWidth = 0.5; for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 0.5) / n; c.beginPath(); c.moveTo(x0, y); c.bezierCurveTo(x0 + (x1 - x0) * 0.3, y - 1.5, x0 + (x1 - x0) * 0.7, y + 1.5, x1, y); c.stroke(); } c.restore(); }
  function lines(c, x0, y0, x1, y1, n, col = 'rgba(0,0,0,0.5)') { c.strokeStyle = col; c.lineWidth = 0.6; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1); c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); } }
  function hl(c, x0, y, x1) { c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
  function guard(c, x, y, w, h) { c.strokeStyle = '#1b1c1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 1, y + h, x + w * 0.5, y + h); c.lineTo(x + w, y + h * 0.4); c.stroke(); c.strokeStyle = '#2a2a2a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x + w * 0.45, y + 1); c.quadraticCurveTo(x + w * 0.35, y + h * 0.6, x + w * 0.5, y + h * 0.75); c.stroke(); }
  // Zeichnet jede Waffe in einem Koordinatensystem 120 x 60 (Mündung rechts)
  const W = {
    minigun(c) {
      for (let i = 0; i < 6; i++) { const y = 22 + i * 2.6; c.fillStyle = i % 2 ? '#2a2c2e' : '#3a3d40'; c.fillRect(46, y, 72, 2.4); }
      P(c, [[112, 20], [118, 20], [118, 38], [112, 38]], '#1a1a1a'); P(c, [[70, 19], [74, 19], [74, 39], [70, 39]], '#1a1a1a');
      P(c, [[14, 16], [48, 16], [50, 42], [12, 42]], metal(c, 16, 42, '#34373a')); P(c, [[2, 22], [14, 22], [14, 36], [2, 36]], '#222');
      P(c, [[26, 4], [32, 4], [34, 16], [24, 16]], '#1e1e1e'); P(c, [[18, 42], [44, 42], [44, 58], [18, 58]], '#4b5320'); c.fillStyle = '#e8c21a'; c.font = 'bold 6px sans-serif'; c.fillText('7.62', 23, 53);
      P(c, [[30, 42], [36, 42], [38, 50], [28, 50]], '#151515'); hl(c, 16, 18, 46);
    },
    rpg(c) {
      P(c, [[4, 26], [96, 26], [96, 36], [4, 36]], metal(c, 26, 36, '#4b5320')); P(c, [[0, 24], [8, 24], [8, 38], [0, 38]], '#2a2a22');
      P(c, [[96, 24], [100, 22], [112, 26], [120, 31], [112, 36], [100, 40], [96, 38]], '#3a4018'); P(c, [[92, 22], [98, 22], [98, 40], [92, 40]], '#5a5a48');
      P(c, [[34, 18], [60, 18], [60, 26], [34, 26]], '#6b4a2a'); grain(c, 34, 18, 60, 26, 3);
      P(c, [[40, 36], [46, 36], [48, 52], [40, 52]], '#1e1e1e'); P(c, [[60, 36], [66, 36], [66, 50], [60, 50]], '#1e1e1e'); P(c, [[50, 16], [56, 16], [56, 26], [50, 26]], '#1a1a1a'); hl(c, 6, 27, 94);
    },
    glock(c) {
      P(c, [[28, 34], [48, 34], [46, 37], [42, 56], [27, 56], [24, 52], [27, 38]], '#1e1f21'); // Griff
      c.fillStyle = 'rgba(255,255,255,0.06)'; for (let y = 40; y < 54; y += 2) for (let x = 28; x < 42; x += 2) c.fillRect(x + (y % 4 ? 1 : 0), y, 1, 1);
      P(c, [[26, 30], [86, 30], [86, 35], [50, 35], [46, 37], [26, 36]], '#2a2b2e'); // Rahmen
      guard(c, 47, 35, 16, 9);
      P(c, [[22, 20], [88, 20], [90, 22], [90, 30], [22, 30], [21, 22]], metal(c, 20, 30, '#2d3034')); // Schlitten
      lines(c, 24, 21, 32, 29, 6); hl(c, 24, 21, 88);
      P(c, [[58, 22], [72, 22], [72, 25], [58, 25]], '#121315'); // Auswurf
      P(c, [[85, 18], [88, 18], [88, 20], [85, 20]], '#111'); P(c, [[24, 18], [28, 18], [28, 20], [24, 20]], '#111');
      P(c, [[90, 23], [93, 23], [93, 27], [90, 27]], '#111');
    },
    p99(c) {
      P(c, [[28, 34], [50, 34], [46, 38], [43, 56], [28, 57], [25, 52], [27, 39]], '#1a1a1a');
      P(c, [[30, 40], [42, 40], [41, 54], [29, 54]], '#2b2b2b');
      P(c, [[26, 30], [86, 30], [84, 36], [52, 36], [46, 37], [26, 36]], '#202020');
      guard(c, 48, 36, 15, 9);
      P(c, [[22, 19], [86, 19], [90, 23], [90, 30], [22, 30], [20, 23]], metal(c, 19, 30, '#33363a'));
      lines(c, 24, 20, 33, 29, 7); hl(c, 24, 20, 86);
      P(c, [[56, 21], [71, 21], [71, 24], [56, 24]], '#101010');
      P(c, [[86, 16], [89, 16], [89, 19], [86, 19]], '#111');
    },
    revolver(c) {
      P(c, [[22, 30], [34, 30], [36, 36], [32, 56], [20, 57], [16, 52], [20, 38]], wood(c, 30, 57, '#6b3a1a')); grain(c, 18, 34, 34, 54, 6);
      P(c, [[22, 22], [52, 22], [54, 36], [24, 36]], metal(c, 22, 36, '#8a8f96'));
      c.fillStyle = metal(c, 22, 38, '#9aa0a6'); c.beginPath(); c.roundRect(34, 20, 22, 17, 4); c.fill(); // Trommel
      c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 0.7; for (let x = 38; x < 56; x += 4.5) { c.beginPath(); c.moveTo(x, 21); c.lineTo(x, 36); c.stroke(); }
      P(c, [[52, 22], [104, 22], [104, 30], [56, 30]], metal(c, 22, 30, '#9399a0')); // Lauf
      P(c, [[56, 18], [104, 18], [104, 22], [56, 22]], metal(c, 18, 22, '#7d838a'));
      hl(c, 56, 19, 103); P(c, [[100, 15], [103, 15], [103, 18], [100, 18]], '#555');
      P(c, [[18, 18], [24, 16], [26, 22], [21, 23]], '#555'); guard(c, 36, 36, 14, 9);
    },
    mp5(c) {
      P(c, [[4, 22], [8, 18], [24, 22], [24, 34], [8, 36], [4, 32]], '#1b1b1b'); // Schaft
      P(c, [[24, 18], [96, 18], [96, 30], [24, 30]], metal(c, 18, 30, '#2a2c2f'));
      hl(c, 26, 19, 94); P(c, [[34, 14], [60, 14], [60, 18], [34, 18]], '#1d1d1d'); // Visierschiene
      P(c, [[90, 12], [94, 12], [94, 18], [90, 18]], '#222');
      P(c, [[66, 30], [96, 30], [94, 38], [68, 38]], '#1a1a1a'); // Handschutz
      lines(c, 70, 31, 92, 37, 6, 'rgba(255,255,255,0.08)');
      P(c, [[96, 21], [112, 21], [112, 27], [96, 27]], metal(c, 21, 27, '#262626'));
      P(c, [[30, 30], [46, 30], [44, 36], [42, 52], [30, 52], [28, 46]], '#1c1c1c'); // Griff
      guard(c, 44, 30, 12, 8);
      P(c, [[54, 30], [62, 30], [68, 56], [60, 58], [52, 36]], metal(c, 30, 58, '#2e3033')); // gebogenes Magazin
    },
    shotgun(c) {
      P(c, [[2, 26], [8, 20], [30, 22], [36, 28], [34, 34], [10, 40], [2, 38]], wood(c, 20, 40, '#5e3415')); grain(c, 4, 24, 32, 36, 5);
      P(c, [[34, 22], [56, 22], [56, 32], [36, 34]], metal(c, 22, 34, '#2b2d30'));
      P(c, [[56, 22], [118, 22], [118, 26], [56, 26]], metal(c, 22, 26, '#3a3d40')); hl(c, 56, 23, 117);
      P(c, [[56, 27], [104, 27], [104, 31], [56, 31]], metal(c, 27, 31, '#2a2c2e')); // Magazinrohr
      P(c, [[66, 26], [90, 26], [90, 34], [66, 34]], wood(c, 26, 34, '#5e3415')); // Vorderschaft
      lines(c, 68, 27, 88, 33, 8, 'rgba(0,0,0,0.35)');
      guard(c, 40, 32, 12, 8); P(c, [[115, 19], [117, 19], [117, 22], [115, 22]], '#ccc');
    },
    g36(c) {
      P(c, [[2, 18], [30, 20], [30, 32], [2, 36], [2, 30], [10, 28], [10, 24], [2, 24]], '#2c302d'); // Skelettschaft
      P(c, [[28, 18], [86, 18], [86, 32], [28, 32]], '#3b403c');
      P(c, [[36, 6], [72, 6], [74, 10], [70, 18], [66, 18], [66, 10], [42, 10], [42, 18], [38, 18]], '#232624'); // Tragegriff
      P(c, [[44, 7], [52, 7], [52, 10], [44, 10]], '#0d3b55');
      P(c, [[86, 19], [108, 19], [108, 30], [86, 30]], '#343934'); lines(c, 88, 21, 106, 28, 7, 'rgba(0,0,0,0.5)');
      P(c, [[108, 22], [118, 22], [118, 26], [108, 26]], '#1a1a1a');
      P(c, [[38, 32], [50, 32], [47, 50], [37, 50], [35, 44]], '#1e211f'); guard(c, 48, 32, 10, 7);
      P(c, [[58, 32], [70, 32], [72, 56], [62, 57]], 'rgba(60,70,70,0.85)', '#111'); // transparentes Magazin
      c.fillStyle = '#b08d3a'; for (let y = 36; y < 54; y += 3) c.fillRect(62 + (y - 36) * 0.15, y, 6, 1.5);
    },
    ak(c) {
      P(c, [[2, 24], [30, 21], [32, 30], [6, 40], [2, 38]], wood(c, 20, 40, '#8a4a1c')); grain(c, 4, 25, 30, 35, 4);
      P(c, [[30, 19], [74, 19], [74, 31], [30, 31]], metal(c, 19, 31, '#33363a')); hl(c, 31, 20, 73);
      P(c, [[74, 22], [96, 22], [96, 30], [74, 30]], wood(c, 22, 30, '#8a4a1c'));
      P(c, [[74, 17], [92, 17], [92, 21], [74, 21]], wood(c, 17, 21, '#7a3f14'));
      P(c, [[92, 21], [116, 21], [116, 25], [92, 25]], metal(c, 21, 25, '#2a2a2a'));
      P(c, [[112, 16], [114, 16], [114, 21], [112, 21]], '#222');
      P(c, [[34, 31], [44, 31], [40, 48], [32, 48]], wood(c, 31, 48, '#6e3612')); guard(c, 43, 31, 10, 7);
      c.fillStyle = metal(c, 31, 58, '#2b2d30'); c.beginPath(); c.moveTo(52, 31); c.lineTo(62, 31); c.quadraticCurveTo(64, 48, 74, 56); c.lineTo(64, 59); c.quadraticCurveTo(54, 48, 52, 31); c.fill();
    },
    k98(c) {
      c.fillStyle = wood(c, 20, 42, '#7b4b26'); c.beginPath(); c.moveTo(0, 28); c.lineTo(6, 22); c.lineTo(30, 24); c.lineTo(42, 29); c.lineTo(96, 27); c.lineTo(96, 31); c.lineTo(44, 34); c.quadraticCurveTo(34, 36, 26, 40); c.lineTo(4, 42); c.lineTo(0, 40); c.fill();
      grain(c, 2, 25, 40, 40, 5); grain(c, 44, 28, 96, 33, 2);
      P(c, [[36, 23], [64, 23], [64, 28], [36, 28]], metal(c, 23, 28, '#3a3c40'));
      P(c, [[64, 23], [118, 23], [118, 26], [64, 26]], metal(c, 23, 26, '#2e3033')); hl(c, 64, 24, 117);
      c.strokeStyle = '#555'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(46, 25); c.lineTo(50, 33); c.stroke(); c.fillStyle = '#777'; c.beginPath(); c.arc(50, 34, 2, 0, TAU); c.fill(); // Kammerstängel
      P(c, [[80, 26], [84, 26], [84, 32], [80, 32]], '#3a3c40'); guard(c, 40, 32, 10, 6);
      P(c, [[115, 20], [117, 20], [117, 23], [115, 23]], '#333');
    },
    messer(c) {
      P(c, [[14, 27], [46, 25], [48, 27], [48, 33], [46, 35], [14, 33], [10, 30]], '#1a1a1a');
      c.fillStyle = '#c0c0c0'; for (const x of [22, 32, 42]) { c.beginPath(); c.arc(x, 30, 1.3, 0, TAU); c.fill(); }
      c.fillStyle = metal(c, 24, 36, '#c9ced4'); c.beginPath(); c.moveTo(48, 25); c.lineTo(104, 26); c.quadraticCurveTo(112, 28, 110, 30); c.quadraticCurveTo(92, 36, 48, 35); c.fill();
      hl(c, 50, 26, 100);
    },
    baseball(c) {
      const g = c.createLinearGradient(0, 18, 0, 42); g.addColorStop(0, '#e0b783'); g.addColorStop(0.5, '#c18b4f'); g.addColorStop(1, '#7a5228'); c.fillStyle = g;
      c.beginPath(); c.moveTo(8, 28); c.lineTo(40, 28.5); c.quadraticCurveTo(70, 23, 108, 22); c.quadraticCurveTo(116, 23, 116, 30); c.quadraticCurveTo(116, 37, 108, 38); c.quadraticCurveTo(70, 37, 40, 31.5); c.lineTo(8, 32); c.closePath(); c.fill();
      c.fillStyle = '#222'; c.fillRect(8, 27.5, 22, 5); c.strokeStyle = '#444'; for (let x = 10; x < 30; x += 3) { c.beginPath(); c.moveTo(x, 27.5); c.lineTo(x + 2, 32.5); c.stroke(); }
      c.fillStyle = '#c18b4f'; c.beginPath(); c.ellipse(7, 30, 2.5, 4, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(120,0,0,0.6)'; c.beginPath(); c.ellipse(100, 28, 8, 4, 0.2, 0, TAU); c.fill();
    },
    brechstange(c) {
      c.strokeStyle = metal(c, 24, 36, '#5a1e1e'); c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(10, 34); c.quadraticCurveTo(6, 22, 14, 20); c.stroke(); c.beginPath(); c.moveTo(10, 34); c.lineTo(108, 30); c.quadraticCurveTo(114, 29, 116, 24); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(14, 32); c.lineTo(106, 28.5); c.stroke(); c.lineCap = 'butt';
    },
    machete(c) {
      P(c, [[6, 27], [36, 26], [38, 34], [6, 35], [3, 31]], '#2b1a10'); c.fillStyle = '#ccc'; c.beginPath(); c.arc(14, 30.5, 1.2, 0, TAU); c.arc(28, 30.5, 1.2, 0, TAU); c.fill();
      c.fillStyle = metal(c, 20, 38, '#9ea5ab'); c.beginPath(); c.moveTo(38, 25); c.lineTo(100, 22); c.quadraticCurveTo(116, 22, 116, 28); c.quadraticCurveTo(110, 36, 38, 35); c.closePath(); c.fill();
      hl(c, 40, 26, 104); c.fillStyle = 'rgba(110,60,20,0.35)'; c.beginPath(); c.ellipse(70, 30, 12, 3, 0, 0, TAU); c.fill();
    },
    axt(c) {
      const g = c.createLinearGradient(0, 26, 0, 36); g.addColorStop(0, '#d9b07a'); g.addColorStop(1, '#8a5f30'); c.fillStyle = g; c.fillRect(6, 27, 92, 6);
      P(c, [[86, 14], [100, 14], [100, 30], [116, 40], [112, 50], [100, 36], [86, 36]], '#b01e1e');
      P(c, [[100, 30], [116, 40], [112, 50], [100, 36]], metal(c, 30, 50, '#b8bcc0'));
      P(c, [[86, 14], [92, 8], [100, 10], [100, 14]], '#9c1a1a'); hl(c, 8, 28, 96);
    },
  };
  function food(c, id) {
    const can = (label, col, stripe) => {
      const g = c.createLinearGradient(20, 0, 44, 0); g.addColorStop(0, '#777'); g.addColorStop(0.4, '#ddd'); g.addColorStop(1, '#666');
      c.fillStyle = g; c.beginPath(); c.roundRect(18, 14, 28, 38, 3); c.fill();
      const l = c.createLinearGradient(18, 0, 46, 0); l.addColorStop(0, shade(col, -0.4)); l.addColorStop(0.4, col); l.addColorStop(1, shade(col, -0.5)); c.fillStyle = l; c.fillRect(18, 20, 28, 26);
      if (stripe) { c.fillStyle = stripe; c.fillRect(18, 28, 28, 6); }
      c.fillStyle = '#fff'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.fillText(label, 32, 41);
      c.fillStyle = '#aaa'; c.beginPath(); c.ellipse(32, 14, 14, 3, 0, 0, TAU); c.fill(); c.strokeStyle = '#888'; c.stroke();
    };
    const bottle = (col, cap, label, h = 44) => {
      const g = c.createLinearGradient(22, 0, 42, 0); g.addColorStop(0, shade(col, -0.3)); g.addColorStop(0.35, shade(col, 0.4)); g.addColorStop(1, shade(col, -0.4)); c.fillStyle = g;
      c.beginPath(); c.moveTo(28, 6); c.lineTo(36, 6); c.lineTo(36, 14); c.quadraticCurveTo(43, 16, 43, 24); c.lineTo(43, 6 + h); c.quadraticCurveTo(32, 8 + h, 21, 6 + h); c.lineTo(21, 24); c.quadraticCurveTo(21, 16, 28, 14); c.fill();
      c.fillStyle = cap; c.fillRect(27, 3, 10, 5); if (label) { c.fillStyle = label; c.fillRect(21, 26, 22, 14); }
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(24, 18, 2, 30);
    };
    const pack = (col, txt, col2) => { const g = c.createLinearGradient(0, 10, 0, 54); g.addColorStop(0, shade(col, 0.2)); g.addColorStop(1, shade(col, -0.35)); c.fillStyle = g; c.beginPath(); c.moveTo(14, 12); c.lineTo(50, 10); c.lineTo(52, 54); c.lineTo(12, 54); c.fill(); c.fillStyle = col2 || '#fff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText(txt, 32, 36); };
    switch (id) {
      case 'kartoffel': c.fillStyle = '#b08a4a'; c.beginPath(); c.ellipse(32, 34, 17, 12, 0.3, 0, TAU); c.fill(); c.fillStyle = '#7a5a2a'; for (const [x, y] of [[26, 30], [36, 36], [30, 40]]) { c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill(); } break;
      case 'karotte': c.fillStyle = '#e8701a'; c.beginPath(); c.moveTo(18, 22); c.lineTo(28, 18); c.lineTo(50, 50); c.fill(); c.fillStyle = '#4a8a2a'; c.fillRect(14, 12, 6, 12); c.fillRect(20, 10, 5, 12); break;
      case 'kohl': c.fillStyle = '#7aa860'; c.beginPath(); c.arc(32, 34, 17, 0, TAU); c.fill(); c.strokeStyle = '#4a7a3a'; c.lineWidth = 2; c.beginPath(); c.arc(32, 34, 10, 0, TAU); c.stroke(); break;
      case 'tomate': c.fillStyle = '#d32f2f'; c.beginPath(); c.arc(32, 35, 15, 0, TAU); c.fill(); c.fillStyle = '#4a8a2a'; c.fillRect(28, 18, 8, 5); break;
      case 'ei': c.fillStyle = '#f4ecd8'; c.beginPath(); c.ellipse(32, 34, 12, 16, 0, 0, TAU); c.fill(); c.strokeStyle = '#c8b898'; c.lineWidth = 1.5; c.stroke(); break;
      case 'suppe': can('SUPPE', '#c0392b', '#f1c40f'); break;
      case 'ravioli': can('RAVIOLI', '#d35400', '#27ae60'); break;
      case 'eintopf': can('ERBSEN', '#2e7d32', '#ffe082'); break;
      case 'thunfisch': c.save(); c.translate(0, 14); c.scale(1, 0.6); can('THUN', '#1565c0', '#fff'); c.restore(); break;
      case 'hundefutter': can('WAU', '#6d4c41', '#ffca28'); break;
      case 'chips': pack('#e53935', 'CHIPS', '#ffeb3b'); break;
      case 'knaecke': pack('#d7a86e', 'KNÄCKE', '#5d4037'); break;
      case 'schoko': c.fillStyle = '#5d2e0c'; c.beginPath(); c.roundRect(8, 24, 48, 16, 3); c.fill(); c.fillStyle = '#7b1fa2'; c.fillRect(20, 24, 26, 16); c.fillStyle = '#fff'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.fillText('SCHOKO', 33, 35); break;
      case 'apfel': { const g = c.createRadialGradient(26, 28, 3, 32, 34, 18); g.addColorStop(0, '#ff8a80'); g.addColorStop(1, '#a31515'); c.fillStyle = g; c.beginPath(); c.arc(32, 35, 16, 0, TAU); c.fill(); c.strokeStyle = '#4e342e'; c.lineWidth = 2; c.beginPath(); c.moveTo(32, 20); c.lineTo(34, 13); c.stroke(); c.fillStyle = '#558b2f'; c.beginPath(); c.ellipse(39, 15, 6, 3, -0.4, 0, TAU); c.fill(); break; }
      case 'brot': { const g = c.createLinearGradient(0, 20, 0, 48); g.addColorStop(0, '#d9a066'); g.addColorStop(1, '#7a4a1e'); c.fillStyle = g; c.beginPath(); c.ellipse(32, 36, 24, 13, 0, 0, TAU); c.fill(); c.strokeStyle = '#5d3a17'; for (const x of [22, 32, 42]) { c.beginPath(); c.moveTo(x - 3, 28); c.lineTo(x + 3, 42); c.stroke(); } c.fillStyle = 'rgba(80,120,60,0.6)'; c.beginPath(); c.arc(40, 40, 4, 0, TAU); c.fill(); break; }
      case 'wasser': bottle('#7ec8e3', '#1565c0', 'rgba(21,101,192,0.7)'); break;
      case 'dreckwasser': bottle('#8d8d5a', '#555', 'rgba(80,80,40,0.6)'); break;
      case 'cola': { const g = c.createLinearGradient(20, 0, 44, 0); g.addColorStop(0, '#7f0000'); g.addColorStop(0.4, '#e53935'); g.addColorStop(1, '#6d0000'); c.fillStyle = g; c.beginPath(); c.roundRect(20, 12, 24, 42, 4); c.fill(); c.fillStyle = '#fff'; c.font = 'italic bold 8px serif'; c.textAlign = 'center'; c.fillText('Cola', 32, 36); c.fillStyle = '#bbb'; c.fillRect(22, 11, 20, 3); break; }
      case 'energy': { const g = c.createLinearGradient(22, 0, 42, 0); g.addColorStop(0, '#1b5e20'); g.addColorStop(0.4, '#76ff03'); g.addColorStop(1, '#1b5e20'); c.fillStyle = g; c.beginPath(); c.roundRect(22, 8, 20, 48, 3); c.fill(); c.fillStyle = '#111'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('⚡', 32, 36); c.fillStyle = '#bbb'; c.fillRect(23, 7, 18, 3); break; }
      case 'bier': bottle('#5d3a0f', '#c9a227', '#f5f5dc'); c.fillStyle = '#5d3a0f'; c.font = 'bold 6px serif'; c.textAlign = 'center'; c.fillText('ALT', 32, 36); break;
      case 'saft': pack('#fbc02d', 'SAFT', '#2e7d32'); break;
    }
  }
  function other(c, id) {
    const box = (col, txt, tcol = '#fff') => { const g = c.createLinearGradient(0, 14, 0, 52); g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, shade(col, -0.4)); c.fillStyle = g; c.beginPath(); c.roundRect(10, 16, 44, 34, 4); c.fill(); c.fillStyle = tcol; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText(txt, 32, 38); };
    const bag = (col, big, straps) => {
      const g = c.createLinearGradient(14, 0, 50, 0); g.addColorStop(0, shade(col, -0.4)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.5));
      c.fillStyle = g; c.beginPath(); c.roundRect(14 - big, 12 - big, 36 + big * 2, 44 + big, 10); c.fill();
      c.fillStyle = shade(col, -0.25); c.beginPath(); c.roundRect(18 - big / 2, 30, 28 + big, 20, 5); c.fill();
      c.strokeStyle = shade(col, -0.6); c.lineWidth = 2; c.beginPath(); c.arc(32, 12 - big, 6, Math.PI, 0); c.stroke();
      if (straps) { c.fillStyle = '#222'; c.fillRect(20, 20, 4, 30); c.fillRect(40, 20, 4, 30); }
      c.fillStyle = '#999'; c.fillRect(24, 32, 16, 2);
    };
    switch (id) {
      case '9mm': case '357': case '556': case '762': case '8mm': case '12g': case '45acp': case '50ae': case '57': case '762n': case '338': case '50bmg': {
        const shot = id === '12g'; const long = ['556', '762', '8mm', '762n', '338', '50bmg', '57'].includes(id);
        for (let i = 0; i < 4; i++) {
          const x = 14 + i * 10, top = long ? 8 : shot ? 14 : 22;
          if (shot) { c.fillStyle = '#b71c1c'; c.fillRect(x, top, 8, 32); c.fillStyle = '#c9a227'; c.fillRect(x, top + 32, 8, 8); }
          else { const g = c.createLinearGradient(x, 0, x + 8, 0); g.addColorStop(0, '#8a6d1a'); g.addColorStop(0.5, '#f0d060'); g.addColorStop(1, '#7a5d10'); c.fillStyle = g; c.fillRect(x, top + 10, 8, 46 - top - 4); c.fillStyle = id === '357' ? '#9e9e9e' : '#b8733a'; c.beginPath(); c.moveTo(x, top + 10); c.quadraticCurveTo(x + 4, top - (long ? 6 : 2), x + 8, top + 10); c.fill(); }
        }
        c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText({ '9mm': '9mm', '357': '.357', '556': '5.56', '762': '7.62', '8mm': '8x57', '12g': '12/70', '45acp': '.45', '50ae': '.50AE', '57': '5.7', '762n': '7.62N', '338': '.338', '50bmg': '.50BMG' }[id], 32, 61); break;
      }
      case 'rakete': { c.fillStyle = '#4b5320'; c.fillRect(10, 26, 30, 12); c.fillStyle = '#3a4018'; c.beginPath(); c.moveTo(40, 22); c.lineTo(56, 32); c.lineTo(40, 42); c.fill(); c.fillStyle = '#6a6a5a'; c.fillRect(4, 28, 8, 8); c.fillStyle = '#222'; for (const y of [22, 38]) c.fillRect(2, y, 8, 4); break;
      }
      case 'verband': c.fillStyle = '#f5f5f0'; c.beginPath(); c.arc(32, 32, 18, 0, TAU); c.fill(); c.fillStyle = '#ddd'; c.beginPath(); c.arc(32, 32, 7, 0, TAU); c.fill(); c.strokeStyle = '#ccc'; c.beginPath(); c.arc(32, 32, 13, 0, TAU); c.stroke(); c.fillStyle = '#f5f5f0'; c.fillRect(32, 46, 22, 6); break;
      case 'medkit': box('#c62828', ''); c.fillStyle = '#fff'; c.fillRect(28, 22, 8, 22); c.fillRect(21, 29, 22, 8); c.fillStyle = '#333'; c.fillRect(26, 12, 12, 5); break;
      case 'schmerz': box('#eceff1', 'IBU', '#1565c0'); break;
      case 'schiene': c.fillStyle = '#90a4ae'; c.fillRect(14, 26, 36, 12); c.fillStyle = '#eceff1'; c.fillRect(22, 24, 5, 16); c.fillRect(37, 24, 5, 16); break;
      case 'antibio': box('#e8f5e9', 'AB', '#2e7d32'); break;
      case 'jod': box('#fff176', 'JOD', '#333'); break;
      case 'radaway': c.fillStyle = 'rgba(255,152,0,0.85)'; c.beginPath(); c.roundRect(18, 8, 28, 40, 6); c.fill(); c.fillStyle = '#333'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillText('☢', 32, 32); c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.moveTo(32, 48); c.lineTo(32, 60); c.stroke(); break;
      case 'kanister': case 'leerkanister': { const col = id === 'kanister' ? '#c62828' : '#6d6d6d'; const g = c.createLinearGradient(10, 0, 54, 0); g.addColorStop(0, shade(col, -0.4)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.5)); c.fillStyle = g; c.beginPath(); c.moveTo(12, 18); c.lineTo(42, 14); c.lineTo(52, 22); c.lineTo(52, 56); c.lineTo(12, 56); c.fill(); c.fillStyle = shade(col, -0.3); c.fillRect(18, 8, 18, 6); c.fillStyle = '#222'; c.fillRect(44, 8, 6, 8); c.strokeStyle = shade(col, -0.5); c.lineWidth = 1.5; c.beginPath(); c.moveTo(14, 22); c.lineTo(50, 54); c.moveTo(50, 24); c.lineTo(14, 54); c.stroke(); break; }
      case 'zigaretten': box('#eeeeee', 'MARL', '#b71c1c'); c.fillStyle = '#b71c1c'; c.beginPath(); c.moveTo(10, 16); c.lineTo(54, 16); c.lineTo(54, 26); c.lineTo(32, 30); c.lineTo(10, 26); c.fill(); break;
      case 'uhr': c.fillStyle = '#5d4037'; c.fillRect(27, 6, 10, 52); { const g = c.createRadialGradient(30, 30, 2, 32, 32, 13); g.addColorStop(0, '#fff8e1'); g.addColorStop(1, '#bfa36a'); c.fillStyle = '#c9a227'; c.beginPath(); c.arc(32, 32, 13, 0, TAU); c.fill(); c.fillStyle = g; c.beginPath(); c.arc(32, 32, 10, 0, TAU); c.fill(); } c.strokeStyle = '#222'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(32, 32); c.lineTo(32, 25); c.moveTo(32, 32); c.lineTo(37, 34); c.stroke(); break;
      case 'schmuck': c.strokeStyle = '#d4af37'; c.lineWidth = 2.5; c.setLineDash([3, 1.5]); c.beginPath(); c.ellipse(32, 26, 18, 14, 0, 0.2, Math.PI - 0.2); c.stroke(); c.setLineDash([]); c.fillStyle = '#d4af37'; c.beginPath(); c.arc(32, 44, 5, 0, TAU); c.fill(); c.fillStyle = '#e53935'; c.beginPath(); c.arc(32, 44, 2.5, 0, TAU); c.fill(); break;
      case 'handy': c.fillStyle = '#212121'; c.beginPath(); c.roundRect(20, 8, 24, 48, 4); c.fill(); { const g = c.createLinearGradient(22, 12, 42, 50); g.addColorStop(0, '#37474f'); g.addColorStop(1, '#0d1418'); c.fillStyle = g; c.fillRect(22, 13, 20, 36); } c.strokeStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.moveTo(24, 40); c.lineTo(38, 16); c.stroke(); break;
      case 'werkzeug': { const g = c.createLinearGradient(0, 22, 0, 52); g.addColorStop(0, '#e53935'); g.addColorStop(1, '#7f0000'); c.fillStyle = g; c.fillRect(8, 24, 48, 28); c.fillStyle = '#8e0000'; c.fillRect(8, 24, 48, 6); c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.moveTo(22, 24); c.lineTo(22, 16); c.lineTo(42, 16); c.lineTo(42, 24); c.stroke(); c.fillStyle = '#ccc'; c.fillRect(30, 30, 4, 4); break; }
      case 'klebeband': c.fillStyle = '#9e9e9e'; c.beginPath(); c.arc(32, 32, 20, 0, TAU); c.fill(); c.fillStyle = '#c8a96e'; c.beginPath(); c.arc(32, 32, 10, 0, TAU); c.fill(); c.fillStyle = '#1b1b1b'; c.beginPath(); c.arc(32, 32, 7, 0, TAU); c.fill(); c.fillStyle = '#9e9e9e'; c.fillRect(32, 48, 20, 5); break;
      case 'boeller': c.fillStyle = '#c62828'; c.fillRect(20, 18, 24, 34); c.fillStyle = '#fbc02d'; c.fillRect(20, 26, 24, 5); c.fillRect(20, 40, 24, 5); c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(32, 18); c.quadraticCurveTo(38, 10, 44, 8); c.stroke(); c.fillStyle = '#ff9800'; c.beginPath(); c.arc(45, 7, 3, 0, 7); c.fill(); break;
      case 'fleisch': c.fillStyle = '#8d3a22'; c.beginPath(); c.ellipse(30, 34, 18, 13, -0.4, 0, 7); c.fill(); c.fillStyle = '#c96a4a'; c.beginPath(); c.ellipse(28, 33, 11, 7, -0.4, 0, 7); c.fill(); c.fillStyle = '#eee'; c.fillRect(44, 20, 12, 5); break;
      case 'saat_kartoffel': case 'saat_karotte': case 'saat_kohl': case 'saat_tomate': { c.fillStyle = '#c8a86a'; c.beginPath(); c.roundRect(14, 12, 36, 42, 4); c.fill(); c.fillStyle = '#f4ecd8'; c.fillRect(18, 18, 28, 20); c.fillStyle = { saat_kartoffel: '#b08a4a', saat_karotte: '#e8701a', saat_kohl: '#7aa860', saat_tomate: '#d32f2f' }[id]; c.beginPath(); c.arc(32, 28, 7, 0, TAU); c.fill(); c.fillStyle = '#5a4a2a'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('SAAT', 32, 48); break; }
      case 'verdorben': c.fillStyle = '#5a6a3a'; c.beginPath(); c.ellipse(32, 36, 18, 12, 0, 0, TAU); c.fill(); c.fillStyle = '#8a9a4a'; for (const [x, y] of [[26, 32], [38, 38], [32, 28]]) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); } break;
      case 'fell': c.fillStyle = '#7a5a3a'; c.beginPath(); c.ellipse(32, 34, 22, 15, 0, 0, 7); c.fill(); c.fillStyle = '#5a3e26'; for (let i = 0; i < 5; i++) c.fillRect(16 + i * 7, 26 + (i % 2) * 6, 4, 10); break;
      case 'akte': c.fillStyle = '#c8a86a'; c.fillRect(12, 14, 40, 40); c.fillStyle = '#e8d8b0'; c.fillRect(16, 18, 32, 32); c.fillStyle = '#b71c1c'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('GEHEIM', 32, 32); c.fillStyle = '#555'; c.fillRect(20, 38, 24, 2); c.fillRect(20, 43, 18, 2); break;
      case 'reifen': c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(32, 32, 24, 0, TAU); c.fill(); c.fillStyle = '#9e9e9e'; c.beginPath(); c.arc(32, 32, 12, 0, TAU); c.fill(); c.fillStyle = '#424242'; c.beginPath(); c.arc(32, 32, 5, 0, TAU); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(32 + Math.cos(a) * 18, 32 + Math.sin(a) * 18); c.lineTo(32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24); c.stroke(); } break;
      case 'motoroel': c.fillStyle = '#f9a825'; c.beginPath(); c.roundRect(16, 18, 30, 38, 4); c.fill(); c.fillStyle = '#212121'; c.fillRect(38, 10, 8, 10); c.fillRect(20, 30, 22, 14); c.fillStyle = '#f9a825'; c.font = 'bold 8px sans-serif'; c.fillText('ÖL', 24, 41); break;
      case 'rohfleisch': c.fillStyle = '#b0413e'; c.beginPath(); c.ellipse(30, 34, 18, 13, -0.4, 0, 7); c.fill(); c.fillStyle = '#e57373'; c.beginPath(); c.ellipse(28, 33, 11, 7, -0.4, 0, 7); c.fill(); c.fillStyle = '#f5f5f5'; c.fillRect(44, 20, 12, 5); break;
      case 'bratkartoffel': c.fillStyle = '#5d4037'; c.beginPath(); c.ellipse(32, 40, 24, 9, 0, 0, 7); c.fill(); c.fillStyle = '#d4a017'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(16 + (i % 4) * 10, 32 + (i > 3 ? 6 : 0), 6, 4, i, 0, 7); c.fill(); } break;
      case 'kofferradio': c.fillStyle = '#37474f'; c.fillRect(8, 22, 48, 30); c.fillStyle = '#90a4ae'; c.beginPath(); c.arc(22, 37, 10, 0, 7); c.fill(); c.fillStyle = '#263238'; c.beginPath(); c.arc(22, 37, 6, 0, 7); c.fill(); c.fillStyle = '#ffd54f'; c.fillRect(36, 28, 16, 6); c.fillStyle = '#b0bec5'; c.fillRect(38, 40, 4, 8); c.fillRect(46, 40, 4, 8); c.fillStyle = '#212121'; c.fillRect(14, 14, 36, 4); c.fillRect(14, 14, 3, 9); c.fillRect(47, 14, 3, 9); break;
      case 'putzzeug': c.fillStyle = '#4b5320'; c.fillRect(8, 26, 48, 24); c.fillStyle = '#3a3f22'; c.fillRect(8, 22, 48, 6); c.fillStyle = '#c9a227'; c.fillRect(14, 32, 30, 3); c.fillStyle = '#9e9e9e'; c.fillRect(14, 40, 36, 2); c.fillStyle = '#eeeeee'; c.fillRect(46, 32, 6, 12); break;
      case 'bretter': c.fillStyle = '#8d6e4a'; for (let i = 0; i < 3; i++) { c.fillRect(8, 16 + i * 12, 48, 9); } c.fillStyle = '#5d4630'; for (let i = 0; i < 3; i++) c.fillRect(8, 23 + i * 12, 48, 2); break;
      case 'bp_solar': case 'bp_turret': case 'bp_efence': c.fillStyle = '#1e4a8a'; c.fillRect(8, 12, 48, 40); c.strokeStyle = '#bbdefb'; c.lineWidth = 0.6; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(8 + i * 6, 12); c.lineTo(8 + i * 6, 52); c.stroke(); c.beginPath(); c.moveTo(8, 12 + i * 5); c.lineTo(56, 12 + i * 5); c.stroke(); } c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); if (id === 'bp_solar') { c.rect(16, 22, 32, 16); c.moveTo(16, 30); c.lineTo(48, 30); c.moveTo(32, 22); c.lineTo(32, 38); } else if (id === 'bp_turret') { c.rect(24, 30, 16, 14); c.moveTo(32, 30); c.lineTo(48, 20); } else { for (let i = 0; i < 4; i++) { c.moveTo(14 + i * 12, 20); c.lineTo(14 + i * 12, 46); } c.moveTo(12, 26); c.lineTo(52, 26); c.moveTo(12, 38); c.lineTo(52, 38); } c.stroke(); break;
      case 'goldplatte': { const g = c.createRadialGradient(28, 28, 2, 32, 32, 26); g.addColorStop(0, '#fff59d'); g.addColorStop(0.6, '#d4a017'); g.addColorStop(1, '#8a6a10'); c.fillStyle = g; c.beginPath(); c.arc(32, 32, 24, 0, TAU); c.fill(); c.strokeStyle = 'rgba(90,60,0,0.4)'; c.lineWidth = 0.8; for (let r = 10; r < 23; r += 3) { c.beginPath(); c.arc(32, 32, r, 0, TAU); c.stroke(); } c.fillStyle = '#b71c1c'; c.beginPath(); c.arc(32, 32, 7, 0, TAU); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(32, 32, 1.5, 0, TAU); c.fill(); break; }
      case 'medkoffer': c.fillStyle = '#f5f5f5'; c.beginPath(); c.roundRect(8, 18, 48, 34, 4); c.fill(); c.fillStyle = '#ffd600'; c.fillRect(8, 18, 48, 6); c.fillStyle = '#c62828'; c.fillRect(28, 28, 8, 20); c.fillRect(22, 34, 20, 8); c.fillStyle = '#424242'; c.fillRect(24, 12, 16, 6); break;
      case 'keycard': c.fillStyle = '#eceff1'; c.beginPath(); c.roundRect(10, 18, 44, 28, 4); c.fill(); c.fillStyle = '#1565c0'; c.fillRect(10, 22, 44, 6); c.fillStyle = '#c9a227'; c.fillRect(16, 32, 10, 8); c.fillStyle = '#b71c1c'; c.font = 'bold 7px sans-serif'; c.fillText('LABOR', 30, 44); break;
      case 'batterie': for (let i = 0; i < 3; i++) { const x = 14 + i * 13; const g = c.createLinearGradient(x, 0, x + 10, 0); g.addColorStop(0, '#222'); g.addColorStop(0.5, '#555'); g.addColorStop(1, '#111'); c.fillStyle = g; c.fillRect(x, 16, 10, 36); c.fillStyle = '#c9a227'; c.fillRect(x, 16, 10, 10); c.fillStyle = '#bbb'; c.fillRect(x + 3, 13, 4, 3); } break;
      case 'turnbeutel': c.fillStyle = '#1565c0'; c.beginPath(); c.moveTo(14, 14); c.lineTo(50, 14); c.lineTo(52, 56); c.lineTo(12, 56); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(14, 14); c.lineTo(32, 6); c.lineTo(50, 14); c.stroke(); break;
      case 'schulrucksack': bag('#7b1fa2', 0, false); break;
      case 'wanderrucksack': bag('#2e7d32', 3, true); break;
      case 'schlafsack': c.fillStyle = '#2e5a7a'; c.beginPath(); c.roundRect(8, 22, 48, 24, 11); c.fill(); c.fillStyle = '#1e3a52'; c.beginPath(); c.arc(44, 34, 10, 0, 7); c.fill(); c.fillStyle = '#3a7aa0'; c.beginPath(); c.arc(44, 34, 6, 0, 7); c.fill(); c.fillStyle = '#c9a227'; c.fillRect(12, 32, 22, 2); break;
      case 'militaerrucksack': bag('#556b2f', 6, true); c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 12; i++) c.fillRect(10 + (i * 7) % 44, 10 + (i * 13) % 44, 6, 4); break;
      case 'weste': case 'bwweste': case 'lederjacke': case 'motorrad': case 'feuerwehr': case 'abc': case 'sek': case 'exo': { const col = ITEMS[id].col || '#263238'; const g = c.createLinearGradient(10, 0, 54, 0); g.addColorStop(0, shade(col, -0.4)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.4)); c.fillStyle = g; c.beginPath(); c.moveTo(14, 8); c.lineTo(24, 8); c.quadraticCurveTo(32, 16, 40, 8); c.lineTo(50, 8); c.lineTo(54, 56); c.lineTo(10, 56); c.fill(); c.fillStyle = shade(col, -0.25); for (let i = 0; i < 3; i++) c.fillRect(16 + i * 11, 36, 9, 14); if (ITEMS[id].label) { c.fillStyle = '#fff'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.fillText(ITEMS[id].label, 32, 30); } if (ITEMS[id].helmet) { c.fillStyle = shade(col, 0.15); c.beginPath(); c.arc(32, 9, 8, Math.PI, 0); c.fill(); } if (id === 'exo') { c.strokeStyle = '#9aa0a6'; c.lineWidth = 1.5; c.strokeRect(18, 20, 28, 12); c.fillStyle = '#e8c21a'; c.fillRect(30, 22, 4, 8); } break; }
    }
  }
  const BB = { glock: [18, 14, 96, 58], p99: [18, 14, 94, 58], revolver: [14, 13, 106, 58], messer: [8, 22, 112, 38], baseball: [4, 20, 118, 40], brechstange: [4, 16, 118, 38], machete: [2, 20, 118, 38], axt: [4, 6, 118, 52], mp5: [2, 10, 114, 60], shotgun: [0, 16, 120, 42], g36: [0, 4, 120, 58], ak: [0, 14, 118, 60], k98: [0, 14, 120, 44], minigun: [0, 2, 122, 60], rpg: [0, 16, 122, 54] };
  function cloth(c, d) { const col = d.col, dk = shade(col, -45); c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.2;
    const poly = (pts) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.fill(); c.stroke(); };
    if (d.slot === 'shirt' || d.slot === 'jacket') { poly([[20, 10], [26, 14], [38, 14], [44, 10], [58, 20], [52, 30], [46, 26], [46, 56], [18, 56], [18, 26], [12, 30], [6, 20]]); if (d.slot === 'jacket') { c.fillStyle = dk; c.fillRect(31, 14, 2, 42); c.fillRect(22, 40, 8, 6); c.fillRect(34, 40, 8, 6); } if (d.n.startsWith('Karo')) { c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 5; i++) { c.fillRect(18, 22 + i * 7, 28, 2); c.fillRect(20 + i * 6, 16, 2, 40); } } if (d.n.startsWith('Band')) { c.fillStyle = '#e04a20'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('TOXIC', 32, 38); } }
    else if (d.slot === 'pants') { poly([[18, 8], [46, 8], [50, 58], [36, 58], [32, 24], [28, 58], [14, 58]]); c.fillStyle = dk; c.fillRect(18, 8, 28, 4); if (d.slots) { c.fillRect(14, 34, 8, 9); c.fillRect(42, 34, 8, 9); } }
    else if (d.slot === 'shoes') { for (const o of [0, 26]) { c.fillStyle = col; c.beginPath(); c.moveTo(6 + o, 18); c.lineTo(18 + o, 18); c.lineTo(20 + o, 40); c.lineTo(30 + o, 46); c.lineTo(30 + o, 54); c.lineTo(6 + o, 54); c.closePath(); c.fill(); c.stroke(); c.fillStyle = dk; c.fillRect(6 + o, 50, 24, 4); } }
    else { for (const o of [0, 28]) { c.fillStyle = col; c.beginPath(); c.roundRect(8 + o, 24, 20, 30, 5); c.fill(); c.stroke(); for (let i = 0; i < 4; i++) c.fillRect(9 + o + i * 5, 10 + (i === 0 ? 10 : 0), 4, 16); c.fillStyle = dk; c.fillRect(8 + o, 48, 20, 6); } }
  }
  function draw(c, id, s) {
    const d = ITEMS[id]; c.save();
    if (d.cat === 'weapon') { const wid = W[id] ? id : d.base; const bb = BB[id] || BB[wid] || [0, 0, 120, 60]; const bw = bb[2] - bb[0], bh = bb[3] - bb[1]; const k = Math.min(s * 0.94 / bw, s * 0.94 / bh); c.translate(s / 2, s / 2); c.scale(k, k); c.translate(-(bb[0] + bw / 2), -(bb[1] + bh / 2)); W[wid](c); if (d.tint && !W[id]) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.45; c.fillStyle = d.tint; c.fillRect(bb[0], bb[1], bw, bh); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } }
    else { c.scale(s / 64, s / 64); if (XICON[id]) XICON[id](c); else if (d.cat === 'food' || d.cat === 'drink') food(c, id); else if (d.cat === 'cloth') cloth(c, d); else if (XICON[id]) XICON[id](c); else other(c, id); }
    c.restore();
  }
  function get(id, s = 64) {
    const k = id + '@' + s; if (cache.has(k)) return cache.get(k);
    const cv = makeCanvas(s, s); const c = cv.getContext('2d'); draw(c, id, s); cache.set(k, cv); return cv;
  }
  function url(id) { const k = id + '#url'; if (!cache.has(k)) cache.set(k, get(id, 96).toDataURL()); return cache.get(k); }
  // Draufsicht-Zeichnung der gehaltenen Waffe (x nach vorne)
  function held(c, id) {
    const d = ITEMS[id]; if (!d || !d.w) return;
    const LEN = { glock: 14, p99: 14, revolver: 16, mp5: 22, shotgun: 30, g36: 30, ak: 30, k98: 36, messer: 12, baseball: 24, brechstange: 24, machete: 22, axt: 24, minigun: 34, rpg: 38 }; const len = (LEN[id] || LEN[d.base] || 16) * (d.sc || 1);
    if (d.w.type === 'gun') {
      c.fillStyle = '#1d1e20'; c.fillRect(4, -2, len, 4);
      c.fillStyle = id === 'k98' || id === 'shotgun' || id === 'ak' ? '#6b4020' : '#2a2c2f'; c.fillRect(0, -2.5, len * 0.45, 5);
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(4, -1.5, len, 1);
    } else {
      const col = d.tint || { messer: '#cfd4d8', baseball: '#c9955c', brechstange: '#6b2020', machete: '#a8afb5', axt: '#8a5f30' }[d.base || id] || '#999';
      c.fillStyle = col; c.fillRect(2, -1.5, len, 3);
      if (id === 'axt') { c.fillStyle = '#b01e1e'; c.fillRect(len - 4, -6, 6, 12); c.fillStyle = '#ccc'; c.fillRect(len - 2, 2, 4, 5); }
      if (id === 'messer' || id === 'machete') { c.fillStyle = '#222'; c.fillRect(0, -2, 6, 4); }
    }
  }
  return { get, url, held, draw };
})();
