/* Ustawienia wspólne dla aplikacji i ankiety dla klientów (Kocie Wakacje).
   Zmieniaj tylko wartości. Ceny w zł za dobę.
   tydzien = dni powszednie, weekend = pt–nd, swieta = święta / wakacje / ferie, dlugi = pobyt od 'dlugiOd' dób (cała doba po tej cenie). */
window.KH = {
  wersja: 46, // zmieniaj razem z wersją aplikacji
  hotel: 'Hotel dla kotów KocieWakacje.pl',
  whatsapp: '48532361800',
  pakiety: [
    { nazwa: 'Spokojny pobyt', tydzien: 85, weekend: 90, swieta: 110, dlugi: 85, dlugiOd: 7,
      opis: 'Własna przestrzeń z dostępem do indywidualnej woliery i antresoli, wzbogacone środowisko, krótki raport dzienny ze zdjęciem.' },
    { nazwa: 'Opieka z uwagą', tydzien: 95, weekend: 105, swieta: 125, dlugi: 95, dlugiOd: 7,
      opis: 'Wszystko ze Spokojnego pobytu, a do tego więcej czasu i uwagi: spacery w szelkach (dla chętnych kotów), dodatkowe zabawy edukacyjne, maty i zabawki węchowe.' },
    { nazwa: 'Opieka indywidualna', tydzien: 110, weekend: 120, swieta: 140, dlugi: 110, dlugiOd: 7,
      opis: 'Dla kotów wymagających szczególnej uwagi lub opieki, np. podawania leków, kotów starszych, po zabiegach lub bardziej wrażliwych, a także dla kotek ciężarnych oraz kotek karmiących razem z kociętami.' }
  ],
  weekendJakSwieta: false, // true = weekend (pt–nd) w krótkich pobytach po stawce świątecznej
  /* krótki pobyt kosztuje zawsze trochę mniej niż 7 dób: każda doba krócej = co najmniej o tyle zł taniej */
  taniejZaDobe: 10,
  hodowla: { nazwa: 'SmigiBri', kod: 'SmigiBri', cena: 70, kod2: 'SmigiBri2', cena2: 60 }, // kod2: pierwszy kot 'cena', drugi i kolejny 'cena2' za dobę // koty z mojej hodowli (klient wpisuje kod rabatowy w ankiecie): stała cena za dobę, bez względu na długość i terminy
  rabatKolejnyKot: [30, 40], // % rabatu: [drugi kot, trzeci i kolejny] w tym samym zgłoszeniu
  barf: 25, // BARF hotelu, zł za dobę
  /* STAWKA ŚWIĄTECZNA ZAWSZE (także przy pobycie 7+ dób). Te dni liczą się same co roku:
     23.12–6.01, Wielkanoc pt–pn, 1–3 maja, Boże Ciało (dzień przed, dzień, dzień po), 14–16 sierpnia, 30.10–3.11.
     Ferie zimowe (woj. śląskie i małopolskie) zmieniają się co roku – dopisz je tutaj (od – do, włącznie, z sobotą przed feriami): */
  ferie: [
    ['2027-01-16', '2027-01-31', 'śląskie'],
    ['2027-02-13', '2027-02-28', 'małopolskie']
  ],
  swietaZawszeOpis: '23.12–6.01, ferie zimowe (woj. śląskie i małopolskie), Wielkanoc (pt–pn), 1–3 maja, Boże Ciało (dzień przed, dzień, dzień po), 14–16 sierpnia, 30.10–3.11',
  /* Okresy po stawce świątecznej tylko przy pobytach krótszych niż 7 dób (od – do, włącznie). Pozostałe dni ustawowo wolne doliczają się same. */
  okresy: [
    ['2027-06-26', '2027-08-31', 'wakacje letnie']
  ]
};

