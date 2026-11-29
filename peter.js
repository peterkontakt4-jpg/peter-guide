// Peter Schmidt, Peptid-Guide, eigene Fassung seit 29.11.2026: Eintragung direkt in Peters Brevo-Liste (nicht mehr in den Newsletter
// von Peptidebestellung), danach ist der Guide sofort offen. Brevo-Formularadresse im Formular als data-brevo (aus newsletter_peter/brevo.json).
// Ist sie leer, ist die Anmeldung ehrlich pausiert: kein E-Mail-Feld, ein Hinweis, der Guide ist trotzdem offen. Alle Pfade sind relativ.
(() => {
  const SCHLUESSEL = 'peter.guide.v1';
  const speicher = {
    lesen() { try { return localStorage.getItem(SCHLUESSEL) === '1'; } catch { return false; } },
    setzen(an) { try { an ? localStorage.setItem(SCHLUESSEL, '1') : localStorage.removeItem(SCHLUESSEL); } catch { /* privates Fenster: dann eben nur für diesen Besuch */ } },
  };

  // Eintragung bei Brevo (Formular-Endpunkt, kein Schlüssel im Browser). Brevo antwortet ohne CORS, deshalb "no-cors".
  async function eintragen(ziel, felder) {
    const daten = new FormData();
    for (const [name, wert] of Object.entries(felder)) daten.append(name, wert);
    daten.append('OPT_IN', '1');
    daten.append('email_address_check', '');
    daten.append('locale', 'de');
    try {
      await fetch(ziel, { method: 'POST', mode: 'no-cors', body: daten });
    } catch {
      throw new Error('Die Verbindung ist gerade unterbrochen. Bitte versuche es gleich noch einmal.');
    }
  }

  function zeigen(feld, text, fehler = false) {
    if (!feld) return;
    feld.hidden = false;
    feld.classList.toggle('fehler', fehler);
    feld.textContent = text;
  }

  // Anmeldeseite
  const formular = document.getElementById('anmeldung');
  if (formular) {
    const meldung = document.getElementById('meldung');
    const knopf = formular.querySelector('button[type=submit]');
    const brevo = JSON.parse(formular.dataset.brevo || '{}');
    const pausiert = !brevo.url;
    if (pausiert) {
      for (const teil of document.querySelectorAll('[data-nur-anmeldung]')) teil.hidden = true;
      document.getElementById('pause').hidden = false;
    }
    if (speicher.lesen()) document.body.classList.add('freigeschaltet');
    formular.addEventListener('submit', async (ereignis) => {
      ereignis.preventDefault();
      meldung.hidden = true;
      if (pausiert) {   // Anmeldung pausiert: nichts wird gespeichert oder verschickt, der Guide ist trotzdem offen
        speicher.setzen(true);
        location.href = 'guide';
        return;
      }
      const werte = new FormData(formular);
      if (werte.get('website')) return;   // Falle für Bots
      const vorname = String(werte.get('vorname') || '').trim();
      const email = String(werte.get('email') || '').trim();
      if (!vorname) return zeigen(meldung, 'Bitte trag deinen Vornamen ein.', true);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return zeigen(meldung, 'Bitte gib eine gültige E-Mail-Adresse ein.', true);
      if (werte.get('consent') !== 'on') return zeigen(meldung, 'Bitte setz das Häkchen, damit ich dir meine Mails schicken darf.', true);
      knopf.disabled = true;
      knopf.textContent = 'Einen Moment …';
      const f = brevo.felder || {};
      const herkunft = new URLSearchParams(location.search).get('v') || 'direkt';
      try {
        await eintragen(brevo.url, {
          [f.email || 'EMAIL']: email,
          [f.vorname || 'FIRSTNAME']: vorname,
          [f.quiz || 'QUIZ']: 'guide_' + herkunft,
          [f.herkunft || 'HERKUNFT']: 'guide_' + herkunft,
        });
        speicher.setzen(true);
        location.href = 'guide?via=anmeldung';
      } catch (fehler) {
        zeigen(meldung, fehler.message, true);
        knopf.disabled = false;
        knopf.textContent = 'Guide öffnen';
      }
    });
  }

  // Wieder sperren (auf beiden Seiten)
  for (const link of document.querySelectorAll('[data-sperren]')) {
    link.addEventListener('click', (ereignis) => {
      ereignis.preventDefault();
      speicher.setzen(false);
      location.href = './';
    });
  }

  // Guide
  if (document.body.dataset.seite === 'guide') {
    const parameter = new URLSearchParams(location.search);
    if (parameter.get('via') === 'anmeldung') {
      speicher.setzen(true);
      history.replaceState(null, '', location.pathname + location.hash);
    }
    if (speicher.lesen() || parameter.get('via') === 'anmeldung') document.body.classList.remove('gesperrt');
    // Ein Ziel, das per Link (#abnehmen) angesteuert wird, gleich aufklappen.
    // Gilt auch für die Sprung-Leiste oben, die auf derselben Seite bleibt.
    const zielOeffnen = () => {
      const ziel = location.hash && document.getElementById(location.hash.slice(1));
      if (ziel && ziel.tagName === 'DETAILS' && !ziel.open) {
        ziel.open = true;
        ziel.scrollIntoView({ block: 'start' });
      }
    };
    zielOeffnen();
    window.addEventListener('hashchange', zielOeffnen);
  }

})();
