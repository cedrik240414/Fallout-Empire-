# Fallout Empire

Ein 3D-Endzeit-Überlebensspiel, das in Ratingen spielt (HTML5 + three.js, ohne Build-Schritt).
`python3 -m http.server` starten und http://localhost:8000 aufrufen.

**Steuerung:** WASD laufen · Maus zielen/schießen · Mausrad zoomen · E interagieren (halten = durchsuchen) · F Auto ein-/aussteigen ·
R nachladen · Q Waffe wechseln · 1–5 Schnellleiste · Tab Inventar · M Karte · L Taschenlampe · H Hupe · Shift sprinten.
Auf Tablets erscheinen zwei Sticks, Aktionsknöpfe und ein großer FEUER-Knopf (mit Zielhilfe auf den nächsten sichtbaren Zombie).

Struktur: `js/lib/three.min.js` (three.js r128, MIT-Lizenz), `js/render3d.js` (3D-Grafik: Gebäude, Bäume, Figuren, Autos, Licht, Schatten),
`js/geo.js` (Kartendaten Ratingen), `js/world.js` (Weltgenerierung, Bodentexturen), `js/items.js` (Gegenstände, Beute, Icons),
`js/entities.js` (Zombie-Typen), `js/interior.js` (Innenräume), `js/game.js` (Spiellogik), `js/ui.js` (Oberfläche), `js/audio.js` (Sound).
