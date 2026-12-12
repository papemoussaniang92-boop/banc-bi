/* Rapport PDF des résultats, généré à la demande avec les chiffres du moment. */
(function () {
  // Pour afficher un taux de participation, mettez le nombre d'électeurs attendus (ex. 500). Sinon laissez null.
  var ELECTEURS_ATTENDUS = null;
  var DATE_CLOTURE_TEXTE = "27 décembre 2026";
  var CANDIDATS = [
    { key: "pape", nom: "Pape Moussa Niang", initiales: "PN", photo: "pape.jpg", rgb: [29, 111, 184] },
    { key: "diagne", nom: "Diagne Sy Mbengue", initiales: "DM", photo: "diagne.jpg", rgb: [154, 106, 0] }
  ];
  var NAVY = [14, 42, 90], GOLD = [200, 160, 74], INK = [17, 32, 58], MUTED = [90, 107, 130], LINE = [217, 225, 236];

  var $ = function (id) { return document.getElementById(id); };
  var btn = $("reportBtn");
  if (!btn) return;
  var cfg = window.BANCBI_CONFIG || {};

  function say(t, ok) { var m = $("reportMsg"); m.textContent = t || ""; m.className = "msg " + (ok ? "ok" : "err"); m.hidden = !t; }

  function fmtDate(d, withTime) {
    var o = { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Dakar" };
    if (withTime) { o.hour = "2-digit"; o.minute = "2-digit"; }
    var s = new Intl.DateTimeFormat("fr-FR", o).format(d);
    return withTime ? s.replace(" à ", " à ") : s;
  }
  function pctStr(n, t) { var p = t ? Math.round((n / t) * 1000) / 10 : 0; return String(p).replace(".", ",") + " %"; }

  function loadImage(src) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = src + (src.indexOf("?") === -1 ? "?v=" + Date.now() : "");
    });
  }

  // Photo ronde en PNG ; si la photo n'existe pas, un rond avec les initiales
  function roundPhoto(c) {
    return loadImage(c.photo).then(function (im) {
      var S = 360, cv = document.createElement("canvas"); cv.width = cv.height = S;
      var x = cv.getContext("2d");
      x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.closePath(); x.clip();
      if (im) {
        var side = Math.min(im.width, im.height);
        var sx = (im.width - side) / 2, sy = Math.max(0, (im.height - side) / 2 - side * 0.1);
        x.drawImage(im, sx, sy, side, side, 0, 0, S, S);
      } else {
        x.fillStyle = "rgb(" + c.rgb.join(",") + ")"; x.globalAlpha = 0.15; x.fillRect(0, 0, S, S); x.globalAlpha = 1;
        x.fillStyle = "rgb(" + c.rgb.join(",") + ")"; x.font = "bold 130px Helvetica, Arial, sans-serif";
        x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(c.initiales, S / 2, S / 2 + 6);
      }
      return cv.toDataURL("image/png");
    });
  }

  function logoPng() {
    return loadImage("logo.jpg").then(function (im) {
      if (!im) return null;
      var cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height;
      cv.getContext("2d").drawImage(im, 0, 0); return cv.toDataURL("image/png");
    });
  }

  // Cachet rond avec texte en arc
  function stampPng(dateText) {
    var S = 640, cv = document.createElement("canvas"); cv.width = cv.height = S;
    var x = cv.getContext("2d"), cx = S / 2, cy = S / 2, ink = "#1b3f9a";
    x.translate(cx, cy); x.rotate(-0.2); x.translate(-cx, -cy);
    x.strokeStyle = ink; x.fillStyle = ink; x.globalAlpha = 0.88;
    x.lineWidth = 14; x.beginPath(); x.arc(cx, cy, 300, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 270, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.arc(cx, cy, 168, 0, Math.PI * 2); x.stroke();
    function arc(text, r, bottom, font) {
      x.font = font; x.textAlign = "center"; x.textBaseline = "alphabetic";
      var sp = 6, ws = [], tot = 0, i;
      for (i = 0; i < text.length; i++) { var w = x.measureText(text[i]).width + sp; ws.push(w); tot += w; }
      var ang = -tot / r / 2;
      for (i = 0; i < text.length; i++) {
        var a = ang + ws[i] / r / 2; ang += ws[i] / r;
        x.save(); x.translate(cx, cy);
        if (!bottom) { x.rotate(a); x.fillText(text[i], 0, -r); }
        else { x.rotate(-a); x.fillText(text[i], 0, r); }
        x.restore();
      }
    }
    arc("BANC BI TIVAOUANE", 196, false, "bold 58px Helvetica, Arial, sans-serif");
    arc("SCRUTIN EN LIGNE 2026", 244, true, "bold 40px Helvetica, Arial, sans-serif");
    x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "bold 46px Helvetica, Arial, sans-serif"; x.fillText("RÉSULTATS", cx, cy - 52);
    x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 130, cy - 20); x.lineTo(cx + 130, cy - 20); x.stroke();
    x.font = "bold 40px Helvetica, Arial, sans-serif"; x.fillText(dateText, cx, cy + 22);
    x.beginPath(); x.moveTo(cx - 130, cy + 54); x.lineTo(cx + 130, cy + 54); x.stroke();
    x.font = "bold 34px Helvetica, Arial, sans-serif"; x.fillText("TIVAOUANE", cx, cy + 98);
    return cv.toDataURL("image/png");
  }

  function fetchResults() {
    var configured = cfg.SUPABASE_URL && cfg.SUPABASE_URL.indexOf("COLLER_ICI") === -1;
    if (!configured || !window.supabase) return Promise.reject(new Error("config"));
    var sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    return sb.rpc("get_results").then(function (r) {
      if (r.error || !r.data) throw new Error("rpc");
      return { pape: Number(r.data.pape) || 0, diagne: Number(r.data.diagne) || 0, open: r.data.open !== false };
    });
  }

  function build(res, photos, logo, now) {
    var jsPDF = window.jspdf.jsPDF, doc = new jsPDF({ unit: "mm", format: "a4" });
    var W = 210, M = 14, total = res.pape + res.diagne;
    var fill = function (c) { doc.setFillColor(c[0], c[1], c[2]); };
    var stroke = function (c) { doc.setDrawColor(c[0], c[1], c[2]); };
    var color = function (c) { doc.setTextColor(c[0], c[1], c[2]); };
    function rrect(x, y, w, h, r, st) { doc.roundedRect(x, y, w, h, r, r, st); }

    // En-tête
    fill(NAVY); doc.rect(0, 0, W, 46, "F");
    fill(GOLD); doc.rect(0, 46, W, 2, "F");
    if (logo) doc.addImage(logo, "PNG", M, 8, 30, 30);
    color([255, 255, 255]); doc.setFont("helvetica", "bold"); doc.setFontSize(21);
    doc.text("RAPPORT DES RÉSULTATS", 50, 21);
    doc.setFont("helvetica", "normal"); doc.setFontSize(12);
    doc.text("Banc bi Tivaouane - Scrutin en ligne 2026", 50, 29);
    color(GOLD); doc.setFont("helvetica", "bold"); doc.setFontSize(10);
    doc.text("RÉSULTATS EN TEMPS RÉEL", 50, 37);

    // Informations
    var y = 58;
    var info = [
      ["Rapport généré le", fmtDate(now, true)],
      ["Statut du scrutin", res.open ? "En cours" : "Clôturé"],
      ["Date de fin du scrutin", DATE_CLOTURE_TEXTE],
      ["Votes exprimés", String(total)]
    ];
    if (ELECTEURS_ATTENDUS) {
      info.push(["Taux de participation", pctStr(total, ELECTEURS_ATTENDUS) + " (" + total + " sur " + ELECTEURS_ATTENDUS + " électeurs attendus)"]);
    }
    doc.setFontSize(10.5);
    info.forEach(function (row) {
      color(MUTED); doc.setFont("helvetica", "normal"); doc.text(row[0], M, y);
      color(INK); doc.setFont("helvetica", "bold"); doc.text(row[1], M + 52, y);
      stroke(LINE); doc.setLineWidth(0.2); doc.line(M, y + 2.5, W - M, y + 2.5);
      y += 8;
    });

    // En tête
    y += 2;
    var lead = null;
    if (total === 0) lead = { t: "Aucun vote enregistré pour l'instant", s: "Le classement apparaîtra dès le premier vote." };
    else if (res.pape === res.diagne) lead = { t: "Égalité parfaite", s: res.pape + " voix chacun (" + pctStr(res.pape, total) + ")." };
    else {
      var w = res.pape > res.diagne ? CANDIDATS[0] : CANDIDATS[1], n = res[w.key];
      lead = { t: (res.open ? "EN TÊTE : " : "ÉLU : ") + w.nom, s: n + " voix sur " + total + " votes exprimés, soit " + pctStr(n, total) + "." };
    }
    fill([253, 246, 228]); rrect(M, y, W - 2 * M, 22, 3, "F");
    fill(GOLD); doc.rect(M, y, 2.5, 22, "F");
    color(INK); doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.text(lead.t, M + 8, y + 9.5);
    color(MUTED); doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.text(lead.s, M + 8, y + 16.5);
    y += 29;

    // Candidats
    var cw = (W - 2 * M - 8) / 2, ch = 82;
    CANDIDATS.forEach(function (c, i) {
      var x0 = M + i * (cw + 8), n = res[c.key], isLead = total > 0 && n > res[CANDIDATS[1 - i].key];
      fill([255, 255, 255]); stroke(isLead ? GOLD : LINE); doc.setLineWidth(isLead ? 0.9 : 0.3); rrect(x0, y, cw, ch, 4, "FD");
      doc.addImage(photos[i], "PNG", x0 + cw / 2 - 17, y + 7, 34, 34);
      stroke(c.rgb); doc.setLineWidth(1); doc.circle(x0 + cw / 2, y + 24, 17, "S");
      color(INK); doc.setFont("helvetica", "bold"); doc.setFontSize(13.5); doc.text(c.nom, x0 + cw / 2, y + 49, { align: "center" });
      color(c.rgb); doc.setFontSize(26); doc.text(pctStr(n, total), x0 + cw / 2, y + 62, { align: "center" });
      color(MUTED); doc.setFont("helvetica", "normal"); doc.setFontSize(10.5);
      doc.text(n + (n > 1 ? " voix" : " voix") + " - taux des voix exprimées", x0 + cw / 2, y + 69, { align: "center" });
      fill(LINE); rrect(x0 + 10, y + 75, cw - 20, 4, 2, "F");
      if (total > 0 && n > 0) { fill(c.rgb); rrect(x0 + 10, y + 75, Math.max(3, (cw - 20) * n / total), 4, 2, "F"); }
      if (isLead) {
        fill(GOLD); rrect(x0 + cw - 27, y + 4, 23, 6.5, 3, "F");
        color([26, 20, 5]); doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.text(res.open ? "EN TÊTE" : "ÉLU", x0 + cw - 15.5, y + 8.6, { align: "center" });
      }
    });
    y += ch + 8;

    // Barre globale
    color(INK); doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.text("Répartition des voix", M, y);
    y += 4; fill(LINE); rrect(M, y, W - 2 * M, 8, 4, "F");
    if (total > 0) {
      var wa = (W - 2 * M) * res.pape / total;
      if (res.pape > 0) { fill(CANDIDATS[0].rgb); rrect(M, y, Math.max(4, wa), 8, 4, "F"); }
      if (res.diagne > 0) { fill(CANDIDATS[1].rgb); rrect(M + wa - (res.pape > 0 ? 4 : 0), y, (W - 2 * M) - wa + (res.pape > 0 ? 4 : 0), 8, 4, "F"); }
    }
    y += 15;
    color(MUTED); doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
    var note = "Règles du scrutin : un numéro de téléphone sénégalais ne vote qu'une fois et un téléphone ne vote qu'une fois. Les chiffres de ce rapport ont été lus en direct sur la base des votes au moment de sa génération et peuvent évoluer tant que le scrutin est en cours.";
    doc.text(doc.splitTextToSize(note, W - 2 * M), M, y);

    // Cachet et signature
    var sy = 246;
    color(INK); doc.setFont("helvetica", "normal"); doc.setFontSize(10.5);
    doc.text("Fait à Tivaouane, le " + fmtDate(now, false), M, sy);
    stroke(MUTED); doc.setLineWidth(0.3); doc.line(M, sy + 28, M + 62, sy + 28);
    color(MUTED); doc.setFontSize(9); doc.text("Signature du responsable du scrutin", M, sy + 33);
    doc.addImage(stampPng(new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Africa/Dakar" }).format(now)), "PNG", W - M - 50, sy - 8, 46, 46);

    // Pied de page
    fill(NAVY); doc.rect(0, 287, W, 10, "F");
    color([255, 255, 255]); doc.setFontSize(8.5); doc.setFont("helvetica", "normal");
    doc.text("Banc bi Tivaouane - Rapport généré automatiquement le " + fmtDate(now, true), W / 2, 293, { align: "center" });
    return doc;
  }

  btn.addEventListener("click", function () {
    if (!window.jspdf) { say("Le module PDF ne s'est pas chargé. Vérifiez votre connexion et rechargez la page."); return; }
    btn.disabled = true; say("Préparation du rapport…", true);
    fetchResults().then(function (res) {
      return Promise.all([Promise.all(CANDIDATS.map(roundPhoto)), logoPng()]).then(function (a) {
        var now = new Date(), doc = build(res, a[0], a[1], now);
        var p = function (n) { return n < 10 ? "0" + n : String(n); };
        var name = "Rapport-Banc-bi-Tivaouane-" + now.getUTCFullYear() + "-" + p(now.getUTCMonth() + 1) + "-" + p(now.getUTCDate()) + "-" + p(now.getUTCHours()) + "h" + p(now.getUTCMinutes()) + ".pdf";
        doc.save(name);
        say("Rapport téléchargé : " + name, true);
      });
    }).catch(function (e) {
      say(e && e.message === "config" ? "Le site n'est pas encore configuré." : "Impossible de lire les résultats pour le moment. Réessayez dans un instant.");
    }).then(function () { btn.disabled = false; });
  });
})();
