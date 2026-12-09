# Ödland Ratingen

Ein Endzeit-Überlebensspiel in der Draufsicht, das in Ratingen spielt (HTML5 Canvas, ohne Abhängigkeiten).
`index.html` im Browser öffnen, oder `python3 -m http.server` starten und http://localhost:8000 aufrufen.

**Steuerung:** WASD laufen · Maus zielen/schießen · E interagieren (halten = durchsuchen) · F Auto ein-/aussteigen ·
R nachladen · Q Waffe wechseln · 1–5 Schnellleiste · Tab Inventar · M Karte · L Taschenlampe · H Hupe · Shift sprinten.
Auf Tablets erscheinen virtuelle Sticks und Buttons.

Struktur: `js/geo.js` (Kartendaten Ratingen), `js/world.js` (Weltgenerierung, Boden-Rendering), `js/items.js` (Gegenstände, Beute, Icons),
`js/entities.js` (Figuren, Zombies, Autos), `js/interior.js` (Innenräume), `js/game.js` (Spiellogik), `js/ui.js` (Oberfläche), `js/audio.js` (Sound).
