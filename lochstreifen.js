// Lochstreifen im Kopf: jede Spalte ist ein Zeichen, jede Zeile ein Bit (oben das höchste).
(() => {
  const NAME = 'quaigonsTiTo';
  const titel = document.querySelector('h1');
  const feld = document.getElementById('lochung');
  const zurueck = document.getElementById('zurueck');
  let codes;

  // Steuerzeichen haben kein Schriftbild und erscheinen als Punkt.
  const zeichen = c => (c < 33 || (c > 126 && c < 161) || c === 173 ? '·' : String.fromCharCode(c));

  titel.textContent = '';
  const buchstaben = [...NAME].map(() => titel.appendChild(document.createElement('span')));
  const loecher = [...NAME].map((_, s) => Array.from({ length: 8 }, (_, z) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.tabIndex = -1;
    b.style.setProperty('--spalte', s);
    b.addEventListener('click', () => { codes[s] ^= 128 >> z; feld.classList.remove('stanzt'); fokus(s, z); zeigen(); });
    b.addEventListener('keydown', e => {
      const [ds, dz] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] || [];
      if (ds === undefined) return;
      e.preventDefault();
      fokus((s + ds + NAME.length) % NAME.length, (z + dz + 8) % 8);
    });
    return feld.appendChild(b);
  }));

  function fokus(s, z) {
    loecher.flat().forEach(b => { b.tabIndex = -1; });
    loecher[s][z].tabIndex = 0;
    loecher[s][z].focus({ preventScroll: true });
  }

  function zeigen() {
    codes.forEach((c, s) => {
      buchstaben[s].textContent = zeichen(c);
      loecher[s].forEach((b, z) => {
        b.setAttribute('aria-pressed', String(Boolean(c & (128 >> z))));
        b.setAttribute('aria-label', `Spalte ${s + 1}, Zeichen ${zeichen(c)}, Bit ${8 - z}`);
      });
    });
    zurueck.hidden = codes.every((c, s) => c === NAME.charCodeAt(s));
  }

  function anfang() { codes = [...NAME].map(z => z.charCodeAt(0)); zeigen(); }
  zurueck.addEventListener('click', () => { anfang(); fokus(0, 0); });
  loecher[0][0].tabIndex = 0;
  feld.classList.add('stanzt');
  anfang();
})();
