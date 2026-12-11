(function () {
  var CANDS = { pape: "Pape Moussa Niang", diagne: "Diagne Sy Mbengue" };
  var cfg = window.BANCBI_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  var show = function (el, on) { el.hidden = !on; };
  var say = function (el, t) { el.textContent = t || ""; show(el, !!t); };

  var configured = cfg.SUPABASE_URL && cfg.SUPABASE_URL.indexOf("COLLER_ICI") === -1;
  var sb = null;
  if (configured && window.supabase) {
    try { sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY); } catch (e) { sb = null; }
  }

  var isOpen = true, voted = false, lastTotal = 0, counts = { pape: 0, diagne: 0 };
  try { if (localStorage.getItem("bancbi-voted") === "1") voted = true; } catch (e) {}

  function validPhone(v) {
    var d = String(v).replace(/\D/g, "");
    if (d.indexOf("00221") === 0) d = d.slice(5);
    else if (d.indexOf("221") === 0 && d.length === 12) d = d.slice(3);
    return /^7[05678]\d{7}$/.test(d);
  }
  function deviceId() {
    var id = null;
    try { id = localStorage.getItem("bancbi-device"); } catch (e) {}
    if (!id || id.length < 16) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
      try { localStorage.setItem("bancbi-device", id); } catch (e) {}
    }
    return id;
  }
  function pct(n, t) { return t ? Math.round((n / t) * 1000) / 10 : 0; }
  function fmt(p) { return String(p).replace(".", ",") + " %"; }

  function setStep() {
    show($("formStart"), isOpen && !voted);
    show($("doneBox"), voted);
    show($("closedMsg"), !isOpen && !voted);
  }

  function renderResults() {
    var t = counts.pape + counts.diagne;
    lastTotal = t;
    $("total").textContent = String(t);
    $("plural").textContent = t > 1 ? "s" : "";
    $("nA").textContent = String(counts.pape);
    $("nB").textContent = String(counts.diagne);
    $("pA").textContent = fmt(pct(counts.pape, t));
    $("pB").textContent = fmt(pct(counts.diagne, t));
    $("barA").style.width = (t ? (counts.pape / t) * 100 : 0) + "%";
    $("barB").style.width = (t ? (counts.diagne / t) * 100 : 0) + "%";
    show($("empty"), t === 0);
    if ($("rowA")) $("rowA").classList.toggle("leading", t > 0 && counts.pape > counts.diagne);
    if ($("rowB")) $("rowB").classList.toggle("leading", t > 0 && counts.diagne > counts.pape);
    $("pill").classList.toggle("closed", !isOpen);
    $("pillText").textContent = isOpen ? "Vote ouvert" : "Vote clos";
    var f = $("final");
    if (isOpen || t === 0) { show(f, false); }
    else {
      f.textContent = counts.pape === counts.diagne ? "Résultat final : égalité."
        : "Résultat final : " + (counts.pape > counts.diagne ? CANDS.pape : CANDS.diagne) + " est élu.";
      show(f, true);
    }
    setStep();
  }

  function loadResults() {
    if (!sb) return;
    sb.rpc("get_results").then(function (r) {
      if (r.error || !r.data) { $("loadNote").textContent = "Résultats inaccessibles. Détail : " + (r.error ? (r.error.message || r.error.code || "erreur") : "aucune donnée"); show($("loadNote"), true); return; }
      show($("loadNote"), false);
      counts = { pape: Number(r.data.pape) || 0, diagne: Number(r.data.diagne) || 0 };
      isOpen = r.data.open !== false;
      renderResults();
    });
  }

  $("formStart").addEventListener("submit", function (e) {
    e.preventDefault();
    var c = (document.querySelector('input[name="choice"]:checked') || {}).value;
    var m = $("phone").value.trim();
    if (!c) { say($("msgStart"), "Choisissez un candidat."); return; }
    if (!validPhone(m)) { say($("msgStart"), "Entrez un numéro sénégalais valide (ex. 77 123 45 67)."); return; }
    if (!sb) { say($("msgStart"), "Le site n'est pas encore configuré."); return; }
    say($("msgStart"), "");
    var btn = $("btnSend"); btn.disabled = true; btn.textContent = "Envoi du vote…";
    sb.rpc("cast_vote", { p_phone: m, p_choice: c, p_device: deviceId() }).then(function (r) {
      if (r.error) {
        var msg = r.error.message || "";
        if (/device_already_voted/.test(msg)) say($("msgStart"), "Cet appareil a déjà voté.");
        else if (/already_voted/.test(msg)) say($("msgStart"), "Ce numéro a déjà voté.");
        else if (/invalid_phone/.test(msg)) say($("msgStart"), "Entrez un numéro sénégalais valide (ex. 77 123 45 67).");
        else if (/closed/.test(msg)) { isOpen = false; renderResults(); }
        else say($("msgStart"), "Le vote n'a pas pu être enregistré. Réessayez.");
        return;
      }
      voted = true;
      try { localStorage.setItem("bancbi-voted", "1"); } catch (e) {}
      setStep(); loadResults();
      if (window.bancbiCelebrate) window.bancbiCelebrate();
    }).then(function () { btn.disabled = false; btn.textContent = "Voter"; });
  });

  renderResults();
  if (!sb) {
    $("loadNote").textContent = window.supabase
      ? "Site non configuré : vérifiez config.js (l'adresse doit commencer par https://)."
      : "La bibliothèque Supabase ne s'est pas chargée. Vérifiez votre connexion internet.";
  } else {
    loadResults();
    setInterval(loadResults, 5000);
  }
})();
