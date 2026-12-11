(function () {
  // Date du scrutin : 27 décembre 2026 à 00h00 (heure du Sénégal = UTC). Modifiez ici pour changer la date.
  var TARGET = Date.UTC(2026, 11, 27, 0, 0, 0);
  var $ = function (id) { return document.getElementById(id); };
  var pad = function (n) { return n < 10 ? "0" + n : String(n); };

  function tick() {
    var diff = TARGET - Date.now();
    if (diff <= 0) {
      $("cdD").textContent = $("cdH").textContent = $("cdM").textContent = $("cdS").textContent = "00";
      $("cdNote").textContent = "C'est le jour J : le 27 décembre 2026";
      return false;
    }
    var s = Math.floor(diff / 1000);
    $("cdD").textContent = String(Math.floor(s / 86400));
    $("cdH").textContent = pad(Math.floor((s % 86400) / 3600));
    $("cdM").textContent = pad(Math.floor((s % 3600) / 60));
    $("cdS").textContent = pad(s % 60);
    return true;
  }
  if (tick()) {
    var t = setInterval(function () { if (!tick()) clearInterval(t); }, 1000);
  }

  // Menu mobile
  var btn = $("menuBtn"), nav = $("nav");
  btn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
  });
})();
