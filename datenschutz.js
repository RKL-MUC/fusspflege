/**
 * Logik für datenschutz.html:
 * - Rücklink zur Einverständniserklärung (erhält ?ort=... Parameter)
 * - Direktdruck / Lokaler PDF-Export (2 DIN-A4-Seiten)
 * - Eigenständiger Versand der Datenschutzinformation als PDF per E-Mail
 */
(function () {
  "use strict";

  const cfg = window.FUSSPFLEGE_CONFIG || {};
  const CONTACT_EMAIL = cfg.email || "dorota.pawelek.fusspflege@gmail.com";

  // Kontaktdaten synchronisieren
  const bodyEmailEl = document.getElementById("privacy-body-email");
  if (bodyEmailEl) {
    bodyEmailEl.textContent = CONTACT_EMAIL;
    bodyEmailEl.href = "mailto:" + CONTACT_EMAIL;
  }
  const footerEmailEl = document.getElementById("privacy-footer-email");
  if (footerEmailEl) {
    footerEmailEl.textContent = CONTACT_EMAIL;
  }

  // ?ort=... Parameter beim Zurück- & Impressums-Link erhalten
  const search = window.location.search || "";
  if (search) {
    const backUrl = "./index.html" + search;
    const linkTop = document.getElementById("link-back-top");
    const linkBottom = document.getElementById("link-back-bottom");
    if (linkTop) linkTop.href = backUrl;
    if (linkBottom) linkBottom.href = backUrl;

    const impUrl = "./impressum.html" + search;
    const impTop = document.getElementById("link-impressum-top");
    const impBottom = document.getElementById("link-impressum-bottom");
    if (impTop) impTop.href = impUrl;
    if (impBottom) impBottom.href = impUrl;
  }

  // Druckbuttons
  function triggerPrint() {
    window.print();
  }

  const btnPrintTop = document.getElementById("btn-print-privacy-top");
  const btnPrintMain = document.getElementById("btn-print-privacy");
  if (btnPrintTop) btnPrintTop.addEventListener("click", triggerPrint);
  if (btnPrintMain) btnPrintMain.addEventListener("click", triggerPrint);

  // PDF per E-Mail zusenden lassen
  const mailForm = document.getElementById("privacy-mail-form");
  const inpEmail = document.getElementById("inp-privacy-email");
  const inpHp = document.getElementById("inp-privacy-hp");
  const btnSend = document.getElementById("btn-send-privacy-mail");
  const statusEl = document.getElementById("privacy-mail-status");

  function showStatus(type, msg) {
    statusEl.hidden = false;
    statusEl.className = "submit-status " + (type === "success" ? "is-success" : "is-error");
    statusEl.textContent = msg;
  }

  inpEmail.addEventListener("input", function () {
    inpEmail.classList.remove("input-error");
  });

  mailForm.addEventListener("submit", async function (evt) {
    evt.preventDefault();
    statusEl.hidden = true;

    const email = inpEmail.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      inpEmail.classList.add("input-error");
      inpEmail.focus();
      showStatus("error", "Bitte geben Sie eine gültige E-Mail-Adresse ein.");
      return;
    }

    const webhookUrl = (cfg.webhookUrl || "").trim();
    if (!webhookUrl) {
      showStatus(
        "error",
        "Der E-Mail-Versand ist aktuell noch nicht freigeschaltet. Bitte nutzen Sie links „Jetzt ausdrucken / Als PDF speichern“."
      );
      return;
    }

    const origLabel = btnSend.textContent;
    btnSend.disabled = true;
    btnSend.textContent = "Wird gesendet …";

    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({
          action: "send_privacy_pdf",
          email: email,
          website: inpHp ? inpHp.value : ""
        })
      });

      if (!response.ok) {
        throw new Error("HTTP-Status " + response.status);
      }

      const result = await response.json();
      if (!result || result.ok !== true) {
        throw new Error((result && result.error) || "Versand fehlgeschlagen.");
      }

      showStatus(
        "success",
        "Die Datenschutzinformation wurde erfolgreich als PDF an " + email + " gesendet. Bitte prüfen Sie ggf. auch Ihren Spam-Ordner."
      );
      inpEmail.value = "";
    } catch (err) {
      showStatus(
        "error",
        "Der E-Mail-Versand konnte leider nicht abgeschlossen werden (" +
          err.message +
          "). Bitte nutzen Sie „Jetzt ausdrucken / Als PDF speichern“."
      );
    } finally {
      btnSend.disabled = false;
      btnSend.textContent = origLabel;
    }
  });
})();