/* ---- liczenie ceny (wspólne) ---- */
(function (K) {
  const DAY = 864e5;
  const dn = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
  const cache = {};
  function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return Date.UTC(y, mo - 1, da) / DAY; }
  function holidays(y) { if (cache[y]) return cache[y]; const s = new Set(), E = easter(y), f = (m, d) => s.add(Date.UTC(y, m - 1, d) / DAY);
    [[1, 1], [1, 6], [5, 1], [5, 3], [8, 15], [11, 1], [11, 11], [12, 24], [12, 25], [12, 26]].forEach(x => f(...x));
    [0, 1, 49, 60].forEach(k => s.add(E + k)); return cache[y] = s; }
  /* dni, w które stawka świąteczna obowiązuje zawsze */
  K.dzienZawsze = function (d) {
    const t = new Date(d * DAY), y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, x = t.getUTCDate(), E = easter(y);
    if ((m === 12 && x >= 23) || (m === 1 && x <= 6)) return true;
    if (d >= E - 2 && d <= E + 1) return true;           // Wielkanoc pt–pn
    if (d >= E + 59 && d <= E + 61) return true;         // Boże Ciało ±1 dzień
    if (m === 5 && x <= 3) return true;                  // 1–3 maja
    if (m === 8 && x >= 14 && x <= 16) return true;      // 14–16 sierpnia
    if ((m === 10 && x >= 30) || (m === 11 && x <= 3)) return true; // 30.10–3.11
    return !!K.dzienFerie(d);
  };
  /* ferie: zwraca nazwy województw albo '' */
  K.dzienFerie = function (d) {
    return (K.ferie || []).filter(o => d >= dn(o[0]) && d <= dn(o[1])).map(o => o[2]).join(', ');
  };
  K.dzienSwiateczny = function (d) {
    if (K.dzienZawsze(d)) return true;
    if (holidays(new Date(d * DAY).getUTCFullYear()).has(d)) return true;
    return (K.okresy || []).some(o => d >= dn(o[0]) && d <= dn(o[1]));
  };
  /* wycena(nazwaPakietu, 'RRRR-MM-DD', 'RRRR-MM-DD') -> {suma, noce, opis:[[ile, rodzaj, cena]]} lub null */
  K.wycena = function (nazwa, from, to) {
    const p = (K.pakiety || []).find(x => x.nazwa === nazwa); if (!p || !from || !to) return null;
    const a = dn(from), z = dn(to), n = z - a; if (n <= 0) return null;
    const grp = {}; let suma = 0, absN = 0;
    for (let d = a; d < z; d++) {
      let r, c;
      if (K.dzienZawsze(d)) { r = 'stawka świąteczna'; c = p.swieta; absN++; }
      else if (p.dlugi && n >= (p.dlugiOd || 7)) { r = 'pobyt ' + (p.dlugiOd || 7) + '+ dób'; c = p.dlugi; }
      else if (K.dzienSwiateczny(d)) { r = K.weekendJakSwieta ? 'weekend / święta / wakacje' : 'święta / wakacje'; c = p.swieta; }
      else { const w = new Date(d * DAY).getUTCDay(); if (w === 5 || w === 6 || w === 0) { if (K.weekendJakSwieta) { r = 'weekend / święta / ferie'; c = p.swieta; } else { r = 'weekend'; c = p.weekend; } } else { r = 'dni powszednie'; c = p.tydzien; } }
      const k = r + '|' + c; grp[k] = (grp[k] || 0) + 1; suma += c;
    }
    /* krótki pobyt nie może wyjść drożej niż 7 dób; dni ze stawką świąteczną "zawsze" nie są obniżane */
    const D7 = p.dlugiOd || 7, absSum = absN * p.swieta, limit = p.dlugi ? absSum + p.dlugi * (D7 - absN) - (K.taniejZaDobe || 0) * (D7 - n) : 0;
    if (limit && n < D7 && absN < n && suma > limit) {
      const rest = Math.max(0, limit - absSum), k = n - absN, opis = [];
      if (absN) opis.push([absN, 'stawka świąteczna', p.swieta]);
      opis.push([k, k + ' dób: ' + rest + ' zł (obniżone, żeby wyszło taniej niż ' + D7 + ' dób)', 0]);
      return { suma: absSum + rest, noce: n, opis };
    }
    return { suma, noce: n, opis: Object.entries(grp).map(([k, ile]) => { const [r, c] = k.split('|'); return [ile, r, +c]; }) };
  };
})(window.KH);
