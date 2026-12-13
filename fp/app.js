/* Antarmuka peta web FP — memakai layer hasil ekspor qgis2web (variabel global layer_*), data dari fp/data.js */
(function () {
  "use strict";
  var D = window.FP_DATA;
  var fmt = function (v, d) {
    if (v === null || v === undefined || isNaN(v)) return "–";
    d = d === undefined ? 1 : d;
    return Number(v).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  };
  var cari = function (p) {
    var k = Object.keys(window).find(function (n) { return n.indexOf("layer_" + p) === 0; });
    return k ? window[k] : null;
  };
  var LY = {
    ip: cari("Indeksprioritas"), t2: cari("WaktukeRSterdekat"), rasio: cari("Rasiowaktu"),
    a0: cari("SkorE2SFCAS0"), a2: cari("SkorE2SFCAS2"), da: cari("PerubahanskorE2SFCA"),
    raster: cari("Kelasprioritasraster"), rs: cari("RSUberIGD"), kap: cari("Bataskapanewon"),
    esri: cari("PetadasarEsriLightGray"), osm: cari("PetadasarOSM")
  };
  var YL = ["#ffffb2", "#fecc5c", "#fd8d3c", "#f03b20", "#bd0026"];
  var GR = ["#edf8e9", "#bae4b3", "#74c476", "#31a354", "#006d2c"];
  var PU = ["#f2f0f7", "#cbc9e2", "#9e9ac8", "#756bb1", "#54278f"];
  var DV = ["#b2182b", "#ef8a62", "#fddbc7", "#f2f2f2", "#67a9cf"];
  var PR = ["#1a9641", "#a6d96a", "#ffffbf", "#fdae61", "#d7191c"];
  var TEMA = [
    { key: "ip", t: "Indeks prioritas gawat darurat", d: "Weighted overlay 5 parameter raster (bobot AHP), rata-rata per kalurahan.",
      f: "ip", u: "", dg: 2, c: PR, k: [[0, 1.8, "1,0–1,8", "sangat rendah"], [1.8, 2.6, "1,8–2,6", "rendah"], [2.6, 3.4, "2,6–3,4", "sedang"], [3.4, 4.2, "3,4–4,2", "tinggi"], [4.2, 9, "4,2–5,0", "sangat tinggi"]] },
    { key: "t2", t: "Waktu ke RS terdekat (jam sibuk)", d: "TomTom prediktif, rata-rata pukul 07.00 dan 16.30.",
      f: "t_s2", u: " menit", dg: 1, c: YL, k: [[0, 5, "0–5", "menit"], [5, 10, "5–10", ""], [10, 15, "10–15", ""], [15, 20, "15–20", ""], [20, 99, "> 20", ""]] },
    { key: "rasio", t: "Bias waktu tempuh S2/S0", d: "Berapa kali waktu jam sibuk dibanding model statis (5 RS terdekat).",
      f: "rasio", u: "×", dg: 2, c: PU, k: [[0, 1.75, "≤ 1,75", ""], [1.75, 2, "1,75–2,00", ""], [2, 2.25, "2,00–2,25", ""], [2.25, 2.5, "2,25–2,50", ""], [2.5, 9, "> 2,50", ""]] },
    { key: "a0", t: "Skor E2SFCA — model statis (S0)", d: "Tempat tidur per 1.000 jiwa; kelas kuintil S0.",
      f: "a_s0", u: " TT/1.000", dg: 2, c: GR, k: [[0, 1.47, "< 1,47", "sangat rendah"], [1.47, 2.29, "1,47–2,29", ""], [2.29, 2.77, "2,29–2,77", ""], [2.77, 4.27, "2,77–4,27", ""], [4.27, 99, "> 4,27", "sangat tinggi"]] },
    { key: "a2", t: "Skor E2SFCA — jam sibuk (S2)", d: "Kelas sama dengan S0 agar dapat dibandingkan langsung.",
      f: "a_s2", u: " TT/1.000", dg: 2, c: GR, k: [[0, 1.47, "< 1,47", "sangat rendah"], [1.47, 2.29, "1,47–2,29", ""], [2.29, 2.77, "2,29–2,77", ""], [2.77, 4.27, "2,77–4,27", ""], [4.27, 99, "> 4,27", "sangat tinggi"]] },
    { key: "da", t: "Perubahan skor S0 → S2", d: "Penurunan terbesar justru di pinggiran, bukan di kota.",
      f: "da_pct", u: "%", dg: 1, c: DV, k: [[-100, -40, "turun > 40%", ""], [-40, -15, "turun 15–40%", ""], [-15, -5, "turun 5–15%", ""], [-5, 5, "relatif tetap", ""], [5, 99, "naik > 5%", ""]] }
  ];
  var temaAktif = "ip", modeJam = false, jam = 17, timer = null, terpilih = null;

  // ------------------------------------------------------------ kerangka DOM
  var head = document.createElement("div");
  head.id = "fp-head";
  head.innerHTML = '<a class="logo" href="index.html" title="Beranda"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 22s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12z" fill="#fff"/><path d="M12 6.6v6.2M8.9 9.7h6.2" stroke="#2c7480" stroke-width="2.3" stroke-linecap="round"/></svg></a><div class="grow"><h1>Akses IGD Sleman</h1>' +
    '<div class="sub">Bias waktu tempuh statis vs dinamis · 86 kalurahan · 41 RSU ber-IGD</div></div>' +
    '<nav class="fp-nav"><a href="index.html">← Beranda</a></nav>' +
    '<div id="fp-search"><input id="fp-q" placeholder="Cari kalurahan…" autocomplete="off"><i class="ic fas fa-search"></i><div id="fp-sug"></div></div>';
  document.body.appendChild(head);
  var side = document.createElement("div");
  side.id = "fp-side";
  side.innerHTML = '<button id="fp-toggle">▾</button><div id="fp-tabs">' +
    '<button data-p="tema" class="on"><i class="fas fa-map"></i>Tema</button>' +
    '<button data-p="jam"><i class="fas fa-clock"></i>Waktu</button>' +
    '<button data-p="kal"><i class="fas fa-map-marker-alt"></i>Kalurahan</button>' +
    '<button data-p="stat"><i class="fas fa-chart-bar"></i>Statistik</button>' +
    '<button data-p="info"><i class="fas fa-info-circle"></i>Tentang</button></div><div id="fp-body">' +
    '<div class="fp-pane on" id="p-tema"></div><div class="fp-pane" id="p-jam"></div><div class="fp-pane" id="p-kal"></div>' +
    '<div class="fp-pane" id="p-stat"></div><div class="fp-pane" id="p-info"></div></div>';
  document.body.appendChild(side);
  var leg = document.createElement("div");
  leg.id = "fp-maplegend";
  document.getElementById("map").appendChild(leg);
  L.DomEvent.disableClickPropagation(leg);
  setTimeout(function () { map.invalidateSize(); }, 50);

  function swatch(c) { return '<span class="sw">' + c.map(function (x) { return '<i style="background:' + x + '"></i>'; }).join("") + "</span>"; }
  function warnaDari(t, v) {
    for (var i = 0; i < t.k.length; i++) { if (v >= t.k[i][0] && v < t.k[i][1]) return t.c[i]; }
    return "#ccc";
  }

  // ------------------------------------------------------------ tab Tema
  var K = D.kpi;
  var pTema = document.getElementById("p-tema");
  pTema.innerHTML = '<div class="fp-h">Temuan utama</div><div class="fp-kpis">' +
    '<div class="fp-kpi hot"><b>' + fmt(K.bias, 2) + '×</b><span>waktu jam sibuk dibanding model statis (median)</span></div>' +
    '<div class="fp-kpi"><b>' + K.pindah + '</b><span>kalurahan berpindah kelas aksesibilitas (' + fmt(K.pindah_jiwa / 1000, 0) + ' ribu jiwa)</span></div>' +
    '<div class="fp-kpi"><b>' + fmt(K.dA_jauh, 0) + '%</b><span>perubahan skor E2SFCA di zona jauh (> 14 km)</span></div>' +
    '<div class="fp-kpi hot"><b>' + fmt(K.prior_jiwa / 1000, 1) + ' rb</b><span>jiwa di 5 kalurahan prioritas tinggi</span></div></div>' +
    '<div class="fp-h">Tampilkan tema</div><div id="fp-themes"></div>' +
    '<div class="fp-h">Layer pendukung</div><div class="fp-card">' +
    '<label class="fp-tg"><span>RSU ber-IGD<small>41 RS: biru tua di Sleman, abu-abu di buffer 5 km</small></span><span class="fp-sw"><input type="checkbox" id="tg-rs" checked><span></span></span></label>' +
    '<label class="fp-tg"><span>Batas kapanewon</span><span class="fp-sw"><input type="checkbox" id="tg-kap" checked><span></span></span></label>' +
    '<label class="fp-tg"><span>Kelas prioritas raster 100 m<small>hanya sel berbangunan</small></span><span class="fp-sw"><input type="checkbox" id="tg-ras"><span></span></span></label>' +
    '<div class="fp-tg"><span>Transparansi tema</span><input type="range" class="fp-range" id="op" min="20" max="100" value="80" style="width:130px"></div>' +
    '<div class="fp-h" style="margin-top:8px">Peta dasar</div><div class="fp-seg" id="bm"><button data-b="esri" class="on" title="Esri World Light Gray">Esri</button><button data-b="osm" title="OpenStreetMap">OSM</button><button data-b="none" title="Tanpa peta dasar">Polos</button></div></div>';
  var box = document.getElementById("fp-themes");
  TEMA.forEach(function (t) {
    var el = document.createElement("div");
    el.className = "fp-theme" + (t.key === temaAktif ? " on" : "");
    el.dataset.k = t.key;
    el.innerHTML = swatch(t.c) + '<div style="flex:1"><div class="t">' + t.t + '</div><div class="d">' + t.d + '</div>' +
      '<div class="fp-legend">' + t.k.map(function (k, i) {
        return '<div class="row"><i style="background:' + t.c[i] + '"></i>' + k[2] + (t.u && i === 0 && k[2].indexOf(t.u.trim()) < 0 ? t.u : "") + '<em>' + k[3] + '</em></div>';
      }).join("") + "</div></div>";
    el.onclick = function () { pilihTema(t.key); };
    box.appendChild(el);
  });

  function semuaTema() { return TEMA.map(function (t) { return LY[t.key]; }).filter(Boolean); }
  function pilihTema(k) {
    temaAktif = k;
    document.querySelectorAll(".fp-theme").forEach(function (e) { e.classList.toggle("on", e.dataset.k === k); });
    if (!modeJam) tampilkanTema();
  }
  function tampilkanTema() {
    semuaTema().forEach(function (l) { if (map.hasLayer(l)) map.removeLayer(l); });
    if (map.hasLayer(lapJam)) map.removeLayer(lapJam);
    map.addLayer(LY[temaAktif]);
    aturOpasitas();
    legendaPeta();
  }
  function aturOpasitas() {
    var o = document.getElementById("op").value / 100;
    semuaTema().concat([lapJam]).forEach(function (l) { l.setStyle && l.eachLayer(function (f) { f.setStyle({ fillOpacity: o }); }); });
  }
  document.getElementById("op").oninput = aturOpasitas;
  function tg(id, lyr) {
    document.getElementById(id).onchange = function (e) {
      if (!lyr) return; e.target.checked ? map.addLayer(lyr) : map.removeLayer(lyr);
      if (lyr === LY.rs) legendaPeta();
    };
  }
  tg("tg-rs", LY.rs); tg("tg-kap", LY.kap); tg("tg-ras", LY.raster);
  if (LY.raster) { LY.raster.setOpacity(0.85); }
  document.querySelectorAll("#bm button").forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll("#bm button").forEach(function (x) { x.classList.toggle("on", x === b); });
      [LY.esri, LY.osm].forEach(function (l) { if (l && map.hasLayer(l)) map.removeLayer(l); });
      if (b.dataset.b === "esri" && LY.esri) map.addLayer(LY.esri);
      if (b.dataset.b === "osm" && LY.osm) map.addLayer(LY.osm);
    };
  });

  // simbol RSU di legenda (hanya bila layer RSU tampil)
  function legRS() {
    if (!LY.rs || !map.hasLayer(LY.rs)) return "";
    return '<div class="sep"></div>' +
      '<div class="row rs"><span class="fp-rs in"><i></i></span>RSU di Sleman</div>' +
      '<div class="row rs"><span class="fp-rs buf"><i></i></span>RSU buffer 5 km</div>';
  }
  function legendaPeta() {
    if (modeJam) {
      leg.innerHTML = '<div class="tt">Waktu ke RS terdekat<br>pukul ' + jamStr(jam) + '</div>' + TEMA[1].k.map(function (k, i) {
        return '<div class="row"><i style="background:' + YL[i] + '"></i>' + k[2] + (i === 0 ? " menit" : "") + "</div>";
      }).join("") + legRS();
      return;
    }
    var t = TEMA.find(function (x) { return x.key === temaAktif; });
    leg.innerHTML = '<div class="tt">' + t.t + "</div>" + t.k.map(function (k, i) {
      return '<div class="row"><i style="background:' + t.c[i] + '"></i>' + k[2] + "</div>";
    }).join("") + legRS();
  }

  // ------------------------------------------------------------ interaksi poligon (hover, klik)
  map.createPane("fpSel"); map.getPane("fpSel").style.zIndex = 460; map.getPane("fpSel").style.pointerEvents = "none";
  map.createPane("fpJam"); map.getPane("fpJam").style.zIndex = 406;
  var sel = L.layerGroup().addTo(map);
  function nilaiTip(p) {
    if (modeJam) {
      var k = D.kal[p.id_kal];
      return k ? fmt(k.t[jam], 1) + " menit pukul " + jamStr(jam) : "";
    }
    var t = TEMA.find(function (x) { return x.key === temaAktif; });
    return t.t.split(" (")[0].split(" —")[0] + ": <b>" + fmt(p[t.f], t.dg) + t.u + "</b>";
  }
  function pasangInteraksi(gl) {
    gl.eachLayer(function (f) {
      var p = f.feature.properties;
      f.bindTooltip(function () { return "<b>" + p.kalurahan + "</b> · " + p.kapanewon + "<br>" + nilaiTip(p); },
        { sticky: true, className: "fp-tip", direction: "top", offset: [0, -6] });
      f.on("mouseover", function () { f.setStyle({ weight: 2.2, color: "#0f2742" }); f.bringToFront && f.bringToFront(); });
      f.on("mouseout", function () { gl.resetStyle ? gl.resetStyle(f) : null; if (gl === lapJam) f.setStyle(gayaJam(f.feature)); aturOpasitasSatu(f); });
      if (f.unbindPopup) f.unbindPopup();
      f.on("click", function () { pilihKal(p.id_kal, false); });
    });
  }
  function aturOpasitasSatu(f) { f.setStyle({ fillOpacity: document.getElementById("op").value / 100 }); }

  // ------------------------------------------------------------ lapisan jam (spasiotemporal)
  function jamStr(h) { return (h < 10 ? "0" : "") + h + ".00"; }
  function gayaJam(ft) {
    var k = D.kal[ft.properties.id_kal];
    return { fillColor: k ? warnaDari(TEMA[1], k.t[jam]) : "#ccc", fillOpacity: document.getElementById("op").value / 100,
      color: "#ffffff", weight: 0.7, pane: "fpJam" };
  }
  var dataPoligon = window[Object.keys(window).find(function (n) { return n.indexOf("json_Indeksprioritas") === 0; })];
  var lapJam = L.geoJSON(dataPoligon, { style: gayaJam, pane: "fpJam" });
  semuaTema().concat([lapJam]).forEach(pasangInteraksi);

  var pJam = document.getElementById("p-jam");
  pJam.innerHTML = '<div class="fp-card"><div class="fp-clock"><button class="fp-play" id="play"><i class="fas fa-play"></i></button>' +
    '<div><div class="big" id="jamBig">17.00</div><div class="lab">Rabu, hari kerja<br>prediksi lalu lintas TomTom</div></div></div>' +
    '<input type="range" class="fp-range" id="jamR" min="0" max="23" value="17" style="margin-top:12px"><div class="fp-ticks"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div></div>' +
    '<div class="fp-kpis"><div class="fp-kpi"><b id="kMed">–</b><span>median waktu ke RS terdekat (86 kalurahan)</span></div>' +
    '<div class="fp-kpi hot"><b id="kP15">–</b><span>jiwa dengan RS terdekat > 15 menit</span></div></div>' +
    '<div class="fp-h">Median per zona jarak dari Tugu</div><div class="fp-card"><div id="chJam" class="fp-chart"></div></div>' +
    '<div class="fp-note">Peta berganti ke waktu tempuh ke RS terdekat (menurut S2) untuk jam yang dipilih; ' +
    'kelas warna tetap. Tekan ▶ untuk animasi 24 jam. Kembali ke tab Tema untuk peta hasil lain.</div>';
  function aturJam(h) {
    jam = h;
    document.getElementById("jamR").value = h;
    document.getElementById("jamBig").textContent = jamStr(h);
    document.getElementById("kMed").textContent = fmt(D.jam.med[h], 1) + " mnt";
    document.getElementById("kP15").textContent = fmt(D.jam.p15[h], 0);
    lapJam.setStyle(gayaJam);
    legendaPeta();
    if (window.Plotly && document.getElementById("chJam").data) {
      Plotly.relayout("chJam", { "shapes[0].x0": h, "shapes[0].x1": h });
    }
    if (terpilih && document.getElementById("chKal") && document.getElementById("chKal").data) {
      Plotly.relayout("chKal", { "shapes[0].x0": h, "shapes[0].x1": h });
    }
  }
  document.getElementById("jamR").oninput = function (e) { aturJam(+e.target.value); };
  document.getElementById("play").onclick = function () {
    var b = this;
    if (timer) { clearInterval(timer); timer = null; b.innerHTML = '<i class="fas fa-play"></i>'; return; }
    b.innerHTML = '<i class="fas fa-pause"></i>';
    timer = setInterval(function () { aturJam((jam + 1) % 24); }, 900);
  };
  var ZW = { "Dekat (<8 km)": "#c8654f", "Tengah (8–14 km)": "#e0a84f", "Jauh (>14 km)": "#2c7480" };
  var JAMX = Array.from({ length: 24 }, function (_, i) { return i; });
  var cfg = { displaylogo: false, responsive: true, modeBarButtonsToRemove: ["lasso2d", "select2d", "autoScale2d"] };
  var lay0 = function (yt) {
    return { margin: { l: 40, r: 8, t: 8, b: 32 }, font: { family: "Segoe UI, Arial", size: 11 }, paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)", xaxis: { tickvals: [0, 6, 12, 18, 23], ticktext: ["00", "06", "12", "18", "23"], gridcolor: "#e6efed" },
      yaxis: { title: yt, gridcolor: "#e6efed" }, legend: { orientation: "h", y: -0.22, font: { size: 10 } }, showlegend: true };
  };
  function grafikJam() {
    var tr = Object.keys(D.jam.zona).map(function (z) {
      return { x: JAMX, y: D.jam.zona[z], name: z, mode: "lines", line: { color: ZW[z], width: 2.5, shape: "spline" },
        hovertemplate: z + "<br>%{x}.00 → %{y:.1f} mnt<extra></extra>" };
    });
    var l = lay0("menit");
    l.shapes = [{ type: "line", x0: jam, x1: jam, yref: "paper", y0: 0, y1: 1, line: { color: "#8aa3a1", width: 1.5, dash: "dot" } }];
    l.height = 220;
    Plotly.newPlot("chJam", tr, l, cfg);
  }

  // ------------------------------------------------------------ tab Kalurahan
  var pKal = document.getElementById("p-kal");
  pKal.innerHTML = '<div class="fp-empty"><i class="fas fa-mouse-pointer"></i>Klik sebuah kalurahan di peta atau cari namanya di kotak pencarian.</div>';
  function warnaIP(v) { return warnaDari(TEMA[0], v); }
  function pilihKal(id, zoom) {
    var k = D.kal[id];
    if (!k) return;
    terpilih = id;
    sel.clearLayers();
    var ft = dataPoligon.features.find(function (f) { return f.properties.id_kal === id; });
    var g = L.geoJSON(ft, { pane: "fpSel", interactive: false, style: { color: "#173f47", weight: 3.5, fill: false } });
    sel.addLayer(L.geoJSON(ft, { pane: "fpSel", interactive: false, style: { color: "#ffffff", weight: 7, fill: false, opacity: .9 } }));
    sel.addLayer(g);
    if (zoom) map.fitBounds(g.getBounds(), { maxZoom: 13, padding: [40, 40] });
    var p = ft.properties;
    var naik = p.da_pct >= 0;
    var ipPct = Math.min(100, (p.ip - 1) / 4 * 100);
    pKal.innerHTML = '<div class="fp-card fp-kal"><h2>' + p.kalurahan + '</h2><div class="meta">Kapanewon ' + p.kapanewon + " · " +
      fmt(p.penduduk, 0) + " jiwa · zona " + k.z.toLowerCase() + '</div>' +
      '<span class="fp-badge" style="background:' + warnaIP(p.ip) + ';color:' + (p.ip >= 3.4 || p.ip < 1.8 ? "#fff" : "#333") + '">Prioritas #' + k.rank + " dari 86</span>" +
      '<span class="fp-badge" style="background:#e6f2f0;color:#1f5560">' + (p.pindah === 0 ? "Kelas tetap" : (p.pindah < 0 ? "Turun " + (-p.pindah) : "Naik " + p.pindah) + " kelas") + "</span>" +
      '<div class="fp-grid">' +
      '<div class="fp-m" style="grid-column:1/3"><span>Indeks prioritas gawat darurat (1–5)</span><b>' + fmt(p.ip, 2) + '</b>' +
      '<div class="fp-bar"><i style="width:' + ipPct + '%;background:linear-gradient(90deg,#1a9641,#ffffbf,#d7191c)"></i></div></div>' +
      '<div class="fp-m"><span>Waktu ke RS terdekat</span><b>' + fmt(p.t_s0, 1) + " → " + fmt(p.t_s2, 1) + '</b> <small>mnt</small></div>' +
      '<div class="fp-m"><span>Bias S2/S0 (5 RS)</span><b>' + fmt(p.rasio, 2) + '×</b></div>' +
      '<div class="fp-m"><span>Skor E2SFCA S0 → S2</span><b>' + fmt(p.a_s0, 2) + " → " + fmt(p.a_s2, 2) + "</b></div>" +
      '<div class="fp-m"><span>Perubahan skor</span><b class="' + (naik ? "up" : "down") + '">' + (naik ? "+" : "") + fmt(p.da_pct, 1) + "%</b></div>" +
      "</div></div>" +
      '<div class="fp-h">Waktu ke RS terdekat sepanjang hari</div><div class="fp-card"><div class="fp-note" style="margin-bottom:4px">RS tujuan (tercepat saat jam sibuk): <b>' + k.rs + '</b></div>' +
      '<div id="chKal" class="fp-chart"></div></div>' +
      '<div class="fp-note">Garis putus-putus: model statis S0 dan tanpa lalu lintas (FF).</div>';
    tab("kal");
    var tr = [
      { x: JAMX, y: k.t, name: "TomTom per jam", mode: "lines+markers", line: { color: "#2c7480", width: 2.5, shape: "spline" }, marker: { size: 4 },
        hovertemplate: "%{x}.00 → %{y:.1f} mnt<extra></extra>" },
      { x: [0, 23], y: [k.ff, k.ff], name: "Tanpa lalu lintas", mode: "lines", line: { color: "#8aa3a1", dash: "dot", width: 1.5 }, hoverinfo: "skip" },
      { x: [0, 23], y: [p.t_s0, p.t_s0], name: "Statis S0", mode: "lines", line: { color: "#c8654f", dash: "dash", width: 1.5 }, hoverinfo: "skip" }
    ];
    var l = lay0("menit");
    l.shapes = [{ type: "line", x0: jam, x1: jam, yref: "paper", y0: 0, y1: 1, line: { color: "#b9cbc8", width: 1, dash: "dot" } }];
    l.yaxis.rangemode = "tozero";
    Plotly.newPlot("chKal", tr, l, cfg);
  }

  // ------------------------------------------------------------ pencarian
  var q = document.getElementById("fp-q"), sug = document.getElementById("fp-sug"), daftar = [];
  dataPoligon.features.forEach(function (f) { daftar.push({ id: f.properties.id_kal, n: f.properties.kalurahan, k: f.properties.kapanewon }); });
  daftar.sort(function (a, b) { return a.n.localeCompare(b.n); });
  var idxSug = 0, hasil = [];
  function render() {
    sug.innerHTML = hasil.map(function (h, i) { return '<div class="' + (i === idxSug ? "on" : "") + '" data-id="' + h.id + '">' + h.n + "<span>" + h.k + "</span></div>"; }).join("");
    sug.style.display = hasil.length ? "block" : "none";
    sug.querySelectorAll("div").forEach(function (d) { d.onmousedown = function () { pilih(d.dataset.id); }; });
  }
  function pilih(id) { pilihKal(id, true); q.value = ""; hasil = []; render(); q.blur(); }
  q.oninput = function () {
    var s = q.value.trim().toLowerCase();
    hasil = s ? daftar.filter(function (d) { return d.n.toLowerCase().indexOf(s) >= 0 || d.k.toLowerCase().indexOf(s) >= 0; }).slice(0, 8) : [];
    idxSug = 0; render();
  };
  q.onkeydown = function (e) {
    if (e.key === "ArrowDown") { idxSug = Math.min(idxSug + 1, hasil.length - 1); render(); e.preventDefault(); }
    if (e.key === "ArrowUp") { idxSug = Math.max(idxSug - 1, 0); render(); e.preventDefault(); }
    if (e.key === "Enter" && hasil[idxSug]) pilih(hasil[idxSug].id);
    if (e.key === "Escape") { hasil = []; render(); }
  };
  q.onblur = function () { setTimeout(function () { sug.style.display = "none"; }, 150); };

  // ------------------------------------------------------------ tab Statistik
  var pStat = document.getElementById("p-stat");
  pStat.innerHTML =
    '<div class="fp-h">Penguraian bias per zona</div><div class="fp-card"><div id="g1" class="fp-chart tall"></div><div class="fp-note">Median waktu rata-rata ke 5 RS terdekat. Sebagian besar selisih sudah muncul tanpa lalu lintas (asumsi kecepatan).</div></div>' +
    '<div class="fp-h">Dampak pada skor E2SFCA</div><div class="fp-card"><div id="g2" class="fp-chart"></div><div class="fp-note">Median perubahan skor S0 → S2: kota sedikit naik, pinggiran turun tajam.</div></div>' +
    '<div class="fp-h">Bias vs kepadatan penduduk</div><div class="fp-card"><div id="g3" class="fp-chart tall"></div><div class="fp-note">Spearman ρ = 0,55; klik titik untuk membuka kalurahan.</div></div>' +
    '<div class="fp-h">10 kalurahan prioritas tertinggi</div><div class="fp-card"><div id="g5" class="fp-chart tall"></div><div class="fp-note">Klik batang untuk membuka kalurahan.</div></div>';
  var statDigambar = false;
  function grafikStat() {
    if (statDigambar) return; statDigambar = true;
    var S = D.stat, W = { S0: "#c7e2de", FF: "#8cc0bf", S1: "#4a9a9f", S2: "#1f5560" };
    var N = { S0: "S0 statis", FF: "Tanpa lalu lintas", S1: "S1 jam sepi", S2: "S2 jam sibuk" };
    var base = function (yt) { var l = lay0(yt); l.xaxis = { gridcolor: "#e6efed" }; return l; };
    var l1 = base("menit"); l1.barmode = "group";
    Plotly.newPlot("g1", ["S0", "FF", "S1", "S2"].map(function (s) {
      return { type: "bar", name: N[s], x: S.Z, y: S.zona[s], marker: { color: W[s] }, hovertemplate: "%{x}<br>" + N[s] + ": %{y} mnt<extra></extra>" };
    }), l1, cfg);
    var l2 = base("%"); l2.showlegend = false; l2.margin.t = 22;
    var mn = Math.min.apply(null, S.zona_dA), mx = Math.max.apply(null, S.zona_dA);
    l2.yaxis.range = [Math.min(0, mn) * 1.3 - 2, Math.max(0, mx) * 1.3 + 6];
    Plotly.newPlot("g2", [{ type: "bar", x: S.Z, y: S.zona_dA, marker: { color: S.zona_dA.map(function (v) { return v < 0 ? "#c8654f" : "#4a9a9f"; }) },
      text: S.zona_dA.map(function (v) { return (v > 0 ? "+" : "") + fmt(v, 1) + "%"; }), textposition: "outside", cliponaxis: false,
      hovertemplate: "%{x}: %{y}%<extra></extra>" }], l2, cfg);
    var l3 = base("rasio S2/S0"); l3.xaxis = { type: "log", title: { text: "kepadatan (jiwa/km², skala log)", standoff: 6 }, gridcolor: "#e6efed",
      tickvals: [300, 1000, 3000, 10000], ticktext: ["300", "1.000", "3.000", "10.000"] };
    l3.margin.b = 78; l3.legend.y = -0.36;
    Plotly.newPlot("g3", Object.keys(S.sc).map(function (z) {
      return { type: "scatter", mode: "markers", name: z, x: S.sc[z].x, y: S.sc[z].y, text: S.sc[z].t, customdata: S.sc[z].id,
        marker: { color: ZW[z], size: 8, line: { color: "#fff", width: 1 } }, hovertemplate: "<b>%{text}</b><br>%{x:,.0f} jiwa/km²<br>rasio %{y:.2f}<extra></extra>" };
    }), l3, cfg);
    document.getElementById("g3").on("plotly_click", function (e) { pilihKal(e.points[0].customdata, true); });
    var t = S.top.slice().reverse();
    var l5 = base(""); l5.margin = { l: 104, r: 34, t: 8, b: 30 }; l5.yaxis.ticksuffix = "  "; l5.showlegend = false; l5.xaxis.range = [0, 4.4];
    Plotly.newPlot("g5", [{ type: "bar", orientation: "h", y: t.map(function (r) { return r[0]; }), x: t.map(function (r) { return r[1]; }),
      customdata: t.map(function (r) { return r[2]; }), marker: { color: t.map(function (r) { return warnaIP(r[1]); }), line: { color: "rgba(0,0,0,.18)", width: .5 } },
      text: t.map(function (r) { return fmt(r[1], 2); }), textposition: "outside", hovertemplate: "%{y}: %{x:.2f}<extra></extra>" }], l5, cfg);
    document.getElementById("g5").on("plotly_click", function (e) { pilihKal(e.points[0].customdata, true); });
  }

  // ------------------------------------------------------------ tab Tentang
  document.getElementById("p-info").innerHTML = '<div class="fp-card fp-about">' +
    "<p><b>Pertanyaan.</b> Seberapa besar model waktu tempuh statis (batas kecepatan PM 111/2015) menyimpang dari waktu tempuh dinamis, " +
    "bagaimana penyimpangan itu mengubah aksesibilitas RS ber-IGD, dan kalurahan mana yang paling perlu diprioritaskan?</p>" +
    "<p><b>Metode.</b></p><ul><li>S0: analisis jaringan OSM di QGIS (QNEAT3), 430 pasangan asal–tujuan (5 RS terdekat).</li>" +
    "<li>FF, S1, S2: TomTom Routing API prediktif; profil 24 jam ke RS terdekat (Rabu).</li>" +
    "<li>E2SFCA Gaussian, ambang 30 menit, kapasitas = tempat tidur, permintaan = penduduk Dukcapil.</li>" +
    "<li>Indeks prioritas: weighted overlay 5 parameter raster 100 m (bobot AHP, CR 0,01) di QGIS Graphical Modeler.</li></ul>" +
    "<p><b>Data.</b> Batas desa PPIDS BIG; penduduk Dukcapil Sleman Sem. II 2025; jalan OpenStreetMap; Google Open Buildings v3; " +
    "RS SIRS Kemenkes; DEM Copernicus GLO-30; TomTom Routing API. Proyeksi WGS 84 / UTM 49S.</p>" +
    "<p><b>Catatan.</b> Waktu tempuh dinamis adalah prediksi pola lalu lintas hari kerja, bukan kejadian nyata. " +
    "Hasil agregat per kalurahan dan tidak dimaksudkan sebagai dasar tunggal keputusan menutup atau memindahkan fasilitas.</p>" +
    '<p style="color:#587472;margin:0">Laila Fatmawati · Magister Teknik Geomatika UGM · Final Project SIG 2026<br>Dibuat dengan QGIS + qgis2web (Leaflet) + Plotly.</p></div>';

  // ------------------------------------------------------------ tab & status
  function tab(nama) {
    document.querySelectorAll("#fp-tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.p === nama); });
    document.querySelectorAll(".fp-pane").forEach(function (p) { p.classList.toggle("on", p.id === "p-" + nama); });
    var jadiJam = nama === "jam";
    if (jadiJam !== modeJam) {
      modeJam = jadiJam;
      if (modeJam) {
        semuaTema().forEach(function (l) { if (map.hasLayer(l)) map.removeLayer(l); });
        map.addLayer(lapJam); aturJam(jam);
        if (!document.getElementById("chJam").data) grafikJam();
      } else {
        if (timer) document.getElementById("play").click();
        tampilkanTema();
      }
    }
    if (nama === "stat") setTimeout(grafikStat, 30);
    if (side.classList.contains("min")) { side.classList.remove("min"); document.body.classList.remove("fp-min"); setTimeout(function () { map.invalidateSize(); }, 260); }
    document.getElementById("fp-body").scrollTop = 0;
  }
  document.querySelectorAll("#fp-tabs button").forEach(function (b) { b.onclick = function () { tab(b.dataset.p); }; });
  document.getElementById("fp-toggle").onclick = function () {
    side.classList.toggle("min"); document.body.classList.toggle("fp-min");
    this.textContent = side.classList.contains("min") ? "▴" : "▾";
    setTimeout(function () { map.invalidateSize(); }, 260);
  };

  // RS: ganti kotak merah/biru qgis2web dengan ikon palang (tidak bentrok dengan warna kelas tema);
  // di layar sempit ikon dikecilkan agar tidak menutupi Sleman selatan
  if (LY.rs) {
    var dataRS = LY.rs.toGeoJSON(), ukRS = window.innerWidth <= 800 ? 11 : 16;
    LY.rs.clearLayers();
    LY.rs.options.pointToLayer = function (f, ll) {
      return L.marker(ll, {
        pane: "pane_RSUberIGD41_10", keyboard: false,
        icon: L.divIcon({ className: "fp-rs " + (f.properties.wilayah === "Sleman" ? "in" : "buf"), html: "<i></i>",
                          iconSize: [ukRS, ukRS], iconAnchor: [ukRS / 2, ukRS / 2] })
      });
    };
    LY.rs.addData(dataRS);
  }
  // RS: tooltip nama
  if (LY.rs) LY.rs.eachLayer(function (m) {
    if (m.unbindPopup) m.unbindPopup();
    var p = m.feature.properties;
    m.bindTooltip("<b>" + p.rumah_sakit + "</b><br>" + fmt(p.total_tt, 0) + " tempat tidur", { className: "fp-tip", direction: "top", offset: [0, -6] });
  });
  document.title = "Peta · Akses IGD Sleman";
  // tema awal; ?tab=jam|stat|kal|info membuka tab tertentu (tautan dari Beranda)
  tampilkanTema();
  map.options.zoomSnap = 0.25;          // Sleman mengisi layar lebih pas (terutama di ponsel)
  map.fitBounds(lapJam.getBounds(), { paddingTopLeft: [12, 12], paddingBottomRight: window.innerWidth <= 800 ? [12, 72] : [200, 12] });  // ruang untuk legenda
  var qTab = new URLSearchParams(location.search).get("tab");
  if (qTab && document.getElementById("p-" + qTab)) tab(qTab);
  window.addEventListener("resize", function () { map.invalidateSize(); });
})();
