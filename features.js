(function () {
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;

  // Thème clair / sombre (mémorisé sur cet appareil)
  try { var saved = localStorage.getItem("bancbi-theme"); if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved); } catch (e) {}
  $("themeBtn").addEventListener("click", function () {
    var cur = root.getAttribute("data-theme");
    if (!cur) cur = (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    var next = cur === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("bancbi-theme", next); } catch (e) {}
  });

  // Partage (WhatsApp ou menu de partage du téléphone)
  var url = location.href.split("#")[0];
  var text = "Votez en ligne pour Banc bi Tivaouane : Pape Moussa Niang ou Diagne Sy Mbengue. Un vote par numéro de téléphone.";
  function share() {
    if (navigator.share) {
      navigator.share({ title: "Banc bi Tivaouane", text: text, url: url }).catch(function () {});
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url), "_blank", "noopener");
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll(".js-share"), function (b) { b.addEventListener("click", share); });

  // Copier le lien
  $("copyBtn").addEventListener("click", function () {
    var note = $("copied");
    function ok() { note.textContent = "Lien copié"; setTimeout(function () { note.textContent = ""; }, 2500); }
    function fallback() {
      var t = document.createElement("input"); t.value = url; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); ok(); } catch (e) { note.textContent = url; }
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, fallback);
    else fallback();
  });

  // Confettis après un vote
  window.bancbiCelebrate = function () {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var colors = ["#c8a04a", "#1d7fc4", "#0e2a5a", "#e0b95c", "#4aa3e6"];
    for (var i = 0; i < 46; i++) {
      var s = document.createElement("span");
      s.className = "confetti";
      s.style.left = Math.random() * 100 + "vw";
      s.style.background = colors[i % colors.length];
      s.style.animationDuration = (1.8 + Math.random() * 1.8) + "s";
      s.style.animationDelay = (Math.random() * 0.4) + "s";
      document.body.appendChild(s);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4500); })(s);
    }
  };
})();
