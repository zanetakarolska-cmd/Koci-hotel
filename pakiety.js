/* Ustawienia wspólne dla aplikacji i ankiety dla klientów (Kocie Wakacje).
   Zmieniaj tylko wartości. Ceny w zł za dobę.
   tydzien = dni powszednie, weekend = pt–nd, swieta = święta / wakacje / ferie, dlugi = pobyt od 'dlugiOd' dób (cała doba po tej cenie). */
window.KH = {
  hotel: 'Hotel dla kotów KocieWakacje.pl',
  whatsapp: '48532361800',
  pakiety: [
    { nazwa: 'Spokojny pobyt', tydzien: 85, weekend: 90, swieta: 110, dlugi: 85, dlugiOd: 7,
      opis: 'Własna przestrzeń z dostępem do indywidualnej woliery i antresoli, wzbogacone środowisko, krótki raport dzienny ze zdjęciem.' },
    { nazwa: 'Opieka z uwagą', tydzien: 95, weekend: 105, swieta: 125, dlugi: 95, dlugiOd: 7,
      opis: 'Pakiet dla kotów wymagających szczególnej uwagi lub opieki (np. podawanie leków, koty starsze, po zabiegach lub bardziej wrażliwe).' },
    { nazwa: 'Opieka indywidualna', tydzien: 110, weekend: 120, swieta: 140, dlugi: 110, dlugiOd: 7,
      opis: 'Wszystko z Opieki z uwagą oraz indywidualny plan pobytu, łagodna adaptacja i wsparcie behawioralne.' }
  ],
  weekendJakSwieta: false, // true = weekend (pt–nd) w krótkich pobytach po stawce świątecznej
  /* krótki pobyt kosztuje zawsze trochę mniej niż 7 dób: każda doba krócej = co najmniej o tyle zł taniej */
  taniejZaDobe: 10,
  hodowla: { nazwa: 'SmigiBri', kod: 'SmigiBri', cena: 70 }, // koty z mojej hodowli (klient wpisuje kod rabatowy w ankiecie): stała cena za dobę, bez względu na długość i terminy
  rabatKolejnyKot: 0, // % rabatu dla 2. i kolejnego kota w tym samym zgłoszeniu (szacunek w ankiecie)
  barf: 25, // BARF hotelu, zł za dobę
  /* Okresy liczone po cenie "święta / wakacje / ferie" (od – do, włącznie). Dni ustawowo wolne doliczają się same. */
  okresy: [
    ['2026-12-23', '2027-01-03', 'Boże Narodzenie i Nowy Rok'],
    ['2027-01-16', '2027-01-31', 'ferie zimowe (śląskie)'],
    ['2027-03-25', '2027-03-30', 'Wielkanoc'],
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
  K.dzienSwiateczny = function (d) {
    if (holidays(new Date(d * DAY).getUTCFullYear()).has(d)) return true;
    return (K.okresy || []).some(o => d >= dn(o[0]) && d <= dn(o[1]));
  };
  /* wycena(nazwaPakietu, 'RRRR-MM-DD', 'RRRR-MM-DD') -> {suma, noce, opis:[[ile, rodzaj, cena]]} lub null */
  K.wycena = function (nazwa, from, to) {
    const p = (K.pakiety || []).find(x => x.nazwa === nazwa); if (!p || !from || !to) return null;
    const a = dn(from), z = dn(to), n = z - a; if (n <= 0) return null;
    const grp = {}; let suma = 0;
    for (let d = a; d < z; d++) {
      let r, c;
      if (p.dlugi && n >= (p.dlugiOd || 7)) { r = 'pobyt ' + (p.dlugiOd || 7) + '+ dób'; c = p.dlugi; }
      else if (K.dzienSwiateczny(d)) { r = K.weekendJakSwieta ? 'weekend / święta / ferie' : 'święta / wakacje / ferie'; c = p.swieta; }
      else { const w = new Date(d * DAY).getUTCDay(); if (w === 5 || w === 6 || w === 0) { if (K.weekendJakSwieta) { r = 'weekend / święta / ferie'; c = p.swieta; } else { r = 'weekend'; c = p.weekend; } } else { r = 'dni powszednie'; c = p.tydzien; } }
      const k = r + '|' + c; grp[k] = (grp[k] || 0) + 1; suma += c;
    }
    const D7 = p.dlugiOd || 7, limit = p.dlugi ? p.dlugi * D7 - (K.taniejZaDobe || 0) * (D7 - n) : 0;
    if (limit && n < D7 && suma > limit) {
      return { suma: limit, noce: n, opis: [[n, n + ' dób: cena obniżona, bo taniej niż ' + D7 + ' dób (' + (p.dlugi * D7) + ' zł)', 0]] };
    }
    return { suma, noce: n, opis: Object.entries(grp).map(([k, ile]) => { const [r, c] = k.split('|'); return [ile, r, +c]; }) };
  };
})(window.KH);
