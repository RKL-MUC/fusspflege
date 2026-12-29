/**
 * Logik für Web-Formular, Pflichtfeld-Validierung, Signature-Pad,
 * 1-Seiten-DIN-A4-Drucksynchronisation & optionale Google-Apps-Script-Übermittlung
 */
(function () {
  "use strict";

  const cfg = window.FUSSPFLEGE_CONFIG || {};
  const CONTACT_EMAIL = cfg.email || "dorota.pawelek.fusspflege@gmail.com";
  const DEFAULT_LOCATION = cfg.defaultLocationPhrase || "im Wohnzentrum ArcheNoris in Gernlinden";

  // DOM-Referenzen: Formular
  const form = document.getElementById("consent-form");
  const chkPedikuere = document.getElementById("chk-pedikuere");
  const chkManikuere = document.getElementById("chk-manikuere");
  const servicesGroup = document.getElementById("services-group");

  const inpVorname = document.getElementById("inp-vorname");
  const inpNachname = document.getElementById("inp-nachname");
  const inpGeburtsdatum = document.getElementById("inp-geburtsdatum");
  const inpZimmer = document.getElementById("inp-zimmer");
  const btnNoRoom = document.getElementById("btn-no-room");

  const chkErschwert = document.getElementById("chk-erschwert");
  const inpErschwertArt = document.getElementById("inp-erschwert-art");

  const inpRechnungName = document.getElementById("inp-rechnung-name");
  const inpRechnungTelefon = document.getElementById("inp-rechnung-telefon");
  const inpRechnungStrasse = document.getElementById("inp-rechnung-strasse");
  const inpRechnungOrt = document.getElementById("inp-rechnung-ort");
  const chkRechnungMail = document.getElementById("chk-rechnung-mail");
  const inpRechnungEmail = document.getElementById("inp-rechnung-email");

  const roleRadios = document.querySelectorAll('input[name="unterzeichnerRolle"]');
  const signerNameWrap = document.getElementById("signer-name-wrap");
  const inpUnterzeichnerName = document.getElementById("inp-unterzeichner-name");
  const btnCopyBillingName = document.getElementById("btn-copy-billing-name");

  const inpOrt = document.getElementById("inp-ort");
  const inpDatum = document.getElementById("inp-datum");

  const chkDatenschutz = document.getElementById("chk-datenschutz");
  const chkSendCopy = document.getElementById("chk-send-copy");
  const copyEmailWrap = document.getElementById("copy-email-wrap");
  const inpCopyEmail = document.getElementById("inp-copy-email");
  const validationBanner = document.getElementById("validation-banner");
  const validationList = document.getElementById("validation-list");
  const submitStatus = document.getElementById("submit-status");

  // Buttons
  const btnTogglePreview = document.getElementById("btn-toggle-preview");
  const btnClosePreview = document.getElementById("btn-close-preview");
  const btnPreviewPrint = document.getElementById("btn-preview-print");
  const btnPrintBlank = document.getElementById("btn-print-blank");
  const btnPrintFilled = document.getElementById("btn-print-filled");
  const btnSubmitDigital = document.getElementById("btn-submit-digital");
  const btnClearSignature = document.getElementById("btn-clear-signature");

  // DOM-Referenzen: DIN-A4-Druckbogen
  const pChkPedikuere = document.getElementById("p-chk-pedikuere");
  const pChkManikuere = document.getElementById("p-chk-manikuere");
  const pVorname = document.getElementById("p-vorname");
  const pNachname = document.getElementById("p-nachname");
  const pGeburtsdatum = document.getElementById("p-geburtsdatum");
  const pZimmer = document.getElementById("p-zimmer");
  const pChkErschwert = document.getElementById("p-chk-erschwert");
  const pErschwertArt = document.getElementById("p-erschwert-art");
  const pRechnungLine1 = document.getElementById("p-rechnung-line1");
  const pRechnungLine2 = document.getElementById("p-rechnung-line2");
  const pChkMail = document.getElementById("p-chk-mail");
  const pRechnungEmail = document.getElementById("p-rechnung-email");
  const pOrtDatum = document.getElementById("p-ort-datum");
  const pSignatureImg = document.getElementById("p-signature-img");
  const pSignatureCaption = document.getElementById("p-signature-caption");

  // ---------------------------------------------------------------------------
  // 1. Einsatzort (?ort=...) & Kontaktdaten initialisieren
  // ---------------------------------------------------------------------------
  function resolveLocationPhrase() {
    const params = new URLSearchParams(window.location.search);
    const rawOrt = (params.get("ort") || "").trim();
    if (!rawOrt) {
      return DEFAULT_LOCATION;
    }
    const lower = rawOrt.toLowerCase();
    const hasPreposition =
      lower.startsWith("im ") ||
      lower.startsWith("in ") ||
      lower.startsWith("am ") ||
      lower.startsWith("an ") ||
      lower.startsWith("bei ") ||
      lower.startsWith("für ") ||
      lower.startsWith("auf ") ||
      lower.startsWith("mobil");
    return hasPreposition ? rawOrt : "bei " + rawOrt;
  }

  const activeLocationPhrase = resolveLocationPhrase();
  document.getElementById("screen-location-phrase").textContent = activeLocationPhrase;
  document.getElementById("print-location-phrase").textContent = activeLocationPhrase;
  document.getElementById("screen-target-email").textContent = CONTACT_EMAIL;
  document.getElementById("p-footer-email").textContent = CONTACT_EMAIL;
  const footerLink = document.getElementById("footer-email-link");
  footerLink.textContent = CONTACT_EMAIL;
  footerLink.href = "mailto:" + CONTACT_EMAIL;

  // ?ort=... Parameter an Datenschutz- & Impressums-Links weitergeben
  if (window.location.search) {
    const privacyHref = "./datenschutz.html" + window.location.search;
    ["link-privacy-top", "link-privacy-inline", "link-privacy-footer"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.href = privacyHref;
    });

    const impressumHref = "./impressum.html" + window.location.search;
    ["link-impressum-top", "link-impressum-footer"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.href = impressumHref;
    });

    const widerrufEl = document.getElementById("link-widerruf-footer");
    if (widerrufEl) {
      widerrufEl.href = "./impressum.html" + window.location.search + "#widerruf";
    }
  }

  // Aktuelles Tagesdatum vorbelegen (TT.MM.JJJJ)
  function formatTodayDE() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();
    return `${dd}.${mm}.${yyyy}`;
  }
  inpDatum.value = formatTodayDE();

  // ---------------------------------------------------------------------------
  // 2. Digitales Unterschriftsfeld (Canvas mit HiDPI & Touch/Pointer-Support)
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("signature-canvas");
  const canvasWrapper = document.getElementById("canvas-wrapper");
  const canvasPlaceholder = document.getElementById("canvas-placeholder");
  const ctx = canvas.getContext("2d");

  let isDrawing = false;
  let hasSignature = false;
  let lastPoint = null;
  let savedSignatureDataUrl = "";

  function resizeSignatureCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const dpr = Math.max(window.devicePixelRatio || 1, 1);
    const prevData = hasSignature ? savedSignatureDataUrl || canvas.toDataURL("image/png") : "";

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#111827";

    if (prevData) {
      const img = new Image();
      img.onload = function () {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = prevData;
    }
  }

  function getCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top
    };
  }

  canvas.addEventListener("pointerdown", function (evt) {
    evt.preventDefault();
    if (canvas.width === 0) {
      resizeSignatureCanvas();
    }
    canvas.setPointerCapture(evt.pointerId);
    isDrawing = true;
    lastPoint = getCanvasCoords(evt);

    ctx.beginPath();
    ctx.arc(lastPoint.x, lastPoint.y, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = "#111827";
    ctx.fill();

    markSignatureDirty();
  });

  canvas.addEventListener("pointermove", function (evt) {
    if (!isDrawing) return;
    evt.preventDefault();
    const pt = getCanvasCoords(evt);
    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPoint = pt;
  });

  function finishStroke(evt) {
    if (!isDrawing) return;
    isDrawing = false;
    lastPoint = null;
    if (evt && canvas.hasPointerCapture && canvas.hasPointerCapture(evt.pointerId)) {
      canvas.releasePointerCapture(evt.pointerId);
    }
    savedSignatureDataUrl = hasSignature ? canvas.toDataURL("image/png") : "";
    syncPrintSheet();
  }

  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", finishStroke);

  function markSignatureDirty() {
    if (!hasSignature) {
      hasSignature = true;
      canvasPlaceholder.hidden = true;
      canvasWrapper.classList.add("has-signature");
    }
  }

  function clearSignature() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasSignature = false;
    savedSignatureDataUrl = "";
    canvasPlaceholder.hidden = false;
    canvasWrapper.classList.remove("has-signature");
    syncPrintSheet();
  }

  btnClearSignature.addEventListener("click", clearSignature);
  window.addEventListener("resize", resizeSignatureCanvas);
  requestAnimationFrame(resizeSignatureCanvas);

  // ---------------------------------------------------------------------------
  // 3. Komfort-Helfer im Formular
  // ---------------------------------------------------------------------------
  // Schnellbutton "Kein Zimmer ('keins')"
  btnNoRoom.addEventListener("click", function () {
    inpZimmer.value = "keins";
    inpZimmer.classList.remove("input-error");
    syncPrintSheet();
  });

  // Auto-Häkchen setzen, wenn Text in bedingte Felder getippt wird
  inpErschwertArt.addEventListener("input", function () {
    if (inpErschwertArt.value.trim() !== "" && !chkErschwert.checked) {
      chkErschwert.checked = true;
    }
    syncPrintSheet();
  });

  inpRechnungEmail.addEventListener("input", function () {
    if (inpRechnungEmail.value.trim() !== "" && !chkRechnungMail.checked) {
      chkRechnungMail.checked = true;
    }
    inpRechnungEmail.classList.remove("input-error");
    if (chkSendCopy && chkSendCopy.checked && inpCopyEmail && !inpCopyEmail.dataset.userEdited) {
      inpCopyEmail.value = inpRechnungEmail.value.trim();
    }
    syncPrintSheet();
  });

  if (chkSendCopy && copyEmailWrap && inpCopyEmail) {
    chkSendCopy.addEventListener("change", function () {
      copyEmailWrap.hidden = !chkSendCopy.checked;
      if (chkSendCopy.checked && !inpCopyEmail.value.trim() && inpRechnungEmail.value.trim()) {
        inpCopyEmail.value = inpRechnungEmail.value.trim();
      }
    });
    inpCopyEmail.addEventListener("input", function () {
      inpCopyEmail.dataset.userEdited = inpCopyEmail.value.trim() ? "1" : "";
      inpCopyEmail.classList.remove("input-error");
    });
  }

  // Rolle des Unterzeichners
  function getSelectedRole() {
    const checked = document.querySelector('input[name="unterzeichnerRolle"]:checked');
    return checked ? checked.value : "Bewohner/in";
  }

  function updateRoleUI() {
    const role = getSelectedRole();
    signerNameWrap.hidden = role === "Bewohner/in";
    syncPrintSheet();
  }

  roleRadios.forEach(function (radio) {
    radio.addEventListener("change", updateRoleUI);
  });

  btnCopyBillingName.addEventListener("click", function () {
    const billingName = inpRechnungName.value.trim();
    if (billingName) {
      inpUnterzeichnerName.value = billingName;
      syncPrintSheet();
    } else {
      inpRechnungName.focus();
    }
  });

  // ---------------------------------------------------------------------------
  // 4. Synchronisation Formular -> DIN-A4-Druckbogen (#print-sheet)
  // ---------------------------------------------------------------------------
  function setPrintCheckbox(el, checked) {
    el.classList.toggle("is-checked", Boolean(checked));
  }

  function collectFormData() {
    const role = getSelectedRole();
    const signerName = role === "Bewohner/in" ? "" : inpUnterzeichnerName.value.trim();
    const ort = inpOrt.value.trim();
    const datum = inpDatum.value.trim();
    const ortDatumCombined = [ort, datum].filter(Boolean).join(", ");

    return {
      einsatzort: activeLocationPhrase,
      pedikuere: chkPedikuere.checked,
      manikuere: chkManikuere.checked,
      vorname: inpVorname.value.trim(),
      nachname: inpNachname.value.trim(),
      geburtsdatum: inpGeburtsdatum.value.trim(),
      zimmer: inpZimmer.value.trim(),
      erschwert: chkErschwert.checked,
      erschwertArt: inpErschwertArt.value.trim(),
      rechnungName: inpRechnungName.value.trim(),
      rechnungStrasse: inpRechnungStrasse.value.trim(),
      rechnungOrt: inpRechnungOrt.value.trim(),
      rechnungTelefon: inpRechnungTelefon.value.trim(),
      rechnungPerMail: chkRechnungMail.checked,
      rechnungEmail: inpRechnungEmail.value.trim(),
      unterzeichnerRolle: role,
      unterzeichnerName: signerName,
      ort: ort,
      datum: datum,
      ortDatum: ortDatumCombined,
      hasSignature: hasSignature,
      signatureDataUrl: hasSignature ? (savedSignatureDataUrl || canvas.toDataURL("image/png")) : "",
      sendCopyToCustomer: Boolean(chkSendCopy && chkSendCopy.checked),
      customerCopyEmail: chkSendCopy && chkSendCopy.checked && inpCopyEmail ? inpCopyEmail.value.trim() : ""
    };
  }

  function syncPrintSheet(blankMode) {
    if (blankMode === true) {
      setPrintCheckbox(pChkPedikuere, false);
      setPrintCheckbox(pChkManikuere, false);
      pVorname.textContent = "";
      pNachname.textContent = "";
      pGeburtsdatum.textContent = "";
      pZimmer.textContent = "";
      setPrintCheckbox(pChkErschwert, false);
      pErschwertArt.textContent = "";
      pRechnungLine1.textContent = "";
      pRechnungLine2.textContent = "";
      setPrintCheckbox(pChkMail, false);
      pRechnungEmail.textContent = "";
      pOrtDatum.textContent = "";
      pSignatureImg.hidden = true;
      pSignatureImg.removeAttribute("src");
      pSignatureCaption.textContent = "Unterschrift (Bewohner/in bzw. Betreuer/in / Angehörige/r)";
      return;
    }

    const d = collectFormData();
    setPrintCheckbox(pChkPedikuere, d.pedikuere);
    setPrintCheckbox(pChkManikuere, d.manikuere);
    pVorname.textContent = d.vorname;
    pNachname.textContent = d.nachname;
    pGeburtsdatum.textContent = d.geburtsdatum;
    pZimmer.textContent = d.zimmer;

    setPrintCheckbox(pChkErschwert, d.erschwert);
    pErschwertArt.textContent = d.erschwertArt;

    // Rechnungsadresse kompakt auf 2 Zeilen verteilen
    const line1Parts = [d.rechnungName, d.rechnungStrasse].filter(Boolean);
    const line2Parts = [
      d.rechnungOrt,
      d.rechnungTelefon ? "Tel.: " + d.rechnungTelefon : ""
    ].filter(Boolean);
    pRechnungLine1.textContent = line1Parts.join(", ");
    pRechnungLine2.textContent = line2Parts.join(" · ");

    setPrintCheckbox(pChkMail, d.rechnungPerMail);
    pRechnungEmail.textContent = d.rechnungEmail;

    pOrtDatum.textContent = d.ortDatum;

    if (d.hasSignature && d.signatureDataUrl) {
      pSignatureImg.src = d.signatureDataUrl;
      pSignatureImg.hidden = false;
    } else {
      pSignatureImg.hidden = true;
      pSignatureImg.removeAttribute("src");
    }

    if (d.unterzeichnerRolle === "Bewohner/in") {
      pSignatureCaption.textContent = "Unterschrift (Bewohner/in)";
    } else if (d.unterzeichnerName) {
      pSignatureCaption.textContent = `Unterschrift (${d.unterzeichnerRolle}: ${d.unterzeichnerName})`;
    } else {
      pSignatureCaption.textContent = `Unterschrift (${d.unterzeichnerRolle})`;
    }
  }

  form.addEventListener("input", function () {
    syncPrintSheet(false);
  });
  form.addEventListener("change", function () {
    syncPrintSheet(false);
  });

  form.addEventListener("reset", function () {
    setTimeout(function () {
      inpDatum.value = formatTodayDE();
      signerNameWrap.hidden = true;
      if (copyEmailWrap) copyEmailWrap.hidden = true;
      if (inpCopyEmail) delete inpCopyEmail.dataset.userEdited;
      clearValidationErrors();
      submitStatus.hidden = true;
      clearSignature();
      syncPrintSheet(false);
    }, 0);
  });

  // ---------------------------------------------------------------------------
  // 5. Pflichtfeld-Validierung
  // ---------------------------------------------------------------------------
  function clearValidationErrors() {
    validationBanner.hidden = true;
    validationList.innerHTML = "";
    document.querySelectorAll(".input-error, .input-error-box").forEach(function (el) {
      el.classList.remove("input-error", "input-error-box");
    });
  }

  function validateForm(requirePrivacyConsent) {
    clearValidationErrors();
    const d = collectFormData();
    const errors = [];
    let firstInvalidEl = null;

    function addError(msg, el, isBox) {
      errors.push(msg);
      if (el) {
        el.classList.add(isBox ? "input-error-box" : "input-error");
        if (!firstInvalidEl) {
          firstInvalidEl = el;
        }
      }
    }

    if (!d.pedikuere && !d.manikuere) {
      addError("Bitte wählen Sie mindestens eine gewünschte Dienstleistung aus (Pediküre und/oder Maniküre).", servicesGroup, true);
    }

    if (!d.vorname) {
      addError("Bitte geben Sie den Vornamen der behandelten Person ein.", inpVorname, false);
    }

    if (!d.nachname) {
      addError("Bitte geben Sie den Nachnamen der behandelten Person ein.", inpNachname, false);
    }

    // Geburtsdatum ist explizit freiwillig -> keine Pflichtprüfung!

    if (!d.zimmer) {
      addError("Bitte geben Sie die Zimmernummer an (falls kein Zimmer vorhanden ist, bitte „keins“ eintragen).", inpZimmer, false);
    }

    if (d.rechnungPerMail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!d.rechnungEmail || !emailRegex.test(d.rechnungEmail)) {
        addError("Für den Rechnungsversand per E-Mail geben Sie bitte eine gültige E-Mail-Adresse an.", inpRechnungEmail, false);
      }
    }

    if (requirePrivacyConsent && !chkDatenschutz.checked) {
      addError("Für die digitale Übermittlung bestätigen Sie bitte kurz den Datenschutz-Hinweis.", chkDatenschutz, false);
    }

    if (requirePrivacyConsent && d.sendCopyToCustomer) {
      const copyEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!d.customerCopyEmail || !copyEmailRegex.test(d.customerCopyEmail)) {
        addError("Für die PDF-Zusendung per E-Mail geben Sie bitte Ihre gültige E-Mail-Adresse ein.", inpCopyEmail, false);
      }
    }

    if (errors.length > 0) {
      errors.forEach(function (err) {
        const li = document.createElement("li");
        li.textContent = err;
        validationList.appendChild(li);
      });
      validationBanner.hidden = false;
      // Falls Vorschau aktiv ist, zurück zum Formular wechseln
      if (document.body.classList.contains("preview-mode")) {
        setPreviewMode(false);
      }
      validationBanner.scrollIntoView({ behavior: "smooth", block: "center" });
      if (firstInvalidEl && typeof firstInvalidEl.focus === "function") {
        firstInvalidEl.focus({ preventScroll: true });
      }
      return false;
    }

    return true;
  }

  // ---------------------------------------------------------------------------
  // 6. Druckvorschau & Drucken (Ausgefüllt + Blanko)
  // ---------------------------------------------------------------------------
  function setPreviewMode(enabled) {
    syncPrintSheet(false);
    document.body.classList.toggle("preview-mode", enabled);
    document.getElementById("preview-notice").hidden = !enabled;
    btnTogglePreview.setAttribute("aria-pressed", String(enabled));
    btnTogglePreview.textContent = enabled
      ? "Zurück zum Formular"
      : "DIN-A4-Druckvorschau anzeigen";

    if (!enabled) {
      requestAnimationFrame(resizeSignatureCanvas);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  btnTogglePreview.addEventListener("click", function () {
    const next = !document.body.classList.contains("preview-mode");
    setPreviewMode(next);
  });

  btnClosePreview.addEventListener("click", function () {
    setPreviewMode(false);
  });

  function triggerFilledPrint() {
    if (!validateForm(false)) {
      return;
    }
    syncPrintSheet(false);
    window.print();
  }

  btnPrintFilled.addEventListener("click", triggerFilledPrint);
  btnPreviewPrint.addEventListener("click", triggerFilledPrint);

  // Blanko-Formular drucken (temporär leer rendern, danach wiederherstellen)
  btnPrintBlank.addEventListener("click", function () {
    syncPrintSheet(true);
    const restoreAfterBlank = function () {
      syncPrintSheet(false);
      window.removeEventListener("afterprint", restoreAfterBlank);
    };
    window.addEventListener("afterprint", restoreAfterBlank);
    window.print();
    setTimeout(restoreAfterBlank, 1000);
  });

  // Falls Nutzer direkt Strg+P drückt, immer aktuellen Stand synchronisieren
  window.addEventListener("beforeprint", function () {
    // Nur synchronisieren, falls nicht gerade absichtlich Blanko gedruckt wird
  });

  // ---------------------------------------------------------------------------
  // 7. Optionale digitale Übermittlung an Google Apps Script (CORS-safe POST)
  // ---------------------------------------------------------------------------
  function showSubmitStatus(type, message) {
    submitStatus.hidden = false;
    submitStatus.className = "submit-status " + (type === "success" ? "is-success" : "is-error");
    submitStatus.textContent = message;
  }

  btnSubmitDigital.addEventListener("click", async function () {
    submitStatus.hidden = true;
    if (!validateForm(true)) {
      return;
    }

    const webhookUrl = (cfg.webhookUrl || "").trim();
    if (!webhookUrl) {
      showSubmitStatus(
        "error",
        "Die digitale Übermittlung ist noch nicht freigeschaltet (webhookUrl in config.js ist noch leer). " +
          "Sie können das Formular aber sofort über „Ausgefülltes Formular drucken / PDF“ ausdrucken oder als PDF speichern und an " +
          CONTACT_EMAIL +
          " senden."
      );
      return;
    }

    const payload = collectFormData();
    const originalLabel = btnSubmitDigital.textContent;
    btnSubmitDigital.disabled = true;
    btnSubmitDigital.textContent = "Wird übermittelt …";

    try {
      // WICHTIG: Content-Type text/plain vermeidet den CORS-OPTIONS-Preflight,
      // den Google Apps Script Web-Apps ablehnen würden.
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("HTTP-Status " + response.status);
      }

      const result = await response.json();
      if (!result || result.ok !== true) {
        throw new Error((result && result.error) || "Unbekannte Antwort vom Server.");
      }

      showSubmitStatus(
        "success",
        "Vielen Dank! Ihre Einverständniserklärung wurde erfolgreich übermittelt. " +
          "Sie können das Dokument zusätzlich über den Button links für Ihre Unterlagen ausdrucken oder als PDF speichern."
      );
    } catch (err) {
      showSubmitStatus(
        "error",
        "Die digitale Übermittlung konnte leider nicht abgeschlossen werden (" +
          err.message +
          "). Bitte nutzen Sie „Ausgefülltes Formular drucken / PDF“."
      );
    } finally {
      btnSubmitDigital.disabled = false;
      btnSubmitDigital.textContent = originalLabel;
    }
  });

  // Initialer Abgleich
  syncPrintSheet(false);
})();
