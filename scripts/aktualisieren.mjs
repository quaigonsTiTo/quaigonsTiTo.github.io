// Holt alle öffentlichen Repos, fotografiert die zugehörigen Apps und schreibt die Kacheln in index.html.
import { readFile, writeFile, access } from 'node:fs/promises';
import { chromium } from 'playwright';

const NAME = 'quaigonsTiTo';
const HEIM = `${NAME.toLowerCase()}.github.io`;
const API = process.env.GITHUB_API_URL || 'https://api.github.com';
const FOTO_BASIS = process.env.FOTO_BASIS; // nur zum Testen auf dem eigenen Rechner

const einstellungen = JSON.parse(await readFile('einstellungen.json', 'utf8'));
const html = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function repos() {
  const alle = [];
  for (let seite = 1; ; seite++) {
    const kopf = { accept: 'application/vnd.github+json' };
    if (process.env.GITHUB_TOKEN) kopf.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const antwort = await fetch(`${API}/users/${NAME}/repos?per_page=100&page=${seite}`, { headers: kopf });
    if (!antwort.ok) throw new Error(`GitHub antwortet mit ${antwort.status}`);
    const teil = await antwort.json();
    alle.push(...teil);
    if (teil.length < 100) break;
  }
  const weg = new Set([HEIM, NAME, ...einstellungen.ausblenden].map(n => n.toLowerCase()));
  return alle
    .filter(r => !r.private && !r.fork && !weg.has(r.name.toLowerCase()))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

// Der Projektname als Lochstreifen, ein Zeichen je Spalte.
function streifen(text) {
  let kreise = '';
  const zeichen = [...text].slice(0, 32);
  zeichen.forEach((z, s) => {
    const code = z.codePointAt(0) & 255;
    for (let b = 0; b < 8; b++) if (code & (128 >> b)) kreise += `<circle cx="${s * 7 + 3.5}" cy="${b * 5 + 2.5}" r="2"/>`;
  });
  return `<svg viewBox="0 0 ${zeichen.length * 7} 40" aria-hidden="true">${kreise}</svg>`;
}

async function besuchen(browser, repo) {
  const adresse = /^https:\/\//.test(repo.homepage || '') ? repo.homepage : repo.has_pages ? `https://${HEIM}/${repo.name}/` : null;
  const ergebnis = { adresse: null, titel: null, beschreibung: null, bild: null };
  const datei = `bilder/${repo.name}.jpg`;
  if (adresse) {
    const seite = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1.25, locale: 'de-DE', reducedMotion: 'reduce' });
    try {
      const antwort = await seite.goto(FOTO_BASIS ? `${FOTO_BASIS}/${repo.name}/` : adresse, { waitUntil: 'load', timeout: 45000 });
      if (antwort?.ok()) {
        ergebnis.adresse = adresse;
        // Titel aus dem Quelltext, weil Apps ihn beim Start oft um den Namen der Unterseite ergänzen.
        const quelle = await antwort.text();
        ergebnis.titel = await seite.evaluate(q => new DOMParser().parseFromString(q, 'text/html').title.trim(), quelle);
        await seite.waitForTimeout(2000);
        for (const text of einstellungen.projekte[repo.name]?.klicks || []) {
          await seite.getByRole('button', { name: text }).or(seite.getByRole('link', { name: text })).first()
            .click({ timeout: 5000 }).catch(() => console.warn(`${repo.name}: „${text}“ nicht gefunden`));
          await seite.waitForTimeout(1500);
        }
        await seite.waitForTimeout(1500);
        ergebnis.beschreibung = await seite.evaluate(() => document.querySelector('meta[name=description]')?.content.trim());
        await seite.screenshot({ path: datei, type: 'jpeg', quality: 82 });
      } else if (antwort?.status() !== 404) ergebnis.adresse = adresse;
    } catch (fehler) {
      // Störung beim Laden: verlinken und das letzte Bild behalten.
      ergebnis.adresse = adresse;
      console.warn(`${repo.name}: ${fehler.message.split('\n')[0]}`);
    } finally {
      await seite.close();
    }
  }
  if (ergebnis.adresse && await access(datei).then(() => true, () => false)) ergebnis.bild = datei;
  return ergebnis;
}

function kachel(repo, besuch, stelle) {
  const eigen = einstellungen.projekte[repo.name] || {};
  const titel = eigen.titel || besuch.titel || repo.name;
  const teaser = eigen.teaser || repo.description || besuch.beschreibung;
  const teile = [
    besuch.bild
      ? `<img class="bild" src="${html(besuch.bild)}" width="1280" height="800" alt=""${stelle > 2 ? ' loading="lazy"' : ''}>`
      : '<span class="bild ohne-bild"></span>',
    `<span class="streifen">${streifen(titel)}</span>`,
    `<div class="text"><h3>${html(titel)}</h3>${teaser ? `<p>${html(teaser)}</p>` : ''}${besuch.adresse ? '' : '<p class="status">Noch nicht online</p>'}</div>`,
  ].join('\n      ');
  return besuch.adresse
    ? `    <li><a class="kachel" href="${html(besuch.adresse)}">\n      ${teile}\n    </a></li>`
    : `    <li><div class="kachel">\n      ${teile}\n    </div></li>`;
}

const liste = await repos();
if (!liste.length) throw new Error('Keine Projekte gefunden, die Seite bleibt unverändert.');
const browser = await chromium.launch();
const kacheln = [];
for (const [i, repo] of liste.entries()) {
  kacheln.push(kachel(repo, await besuchen(browser, repo), i));
  console.log(repo.name);
}
await browser.close();

const seite = await readFile('index.html', 'utf8');
const muster = /(<!-- PROJEKTE:ANFANG.*?-->\n)[\s\S]*?(<!-- PROJEKTE:ENDE -->)/;
if (!muster.test(seite)) throw new Error('Die Markierungen PROJEKTE:ANFANG und PROJEKTE:ENDE fehlen in index.html.');
await writeFile('index.html', seite.replace(muster, (_, a, e) => `${a}${kacheln.join('\n')}\n${e}`));
