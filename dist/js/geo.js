// ===== Geodaten Ratingen (aus Kartenausschnitt nachgezeichnet, Koordinaten in Bild-Pixeln) =====
// Bild 2000x1390 px ≈ 5,8 x 4 km. Weltmaßstab: 1 Bildpixel = GEO.S Weltpixel.
'use strict';
const GEO = (() => {
  const S = 30; const PS = 3.4; // POI-Größenfaktor
  const sc = pts => pts.map(([x, y]) => [x * S, y * S]);
  const W = 2000 * S, H = 1390 * S;

  // Roter Kreis = Spielwelt-Grenze, Gelber Kreis = begehbare Zone. Dazwischen: radioaktive Sperrzone.
  const red = sc([[20, 330], [60, 240], [130, 170], [250, 120], [450, 85], [650, 66], [850, 62], [1100, 60], [1400, 80], [1550, 130], [1700, 190], [1850, 280], [1940, 380], [1975, 500], [1970, 700], [1950, 900], [1930, 1050], [1900, 1180], [1820, 1260], [1650, 1320], [1400, 1335], [1100, 1300], [900, 1290], [700, 1290], [500, 1270], [300, 1240], [100, 1180], [30, 1080], [10, 900], [10, 600]]);
  const yellow = sc([[260, 245], [700, 238], [1100, 236], [1400, 255], [1600, 285], [1700, 320], [1790, 430], [1845, 580], [1860, 750], [1835, 900], [1805, 1050], [1795, 1145], [1700, 1205], [1600, 1212], [1000, 1210], [600, 1150], [300, 1110], [140, 1030], [108, 940], [92, 700], [82, 500], [125, 330], [180, 275]]);

  // Straßen: type 0=Autobahn 1=Hauptstraße 2=Straße 3=Bahn
  const roads = [
    { n: 'A44', t: 0, p: [[2000, 1372], [1700, 1312], [1420, 1272], [1250, 1236], [1100, 1182], [900, 1102], [700, 1012], [560, 932], [455, 822], [398, 682], [382, 540], [402, 420], [452, 320], [520, 228], [565, 150], [600, 60], [618, -10]] },
    { n: 'A52', t: 0, p: [[-10, 360], [120, 368], [250, 370], [360, 345], [470, 290], [560, 232], [700, 150], [840, 80], [950, 28], [1010, -10]] },
    { n: 'Lintorfer Straße', t: 1, p: [[1292, 768], [1285, 660], [1262, 540], [1210, 410], [1150, 300], [1100, 170], [1070, 60], [1060, -10]] },
    { n: 'Mülheimer Straße', t: 1, p: [[1330, 758], [1440, 712], [1560, 622], [1700, 598], [1820, 582], [2010, 575]] },
    { n: 'Düsseldorfer Straße', t: 1, p: [[1290, 775], [1200, 805], [1100, 842], [960, 898], [820, 950], [680, 985], [560, 935]] },
    { n: 'Westfalenstraße', t: 1, p: [[560, 935], [450, 935], [300, 932], [170, 925], [40, 905], [-10, 900]] },
    { n: 'Kaiserswerther Straße', t: 1, p: [[1290, 765], [1180, 712], [1040, 655], [900, 610], [780, 590], [660, 600], [540, 640], [455, 690]] },
    { n: 'Homberger Straße', t: 1, p: [[1300, 782], [1390, 850], [1470, 900], [1580, 960], [1700, 1010], [1800, 1040], [2000, 1060]] },
    { n: 'Bahnstraße', t: 2, p: [[1300, 785], [1320, 880], [1345, 970], [1370, 1090], [1395, 1240], [1410, 1390]] },
    { n: 'Werdener Straße', t: 2, p: [[1305, 760], [1360, 690], [1420, 600], [1470, 470], [1500, 320], [1540, 150]] },
    { n: 'Berliner Straße', t: 2, p: [[660, 600], [690, 700], [720, 800], [760, 900], [820, 950]] },
    { n: 'Am Sandbach', t: 2, p: [[1040, 655], [1060, 560], [1100, 470], [1180, 430]] },
    { n: 'Volkardeyer Weg', t: 2, p: [[660, 600], [700, 540], [760, 470], [850, 420], [1000, 380], [1210, 410]] },
    { n: 'Rehhecke', t: 2, p: [[780, 590], [760, 470], [700, 360], [620, 300], [560, 232]] },
    { n: 'Rather Kreuzweg', t: 2, p: [[170, 925], [175, 800], [180, 700], [165, 560], [170, 450], [200, 340], [230, 200], [250, 100]] },
    { n: 'Theodor-Heuss-Straße', t: 2, p: [[300, 932], [320, 800], [330, 650], [300, 520], [250, 370]] },
    { n: 'Sohlstättenstraße', t: 2, p: [[1150, 300], [1250, 280], [1380, 260], [1480, 200]] },
    { n: 'Daniel-Goldbach-Straße', t: 2, p: [[1100, 170], [1250, 150], [1400, 140], [1500, 120]] },
    { n: 'Bruchhauser Straße', t: 2, p: [[1440, 712], [1520, 780], [1620, 860], [1700, 1010]] },
    { n: 'Felderhof', t: 2, p: [[1200, 805], [1210, 920], [1230, 1040], [1250, 1236]] },
    { n: 'Talstraße', t: 2, p: [[960, 898], [1000, 1000], [1060, 1100], [1100, 1182]] },
    // Bahnlinien
    { n: 'Westbahn', t: 3, p: [[-10, 896], [200, 884], [450, 792], [700, 722], [950, 642], [1120, 560], [1250, 450], [1350, 330], [1470, 150], [1540, 20]] },
    { n: 'S6 Ratingen Ost', t: 3, p: [[1220, 1400], [1290, 1160], [1352, 970], [1405, 790], [1450, 600], [1490, 420], [1530, 250], [1580, 60]] },
  ];
  roads.forEach(r => r.p = sc(r.p));

  const water = [
    { n: 'Silbersee', p: sc([[440, 470], [482, 443], [540, 458], [562, 520], [542, 582], [492, 602], [446, 612], [420, 560]]) },
    { n: 'Grüner See', p: sc([[620, 498], [682, 484], [722, 520], [702, 560], [682, 602], [642, 632], [614, 590], [632, 540]]) },
    { n: 'Teich Poensgenpark', p: sc([[1600, 645], [1625, 650], [1630, 680], [1605, 690], [1592, 668]]) },
    { n: 'Teich Ost', p: sc([[1258, 1030], [1290, 1028], [1298, 1050], [1265, 1060]]) },
    { n: 'Teich Talstraße', p: sc([[1060, 1072], [1120, 1068], [1125, 1088], [1062, 1092]]) },
    { n: 'Baggersee', p: sc([[520, 20], [640, 15], [650, 60], [530, 75]]) },
  ];
  const creeks = [
    { n: 'Haarbach', p: sc([[860, 760], [868, 820], [880, 870], [900, 940], [940, 1050]]) },
    { n: 'Anger', p: sc([[1500, 300], [1460, 500], [1420, 700], [1380, 900], [1330, 1100], [1300, 1300]]) },
  ];
  // Wälder, Parks, Felder
  const forest = [
    sc([[1470, 330], [1600, 260], [1760, 270], [1900, 400], [1950, 650], [1920, 900], [1880, 1080], [1780, 1160], [1760, 1040], [1720, 960], [1640, 860], [1600, 760], [1660, 700], [1580, 640], [1520, 560], [1480, 450]]),
    sc([[40, 1010], [200, 960], [420, 960], [600, 1000], [800, 1080], [1000, 1170], [1150, 1240], [1050, 1300], [700, 1300], [300, 1260], [60, 1180]]),
    sc([[1500, 90], [1700, 120], [1850, 270], [1700, 230], [1560, 220]]),
  ];
  const parks = [
    { n: 'Erholungspark Volkardey', p: sc([[570, 440], [760, 430], [800, 520], [760, 600], [700, 660], [600, 660], [560, 600], [580, 520]]) },
    { n: 'Poensgenpark', p: sc([[1420, 520], [1540, 500], [1580, 620], [1500, 660], [1430, 620]]) },
    { n: 'Silbersee Ufer', p: sc([[410, 420], [580, 420], [590, 620], [430, 650], [400, 560]]) },
    { n: 'Sportzentrum Ratingen West', p: sc([[520, 270], [640, 268], [650, 330], [530, 340]]) },
  ];
  const fields = [
    sc([[600, 760], [840, 740], [850, 820], [620, 850]]),
    sc([[880, 960], [1010, 980], [1020, 1100], [900, 1080]]),
    sc([[1400, 240], [1470, 240], [1440, 420], [1390, 400]]),
    sc([[1850, 650], [1990, 600], [1990, 760], [1860, 780]]),
    sc([[1860, 1040], [1990, 1000], [1990, 1120], [1880, 1110]]),
  ];
  // Bebauungszonen: res=Wohngebiet, ind=Gewerbe/Industrie, ang=Winkel des Straßenrasters
  const zones = [
    { k: 'res', n: 'Ratingen Mitte', ang: 0.35, p: sc([[1150, 600], [1260, 560], [1400, 640], [1440, 720], [1460, 800], [1380, 860], [1280, 880], [1180, 860], [1100, 800], [1080, 700]]) },
    { k: 'res', n: 'Ratingen Ost', ang: -0.2, p: sc([[1280, 880], [1460, 800], [1560, 860], [1680, 920], [1760, 1050], [1700, 1170], [1500, 1180], [1320, 1180], [1260, 1100]]) },
    { k: 'res', n: 'Ratingen Süd', ang: 0.5, p: sc([[960, 900], [1100, 850], [1200, 860], [1280, 880], [1260, 1100], [1250, 1200], [1150, 1180], [1060, 1090], [1000, 1000]]) },
    { k: 'res', n: 'Ratingen West', ang: 0.15, p: sc([[640, 670], [800, 610], [920, 640], [1060, 680], [1080, 760], [960, 880], [830, 930], [700, 880], [660, 780]]) },
    { k: 'res', n: 'Eckamp', ang: 0.6, p: sc([[1000, 450], [1200, 430], [1250, 540], [1150, 600], [1040, 640], [960, 600]]) },
    { k: 'ind', n: 'Tiefenbroich', ang: 0.55, p: sc([[1050, 120], [1300, 90], [1480, 140], [1440, 330], [1300, 330], [1180, 390], [1100, 280]]) },
    { k: 'res', n: 'Tiefenbroich Nord', ang: 0.2, p: sc([[1150, 40], [1350, 40], [1300, 90], [1100, 110]]) },
    { k: 'ind', n: 'Rath Industrie', ang: 0.05, p: sc([[40, 390], [300, 390], [360, 600], [330, 860], [120, 860], [50, 620]]) },
    { k: 'ind', n: 'Gewerbegebiet West', ang: 0.3, p: sc([[800, 380], [1000, 360], [990, 450], [920, 560], [820, 560], [790, 470]]) },
    { k: 'res', n: 'Lichtenbroich', ang: 0.1, p: sc([[100, 160], [350, 110], [480, 140], [440, 260], [250, 300], [120, 300]]) },
    { k: 'res', n: 'Rath', ang: 0.0, p: sc([[20, 870], [200, 860], [320, 870], [380, 990], [200, 1000], [30, 980]]) },
    { k: 'res', n: 'Homberg', ang: 0.4, p: sc([[1880, 300], [1990, 300], [1990, 560], [1890, 520]]) },
    { k: 'res', n: 'Unterrath', ang: -0.3, p: sc([[0, 120], [110, 120], [80, 340], [0, 340]]) },
  ];
  // Echte Orte in Ratingen (Positionen nach Karte/Erinnerung angenähert)
  // kind -> Innenraum-Typ und Beute; size = [Breite, Tiefe] in Weltpixeln
  const POI = [
    { n: 'Bunker Volkardey', kind: 'bunker', x: 770, y: 560, w: 120, h: 90, color: '#5c6650' },
    { n: 'St. Peter und Paul', kind: 'church', x: 1300, y: 740, w: 110, h: 170, color: '#8a7a6a' },
    { n: 'Rathaus Ratingen', kind: 'office', x: 1335, y: 795, w: 170, h: 110, color: '#9a8f86' },
    { n: 'Marktplatz', kind: 'plaza', x: 1285, y: 775, w: 160, h: 120 },
    { n: 'dm', kind: 'drugstore', x: 1265, y: 735, w: 130, h: 90, color: '#2d4d9a', brand: '#e0222a' },
    { n: 'Rossmann', kind: 'drugstore', x: 1400, y: 862, w: 140, h: 95, color: '#c8102e', brand: '#ffffff' },
    { n: 'REWE', kind: 'supermarket', x: 1250, y: 840, w: 230, h: 150, color: '#cc071e', brand: '#ffffff' },
    { n: 'ALDI SÜD', kind: 'supermarket', x: 1180, y: 690, w: 220, h: 140, color: '#00205b', brand: '#f6a800' },
    { n: 'Lidl', kind: 'supermarket', x: 1470, y: 1020, w: 220, h: 150, color: '#0050aa', brand: '#fff000' },
    { n: 'Kaufland', kind: 'supermarket', x: 760, y: 700, w: 300, h: 190, color: '#e10915', brand: '#ffffff' },
    { n: 'Netto', kind: 'supermarket', x: 1600, y: 940, w: 200, h: 130, color: '#ffe600', brand: '#d9001b' },
    { n: 'EDEKA', kind: 'supermarket', x: 1080, y: 520, w: 210, h: 140, color: '#ffd400', brand: '#1c4fa0' },
    { n: 'PENNY', kind: 'supermarket', x: 1050, y: 870, w: 190, h: 130, color: '#cd1719', brand: '#ffffff' },
    { n: 'OBI Baumarkt', kind: 'hardware', x: 175, y: 345, w: 330, h: 220, color: '#ff7e21', brand: '#ffffff' },
    { n: 'dm', kind: 'drugstore', x: 118, y: 790, w: 140, h: 90, color: '#2d4d9a', brand: '#e0222a' },
    { n: 'Keramik-Scheune', kind: 'shop', x: 1022, y: 470, w: 140, h: 100, color: '#a0522d' },
    { n: 'Rats-Apotheke', kind: 'pharmacy', x: 1320, y: 718, w: 90, h: 70, color: '#c8102e', brand: '#ffffff' },
    { n: 'Apotheke West', kind: 'pharmacy', x: 720, y: 760, w: 90, h: 70, color: '#c8102e', brand: '#ffffff' },
    { n: 'Apotheke Ost', kind: 'pharmacy', x: 1380, y: 1000, w: 90, h: 70, color: '#c8102e', brand: '#ffffff' },
    { n: 'St. Marien-Krankenhaus', kind: 'hospital', x: 1395, y: 650, w: 260, h: 200, color: '#d9d4c8' },
    { n: 'Polizeiwache Ratingen', kind: 'police', x: 1190, y: 815, w: 170, h: 120, color: '#2e5a3a', brand: '#ffffff' },
    { n: 'Feuerwache Ratingen', kind: 'fire', x: 1110, y: 760, w: 210, h: 140, color: '#b22222', brand: '#ffffff' },
    { n: 'Angerbad', kind: 'pool', x: 1335, y: 548, w: 260, h: 170, color: '#4f8fb5' },
    { n: 'Eissporthalle am Sandbach', kind: 'arena', x: 1110, y: 625, w: 280, h: 180, color: '#7d8a94' },
    { n: 'LVR-Textilfabrik Cromford', kind: 'museum', x: 1455, y: 880, w: 200, h: 120, color: '#a0603a' },
    { n: 'Wasserburg Haus zum Haus', kind: 'museum', x: 1230, y: 770, w: 90, h: 90, color: '#7a6a55' },
    { n: 'Stadthalle Ratingen', kind: 'office', x: 1360, y: 760, w: 160, h: 110, color: '#8e8e8e' },
    { n: 'Sparkasse HRV', kind: 'bank', x: 1250, y: 790, w: 110, h: 80, color: '#e2001a', brand: '#ffffff' },
    { n: 'Volksbank', kind: 'bank', x: 1340, y: 830, w: 100, h: 75, color: '#0066b3', brand: '#ff6600' },
    { n: "McDonald's", kind: 'fastfood', x: 1240, y: 300, w: 120, h: 90, color: '#da291c', brand: '#ffc72c' },
    { n: 'Burger King', kind: 'fastfood', x: 640, y: 960, w: 110, h: 85, color: '#d62300', brand: '#f5ebdc' },
    { n: 'Aral Tankstelle', kind: 'gas', x: 1250, y: 610, w: 170, h: 120, color: '#0063b0', brand: '#ffffff' },
    { n: 'Shell Tankstelle', kind: 'gas', x: 880, y: 935, w: 170, h: 120, color: '#ffd500', brand: '#dd1d21' },
    { n: 'JET Tankstelle', kind: 'gas', x: 1560, y: 600, w: 160, h: 115, color: '#ffd700', brand: '#003a8c' },
    { n: 'Esso Tankstelle', kind: 'gas', x: 260, y: 935, w: 160, h: 115, color: '#d0021b', brand: '#003087' },
    { n: 'Bahnhof Ratingen Ost', kind: 'station', x: 1345, y: 965, w: 180, h: 80, color: '#7f1d1d', brand: '#ffffff' },
    { n: 'Bahnhof Rath', kind: 'station', x: 195, y: 895, w: 160, h: 70, color: '#7f1d1d', brand: '#ffffff' },
    { n: 'Bahnhof Ratingen West', kind: 'station', x: 860, y: 670, w: 150, h: 70, color: '#7f1d1d', brand: '#ffffff' },
    { n: 'Sporthalle West', kind: 'arena', x: 585, y: 300, w: 200, h: 140, color: '#6e7f60' },
    { n: 'Bäckerei Mölders', kind: 'bakery', x: 1305, y: 818, w: 80, h: 60, color: '#c49a6c' },
    { n: 'Bäckerei West', kind: 'bakery', x: 690, y: 650, w: 80, h: 60, color: '#c49a6c' },
    { n: 'Kiosk am Markt', kind: 'kiosk', x: 1270, y: 805, w: 55, h: 45, color: '#4a6fa5' },
    { n: 'Döner Ratingen', kind: 'fastfood', x: 1360, y: 880, w: 80, h: 60, color: '#8b4513', brand: '#ffcc00' },
    { n: 'Kiosk Ost', kind: 'kiosk', x: 1420, y: 1080, w: 55, h: 45, color: '#4a6fa5' },
    { n: 'Waffen Hubertus', kind: 'gunshop', x: 1150, y: 880, w: 100, h: 75, color: '#3d4a2a', brand: '#e8d8a0' },
    { n: 'Gymnasium Ratingen', kind: 'school', x: 1180, y: 610, w: 230, h: 150, color: '#b4876b' },
    { n: 'Bundeswehr-Checkpoint', kind: 'military', x: 1000, y: 1150, w: 190, h: 140, color: '#4b5320' },
    { n: 'Märchenzoo', kind: 'zoo', x: 1620, y: 728, w: 170, h: 120, color: '#7a5c3a' },
    { n: 'Bauerngarten Benninghoven', kind: 'farm', x: 1235, y: 1292, w: 160, h: 120, color: '#8b6b3a' },
    { n: 'Autohaus Ratingen', kind: 'garage', x: 950, y: 410, w: 220, h: 140, color: '#5a6a7a' },
    { n: 'Kfz-Werkstatt Tiefenbroich', kind: 'garage', x: 1330, y: 200, w: 160, h: 110, color: '#6b6b6b' },
    { n: 'Lager Tiefenbroich', kind: 'industrial', x: 1200, y: 220, w: 300, h: 180, color: '#8c8c8c' },
    { n: 'Röhrenwerk Rath', kind: 'industrial', x: 160, y: 600, w: 380, h: 260, color: '#7a7a72' },
    { n: 'Hornbach', kind: 'hardware', x: 230, y: 460, w: 300, h: 200, color: '#f37021', brand: '#ffffff' },
    { n: 'MediaMarkt', kind: 'electronics', x: 920, y: 520, w: 220, h: 150, color: '#df0000', brand: '#ffffff' },
    { n: 'Sporthalle Ost', kind: 'arena', x: 1560, y: 1100, w: 200, h: 130, color: '#6e7f60' },
  ];
  POI.forEach(p => { p.x *= S; p.y *= S; p.w *= PS; p.h *= PS; });
  // Ortslabels für die Karte
  const labels = [
    ['Ratingen', 1250, 735, 28], ['Ratingen West', 760, 640, 16], ['Ratingen Ost', 1500, 1040, 16], ['Tiefenbroich', 1320, 95, 16],
    ['Lichtenbroich', 280, 205, 14], ['Rath', 200, 955, 14], ['Eckamp', 1120, 480, 13], ['Silbersee', 490, 530, 13], ['Grüner See', 660, 570, 12],
    ['Poensgenpark', 1550, 560, 12], ['Aaper Wald', 500, 1150, 13], ['Homberg', 1940, 420, 12], ['Unterrath', 60, 240, 12],
  ].map(([t, x, y, s]) => ({ t, x: x * S, y: y * S, s }));
  return { S, W, H, red, yellow, roads, water, creeks, forest, parks, fields, zones, POI, labels };
})();
