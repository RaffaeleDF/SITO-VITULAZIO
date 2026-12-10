/*
 * Prepara i loghi degli sponsor per il sito.
 *
 * Parte dalla cartella originale (jpg, png, pdf mescolati), e per ognuno:
 *   1. se è un PDF, lo rasterizza con pdftoppm;
 *   2. toglie il bordo vuoto attorno al logo, così loghi disegnati con molto
 *      margine e loghi disegnati stretti finiscono per occupare lo stesso
 *      spazio ottico dentro la loro casella;
 *   3. appiattisce la trasparenza su bianco;
 *   4. rileva il colore di fondo del logo, che diventa il colore della sua
 *      casella: una scansione su carta scura non finisce dentro un riquadro
 *      bianco che la fa sembrare un errore;
 *   5. salva due misure in WebP: una grande per l'ingrandimento a schermo
 *      e una dentro 440x240 per la casella del muro.
 *
 * Il WebP regge le linee nette e il testo dei loghi molto meglio del JPEG a
 * parità di peso, ed è supportato ovunque.
 *
 * La cartella di origine può avere sottocartelle: si leggono tutte. I loghi
 * già presenti in public/sponsor vengono cancellati prima, così la cartella
 * di origine è l'unico elenco valido e un logo tolto non resta online.
 *
 * Uso: node scripts/prepara-sponsor.mjs <cartella-origine>
 * Richiede: python con Pillow, pdftoppm (poppler). Il percorso di python si
 * può cambiare con la variabile d'ambiente PYTHON.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PY = process.env.PYTHON ?? 'D:/PYTHON/python'
const RADICE = path.resolve(fileURLToPath(import.meta.url), '../..')
const USCITA = path.join(RADICE, 'public', 'sponsor')
const ORIGINE = process.argv[2]

if (!ORIGINE) {
  console.error('Serve la cartella dei loghi: node scripts/prepara-sponsor.mjs <cartella>')
  process.exit(1)
}

/*
 * Nomi che nessuna regola generale indovina: sigle, file col nome rovinato
 * e le particelle italiane, che vanno minuscole quando sono preposizioni
 * ("Osteria da Tonino") ma maiuscole quando fanno parte di un cognome
 * ("Farmacia Di Stasio"). Distinguerle a macchina non si può: si elencano.
 */
