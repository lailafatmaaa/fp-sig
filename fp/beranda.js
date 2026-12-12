/* Beranda: angka berhitung naik, batang & grafik muncul saat digulir, grafik 24 jam interaktif */
(function () {
  "use strict";
  var B = window.BERANDA || { med: [], puncak: 17 };
  var fmt = function (v, d) { return Number(v).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d }); };

  // 1. angka hero berhitung naik
  document.querySelectorAll(".stat b[data-n]").forEach(function (el) {
    var akhir = parseFloat(el.dataset.n), d = +el.dataset.d, suf = el.dataset.s || "", t0 = null;
    function langkah(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(akhir * e, d).replace("-", "−") + suf;
      if (p < 1) requestAnimationFrame(langkah);
    }
    requestAnimationFrame(langkah);
  });

  // 2. grafik garis 24 jam
  var box = document.getElementById("spark");
  if (box && B.med.length === 24) {
    var svg = box.querySelector("svg"), W = 300, H = 90, pad = 14;
    var mn = Math.min.apply(null, B.med), mx = Math.max.apply(null, B.med);
    var x = function (h) { return 6 + h * (W - 12) / 23; };
    var y = function (v) { return H - pad - (v - mn) / (mx - mn) * (H - pad - 10); };
    var titik = B.med.map(function (v, h) { return x(h).toFixed(1) + "," + y(v).toFixed(1); });
    var ns = "http://www.w3.org/2000/svg";
    svg.innerHTML = '<defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a9a9f" stop-opacity=".35"/>' +
      '<stop offset="1" stop-color="#4a9a9f" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon class="area" points="' + x(0) + "," + (H - pad) + " " + titik.join(" ") + " " + x(23) + "," + (H - pad) + '"/>' +
      '<polyline class="garis" points="' + titik.join(" ") + '"/>' +
      '<circle class="pk" r="4.5" cx="' + x(B.puncak) + '" cy="' + y(B.med[B.puncak]) + '"/>' +
      '<line class="vl" y1="4" y2="' + (H - pad) + '"/><circle class="kur" r="4"/>' +
      [0, 6, 12, 18, 23].map(function (h) {
        return '<text class="sb" x="' + x(h) + '" y="' + (H - 1) + '" text-anchor="middle">' + (h < 10 ? "0" : "") + h + '</text>';
      }).join("");
    var tip = box.querySelector(".tip"), kur = svg.querySelector(".kur"), vl = svg.querySelector(".vl");
    function tunjuk(h) {
      var cx = x(h), cy = y(B.med[h]);
      kur.setAttribute("cx", cx); kur.setAttribute("cy", cy);
      vl.setAttribute("x1", cx); vl.setAttribute("x2", cx);
      tip.style.left = (cx / W * 100) + "%";
      tip.textContent = (h < 10 ? "0" : "") + h + ".00 · " + fmt(B.med[h], 1) + " menit";
    }
    function gerak(ev) {
      var r = box.getBoundingClientRect(), cx = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width * W;
      tunjuk(Math.max(0, Math.min(23, Math.round((cx - 6) / (W - 12) * 23))));
    }
    box.addEventListener("mousemove", gerak);
    box.addEventListener("touchmove", gerak, { passive: true });
    tunjuk(B.puncak);
  }

  // 3. animasi saat kartu terlihat
  var kartu = document.querySelectorAll(".info");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("tampil"); io.unobserve(e.target); } });
    }, { threshold: 0.25 });
    kartu.forEach(function (k) { io.observe(k); });
  } else {
    kartu.forEach(function (k) { k.classList.add("tampil"); });
  }
})();
