/**
 * Logik für impressum.html:
 * - Kontaktdaten aus config.js übernehmen
 * - ?ort=... Parameter bei Navigation beibehalten
 * - Druckbutton
 */
(function () {
  "use strict";

  const cfg = window.FUSSPFLEGE_CONFIG || {};
  const CONTACT_EMAIL = cfg.email || "dorota.pawelek.fusspflege@gmail.com";

  const emailLink1 = document.getElementById("impressum-email-1");
  if (emailLink1) {
    emailLink1.textContent = CONTACT_EMAIL;
    emailLink1.href = "mailto:" + CONTACT_EMAIL;
  }

  ["impressum-email-2", "impressum-email-3", "impressum-footer-email"].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.textContent = CONTACT_EMAIL;
  });

  const search = window.location.search || "";
  if (search) {
    const backHref = "./index.html" + search;
    const privacyHref = "./datenschutz.html" + search;
    ["link-back-top", "link-back-bottom"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.href = backHref;
    });
    ["link-privacy-top", "link-privacy-bottom"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.href = privacyHref;
    });
  }

  const btnPrint = document.getElementById("btn-print-impressum-top");
  if (btnPrint) {
    btnPrint.addEventListener("click", function () {
      window.print();
    });
  }
})();