const CORREZIONI = {
  "DECO' GIUDICIANNI": 'Decò Giudicianni',
  'FRUTTA E VERDURA': 'Frutta e Verdura',
  'il centro del risparmio': 'Il Centro del Risparmio',
  'IL RITROVO DEI GOLOSI': 'Il Ritrovo dei Golosi',
  'LA REGINA DEI MAZZONI': 'La Regina dei Mazzoni',
  'LOGISTICA DI AIEZZA ANGELICA': 'Logistica di Aiezza Angelica',
  'OSTERIA DA TONINO': 'Osteria da Tonino',
  'pane e più': 'Pane e Più',
  'SA.FA': 'Sa.Fa.',
  'MR ROLLY': 'Mr. Rolly',
  '2 PDF LOGO VIALE MAGICO OK': 'Viale Magico',
  'LOGO_NUOVO_REF_GROUP[1]': 'REF Group',
  'LOGO PARENTE SERVICE (2) (1)': 'Parente Service',
  'LOGOCASOLAROOTTICA_INDIRIZZO': 'Casolaro Ottica',
  'logo ecity vettoriale stampa (2)': 'E-City',
  'Ristorante Russocenter.pdf (1)': 'Ristorante Russocenter',
  'Guste colore': 'Guste',
  'SA.FA.': 'Sa.Fa.',
  'BMC': 'BMC',
  'CMF': 'CMF',
  'KM ZERO': 'Km Zero',
  'AMP Biotec - Logo_01': 'AMP Biotec',
  'GRUPPO ALFA LAB. ANALISI': 'Gruppo Alfa Laboratorio Analisi',
  'DITTA GIOVANNI MAESTA\u0027': 'Ditta Giovanni Maestà',
  "CASAPIU' IMMOBILIARE": 'Casapiù Immobiliare',
  'PIZZERIA CHELLALLA': 'Pizzeria Chellalla',
  'INPAL': 'Patronato INPAL',
  // nella cartella completa l'apostrofo finale è diventato "_"
  'DECO_ GIUDICIANNI': 'Decò Giudicianni',
  'CASAPIU_ IMMOBILIARE': 'Casapiù Immobiliare',
  'DITTA GIOVANNI MAESTA_': 'Ditta Giovanni Maestà',
  'DECO MARTINO': 'Decò Martino',
  'A.S.D. OLYMPIA CLUB': 'A.S.D. Olympia Club',
  'DE.GE. GLASS 2023 ok (2)': 'De.Ge. Glass',
  'Dott. cinquegrana fronte': 'Dott. Cinquegrana',
  'Posta_Centrale_con_indirizzo (1)': 'Posta Centrale',
  'ANEM E PIZZ': "Anem e Pizz",
  'ANTONIO E SILVANA': 'Antonio e Silvana',
  'OLIO E BASILICO': 'Olio e Basilico',
  'BODY AND SOUL': 'Body and Soul',
  'MEAT AND BROTHERS': 'Meat and Brothers',
  'BOUTIQUE DE LA FEMME': 'Boutique de la Femme',
  'il fabbricante di gioielli': 'Il Fabbricante di Gioielli',
  'IL PARADISO DI EVA': 'Il Paradiso di Eva',
  'essenza di jo': 'Essenza di Jo',
  'Peccati di Gola': 'Peccati di Gola',
  'STUDIO LEGALE AVV RUSSO': 'Studio Legale Avv. Russo',
  'bro.car': 'Bro.Car',
  'csflm': 'CSFLM',
  'MEGASOUNDI BENINCASA': 'Megasound di Benincasa',
  'IMAGICSTUDIO': 'iMagic Studio',
  'LOGO GY FRA GRE srls': 'Gy.Fra.Gre. Srls',
  // apostrofi diventati "_" nei nomi dei file
  'L_AQUILONE': "L'Aquilone",
  'L_ISOLA CHE NON C_E_': "L'Isola che non c'è",
  'panificio d_elena': "Panificio D'Elena",
  'mm GIOIELLERIA di maria merolillo': 'MM Gioielleria di Maria Merolillo',
  'DF ELETTRODOMESTICI': 'DF Elettrodomestici',
  'js casa': 'JS Casa',
  'LF LORENA FUSCO': 'LF Lorena Fusco',
}

/* Il nome di questo file è arrivato con la codifica rovinata: lo riconosco a parte. */
const ROVINATI = [[/^english\s+caf/i, 'English Cafè']]

/* Parole che restano tutte maiuscole: sigle, non nomi. */
const SIGLE = new Set(['bmc', 'cmf', 'amp', 'ref', 'sa', 'fa', 'inpal', 'bip', 'km'])

