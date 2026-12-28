/**
 * Konfiguration für das Formular "Einverständniserklärung Dienstleistungen"
 * Dorota Pawelek – Mobile Fußpflege
 */
window.FUSSPFLEGE_CONFIG = {
  // Web-App-URL des bereitgestellten Google Apps Scripts (endet auf /exec).
  // Anleitung zur 3-Klick-Aktivierung siehe: google-apps-script/ANLEITUNG.md
  webhookUrl: "https://script.google.com/macros/s/AKfycbyu5-5iFc1gLuHiQiNZC4ZmZ20Um8DT-wdEi5xn-iPt4WE5sxqlgYcuG2XKT01VSiy3jg/exec",

  // Standard-Einsatzort im Einleitungstext (kann per URL-Parameter ?ort=... überschrieben werden,
  // z. B. ?ort=im+Haus+Sonnenschein oder ?ort=mobil+bei+Ihnen+zu+Hause)
  defaultLocationPhrase: "im Wohnzentrum ArcheNoris in Gernlinden",

  // Kontaktdaten (werden im Formular, im A4-Drucklayout und in Hinweisen verwendet)
  providerName: "Dorota Pawelek Mobile Fußpflege",
  street: "Forellenstraße 17",
  city: "82223 Eichenau",
  phone: "0163 6986255",
  email: "dorota.pawelek.fusspflege@gmail.com",
  taxNumber: "117/257/40923"
};