const titolo = (s) =>
  s
    .split(/\s+/)
    .map((w) => (SIGLE.has(w.toLowerCase().replace(/\W/g, '')) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ')

function nomeLeggibile(base) {
  if (CORREZIONI[base]) return CORREZIONI[base]
  for (const [re, nome] of ROVINATI) if (re.test(base)) return nome
  const pulito = base
    .replace(/\.pdf$/i, '')
    .replace(/[\[(]\s*\d+\s*[\])]/g, '') // (2), [1]
    .replace(/^logo[\s_-]+/i, '')
    .replace(/[\s_-]+logo$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return titolo(pulito)
}

const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/*
 * Ritaglio e ridimensionamento. Il bordo da togliere si riconosce dai quattro
 * angoli: se concordano è lo sfondo. Se il ritaglio mangia quasi tutto vuol
 * dire che l'immagine è quasi vuota e si lascia com'è.
 */
const SCRIPT_PY = `
import sys
from PIL import Image, ImageChops

src, dst, grande, maxw, maxh = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
im = Image.open(src)
im.load()

if im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info):
    im = im.convert('RGBA')
    box = im.getbbox()  # i pixel trasparenti non contano
    if box:
        im = im.crop(box)
    sfondo = Image.new('RGB', im.size, (255, 255, 255))
    sfondo.paste(im, mask=im.split()[-1])
    im = sfondo
else:
    im = im.convert('RGB')

# Colore di fondo: la mediana della cornice esterna, non i quattro angoli.
# Un logo che tocca un angolo non deve far sembrare colorato uno sfondo bianco.
w, h = im.size
bordo = []
for x in range(0, w, max(1, w // 120)):
    bordo += [im.getpixel((x, 0)), im.getpixel((x, h - 1))]
for y in range(0, h, max(1, h // 120)):
    bordo += [im.getpixel((0, y)), im.getpixel((w - 1, y))]
mediana = tuple(sorted(c[i] for c in bordo)[len(bordo) // 2] for i in range(3))
simili = sum(1 for c in bordo if max(abs(c[i] - mediana[i]) for i in range(3)) <= 20)
uniforme = simili >= 0.85 * len(bordo)

# Se la cornice è tutta uguale è sfondo: si può togliere il vuoto attorno al logo.
if uniforme:
    piano = Image.new('RGB', im.size, mediana)
    diff = ImageChops.difference(im, piano).convert('L')
    box = diff.point(lambda v: 255 if v > 18 else 0).getbbox()
    if box and (box[2] - box[0]) * (box[3] - box[1]) > 0.02 * w * h:
        im = im.crop(box)

# due misure: la casella usa quella piccola, l'ingrandimento scarica la grande
# solo quando qualcuno tocca il logo. thumbnail non ingrandisce mai, quindi i
# file di partenza piccoli restano come sono invece di essere gonfiati.
im.thumbnail((1200, 1200), Image.LANCZOS)
im.save(grande, 'WEBP', quality=82, method=6)
im.thumbnail((maxw, maxh), Image.LANCZOS)
im.save(dst, 'WEBP', quality=86, method=6)
print('%d %d #%02x%02x%02x' % (im.size[0], im.size[1], mediana[0], mediana[1], mediana[2]))
`

const tmp = mkdtempSync(path.join(tmpdir(), 'sponsor-'))
const scriptPy = path.join(tmp, 'conv.py')
writeFileSync(scriptPy, SCRIPT_PY)
// si riparte da zero: solo i .webp generati, niente altro nella cartella
for (const dir of [USCITA, path.join(USCITA, 'grande')]) {
  mkdirSync(dir, { recursive: true })
  for (const f of readdirSync(dir)) if (f.endsWith('.webp')) rmSync(path.join(dir, f))
}

const file = readdirSync(ORIGINE, { recursive: true })
  .map(String)
  .filter((f) => /\.(jpe?g|png|pdf)$/i.test(f))
  .sort()
const elenco = []
const problemi = []
const visti = new Map()

for (const f of file) {
  const base = path.basename(f).replace(/\.(jpe?g|png|pdf)$/i, '').normalize('NFC')
  const nome = nomeLeggibile(base)
  const id = slug(nome)
  // lo stesso sponsor in due sottocartelle: vale il primo, l'altro si segnala
  if (visti.has(id)) {
    problemi.push(`${f}: doppione di ${visti.get(id)}, saltato`)
    continue
  }
  visti.set(id, f)
  const sorgente = path.join(ORIGINE, f)
  let ingresso = sorgente

  try {
    if (/\.pdf$/i.test(f)) {
      const fuori = path.join(tmp, id)
      // -r 200: abbastanza fine da reggere il ridimensionamento successivo
      execFileSync('pdftoppm', ['-png', '-r', '200', '-singlefile', '-f', '1', '-l', '1', sorgente, fuori], { stdio: 'pipe' })
      ingresso = `${fuori}.png`
    }
    const out = path.join(USCITA, `${id}.webp`)
    const grande = path.join(USCITA, 'grande', `${id}.webp`)
    const [w, h, sfondo] = execFileSync(PY, [scriptPy, ingresso, out, grande, '440', '240'], { encoding: 'utf8' }).trim().split(' ')
    elenco.push({ id, nome, file: `sponsor/${id}.webp`, grande: `sponsor/grande/${id}.webp`, sfondo, dim: `${w} ${h}` })
  } catch (e) {
    problemi.push(`${f}: ${String(e.message).split('\n')[0]}`)
  }
}

rmSync(tmp, { recursive: true, force: true })

elenco.sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
writeFileSync(
  path.join(RADICE, 'src', 'data', 'sponsor.json'),
  `${JSON.stringify(
    {
      _nota: 'Generato da scripts/prepara-sponsor.mjs. I loghi stanno in public/sponsor.',
      voci: elenco.map(({ id, nome, file, grande, sfondo }) => ({ id, nome, file, grande, sfondo })),
    },
    null,
    2,
  )}\n`,
)

console.log(`${elenco.length} loghi su ${file.length}`)
for (const p of problemi) console.log(`  non riuscito — ${p}`)
console.log(elenco.map((e) => `${e.nome.padEnd(34)} ${e.dim}`).join('\n'))
