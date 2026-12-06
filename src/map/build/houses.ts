import * as THREE from 'three'
import { Builder, type V3, seeded, starShape } from './builder'
import { C, M, MURI } from './materials'
import {
  awning, balcony, band, banner, chimney, cornice, festoonRun, gableBody, gableRoof, garland, hipRoof,
  pilasters, plainDoor, plaque, portone, quoins, signBoard, wallLantern, windowPart, wreath, zoccolo,
} from './parts'
import { crates, gifts, potTree } from './props'
import { pine, santa, sleigh } from './decor'

/*
 * Modelli di casetta.
 * Sistema locale: origine al centro del portone, sulla linea di facciata, a quota 0.
 * La facciata principale guarda verso +Z (la strada), il corpo si estende verso -Z.
 */

/*
 * Tre famiglie architettoniche, una per categoria di postazione:
 *   'casetta'                -> stand enogastronomici (tetto a padiglione, bottega con tende e insegna)
 *   'evento' / 'eventoCorte' -> attrazioni ed eventi (timpano alto sulla strada, tettoia, rosone, stendardi)
 *   'sede'                   -> sede dell'associazione (facciata civica con balcone e frontone)
 * 'campanile' serve ai monumenti e, con i colori giusti, alla Casa di Babbo Natale.
 * 'palco' e 'cartellone' non sono edifici: sono i due richiami che aprono una finestra.
 * 'timpano' serve alle case senza numero messe a mano fra i 'monumenti'.
 */
export type StandModel =
  | 'casetta' | 'evento' | 'eventoCorte' | 'sede' | 'timpano' | 'campanile' | 'palco' | 'cartellone'

export interface HouseParams {
  wall: string
  door: string
  /** colore smaltato della targa con il numero */
  enamel: string
  /** builder delle parti interattive del portone */
  doorBuilder?: Builder
  /** false per gli edifici senza numero (niente targa) */
  numbered?: boolean
  /**
   * Seme delle varianti decorative (tende, persiane, insegna, addobbi): è il numero
   * della postazione, così la stessa casetta resta identica a sé stessa a ogni build
   * ma due stand vicini non sono mai una copia l'uno dell'altro.
   */
  seed?: number
}

export interface HouseInfo {
  /** posizione locale della faccia della targa; null se il modello non ne ha una */
  plaque: V3 | null
  plaqueSize: number
  /** altezza massima del modello */
  top: number
}

/** Ingombro in pianta relativo al portone: x da x0 a x1, profondità d. */
export interface Footprint {
  x0: number
  x1: number
  d: number
}

export const STAND_FOOTPRINT: Record<StandModel, Footprint> = {
  casetta: { x0: -3.4, x1: 3.4, d: 6.4 },
  evento: { x0: -3.6, x1: 3.6, d: 6.8 },
  eventoCorte: { x0: -8.6, x1: 3.6, d: 6.8 },
  timpano: { x0: -3.0, x1: 3.0, d: 7.0 },
  sede: { x0: -3.4, x1: 3.4, d: 7.0 },
  campanile: { x0: -2.1, x1: 2.1, d: 4.2 },
  palco: { x0: -9.3, x1: 3.4, d: 5.8 },
  cartellone: { x0: -2.9, x1: 2.9, d: 2.9 },
}

/** Parte edificata (senza cortili) e quota di gronda: servono per agganciare le luminarie. */
export const STAND_BODY: Record<StandModel, { x0: number; x1: number; eave: number }> = {
  casetta: { x0: -3.4, x1: 3.4, eave: 6.3 },
  evento: { x0: -3.6, x1: 3.6, eave: 5.9 },
  eventoCorte: { x0: -3.6, x1: 3.6, eave: 5.9 },
  timpano: { x0: -3.0, x1: 3.0, eave: 6.6 },
  sede: { x0: -3.4, x1: 3.4, eave: 7.1 },
  campanile: { x0: -2.1, x1: 2.1, eave: 8.6 },
  palco: { x0: -3.7, x1: 3.7, eave: 4.2 },
  cartellone: { x0: -1.6, x1: 1.6, eave: 3.2 },
}

export const fillerEave = (f: FillerSpec) => (f.floors === 2 ? 5.9 : 3.5)

const HP = Math.PI / 2
const deg = (d: number) => (d * Math.PI) / 180

/** Applica `fn` su ciascun lato: retro (z = -d) e fianchi (x = ±w/2), con l'origine al centro del lato. */
function onBack(b: Builder, d: number, fn: () => void) {
  b.at([0, 0, -d], Math.PI, fn)
}
function onSide(b: Builder, side: -1 | 1, w: number, d: number, fn: () => void) {
  b.at([(side * w) / 2, 0, -d / 2], side * HP, fn)
}
function win(b: Builder, x: number, y: number, o: Parameters<typeof windowPart>[1]) {
  b.at([x, y, 0], 0, () => windowPart(b, o))
}

// ---------------------------------------------------------------------------

function timpano(b: Builder, p: HouseParams): HouseInfo {
  const w = 6.0, d = 7.0, G = 3.85, H = G + 2.75, pitch = deg(32)
  const apex = gableBody(b, p.wall, w, d, H, pitch, 'z')
  zoccolo(b, w, d, 0.5)
  pilasters(b, w, d, 0.5, H)
  band(b, w, d, G, 0.14, 0.06)
  for (const z of [0, -d]) b.box(M.trim(), [w + 0.36, 0.2, 0.3], [0, H - 0.04, z])
  for (const x of [-w / 2, w / 2]) b.box(M.trim(), [0.3, 0.2, d + 0.36], [x, H - 0.04, -d / 2])
  const ridge = gableRoof(b, { span: w, length: d, eaveY: H + 0.06, pitch, axis: 'z', center: [0, -d / 2], gableOverhang: 0.38 })
  const oculus = (z: number, flip: boolean) =>
    b.at([0, H + (apex - H) * 0.42, z], flip ? Math.PI : 0, () => {
      b.add(M.trim(), new THREE.TorusGeometry(0.36, 0.08, 6, 20), [0, 0, 0.04])
      b.cyl(M.glass(true), 0.34, 0.34, 0.04, 20, [0, 0, 0], [HP, 0, 0])
      b.box(M.trim(), [0.68, 0.04, 0.04], [0, 0, 0.04])
      b.box(M.trim(), [0.04, 0.68, 0.04], [0, 0, 0.04])
    })
  oculus(0, false)
  oculus(-d, true)
  const top = portone(b, { w: 2.2, h: 3.0, rise: 0.5, color: p.door, lanterns: false, festoon: true, door: p.doorBuilder })
  // senza numero (casa di contorno messa a mano fra i 'monumenti') niente targa
  const plPos: V3 = [0, top + 0.3, 0.02]
  const pl = p.numbered === false ? plPos : plaque(b, plPos, 0.78, 0.45, p.enamel)
  for (const s of [-1, 1]) win(b, s * 2.05, 1.75, { w: 0.68, h: 1.1, grille: true })
  for (const s of [-1, 1]) win(b, s * 1.3, G + 1.3, { w: 0.84, h: 1.45, shutters: true, lit: s === 1, flowers: true })
  chimney(b, [-1.6, H + 0.5, -d * 0.7], 1.6, p.wall)
  onBack(b, d, () => {
    for (const s of [-1, 1]) win(b, s * 1.4, G + 1.3, { w: 0.8, h: 1.35, shutters: true })
  })
  for (const s of [-1, 1] as const)
    onSide(b, s, w, d, () => {
      for (const x of [-1.6, 1.6]) win(b, x, G + 1.3, { w: 0.78, h: 1.35, shutters: true, lit: x > 0 && s > 0 })
      win(b, 0, 1.8, { w: 0.78, h: 1.1, grille: true })
    })
  return { plaque: pl, plaqueSize: 0.35, top: ridge }
}

// ---------------------------------------------------------------------------
// Due modelli senza portone. Il palco è la postazione 7 e ha la sua scheda; il
// cartellone non è una postazione e al clic apre direttamente gli sponsor.

/**
 * Palco della musica (postazione 7): pedana con gradini sulla strada, parapetto
 * con la stella, tenda a strisce, strumenti e la piazzola di Babbo Natale.
 * Niente targa: il numero lo porta il segnaposto, e la fascia resta pulita.
 */
function palco(b: Builder, p: HouseParams): HouseInfo {
  const w = 6.6, d = 4.4, floor = 0.78, H = 3.0
  const fondale = -d + 0.3

  // pedana: cassa scura, tavolato chiaro, due gradini verso la strada
  b.boxOn(M.wood(C.woodDark), [w, floor, d], [0, 0, -d / 2])
  b.boxOn(M.wood(C.wood), [w - 0.26, floor + 0.06, d - 0.26], [0, 0, -d / 2])
  for (const i of [0, 1]) b.boxOn(M.stone(), [3.0, floor * (0.5 + i * 0.5), 0.44], [0, 0, 0.68 - i * 0.44])
  b.box(M.gold(), [w, 0.07, 0.07], [0, floor + 0.04, 0.02])

  /*
   * Sul lato sud della strada la mappa mostra il retro degli edifici, quindi un
   * fondale pieno nasconderebbe proprio la pedana. Resta un parapetto basso, e
   * sopra solo una cimasa stretta con la stella: da dietro si vede il palco, da
   * davanti continua a essere un fondale.
   */
  const hP = 1.05, hC = 2.6
  b.box(M.wall(p.wall), [w - 0.5, hP, 0.2], [0, floor + hP / 2, fondale])
  b.box(M.trim(), [w - 0.36, 0.12, 0.3], [0, floor + hP, fondale])
  b.box(M.wall(p.wall), [2.8, hC - hP, 0.2], [0, floor + (hP + hC) / 2, fondale])
  b.box(M.trim(), [3.0, 0.14, 0.3], [0, floor + hC, fondale])
  for (const sz of [0.12, -0.12] as const)
    b.at([0, floor + hP + (hC - hP) * 0.48, fondale + sz], 0, () => {
      b.extrude(M.gold(), starShape(0.5, 0.22), 0.07, [0, 0, 0], [0, 0, 0], 0.02)
    })
  for (const sx of [-1, 1] as const) banner(b, [sx * 2.1, floor + 0.3, fondale + 0.11], sx > 0 ? C.red : C.pine)

  /*
   * La copertura sta solo sulla metà di fondo: dall'alto — ed è da lì che si
   * guarda la mappa — il tavolato resta scoperto, ed è quello a far capire che
   * è un palco e non l'ennesima casa col tetto.
   */
  const px = w / 2 - 0.3, pz = -1.35
  for (const sx of [-1, 1] as const) {
    b.boxOn(M.wood(C.woodDark), [0.2, H, 0.2], [sx * px, floor, pz])
    b.box(M.wood(C.woodDark), [0.14, 0.14, 1.5], [sx * px, floor + H, pz + 0.6])
  }
  b.box(M.wood(C.woodDark), [w - 0.2, 0.18, 0.18], [0, floor + H, pz])
  /*
   * La tenda sporge verso la strada, non verso il fondale: dal lato da cui si
   * guarda la mappa coprirebbe esattamente il tratto di tavolato che si vede
   * scavalcando il parapetto, ed è l'unica cosa che dice "palco".
   */
  b.at([0, floor + H + 0.18, pz], 0, () => awning(b, w - 0.2, 1.35, 0.42))
  festoonRun(b, px - 0.1, floor + H - 0.12, pz - 0.12)

  // strumenti nel tratto scoperto, dove si vedono: casse ai lati e microfono
  for (const sx of [-1, 1] as const) {
    const x = sx * (w / 2 - 0.8)
    b.boxOn(M.matte('#2b2622'), [0.6, 1.15, 0.48], [x, floor, -2.75], sx * 0.26)
    for (const [y, r] of [[0.82, 0.19], [0.38, 0.12]] as const)
      b.cyl(M.matte('#15120f'), r, r, 0.05, 14, [x + sx * 0.1, floor + y, -2.53], [HP, 0, sx * 0.26])
  }
  b.cyl(M.iron(), 0.24, 0.28, 0.05, 16, [0.5, floor + 0.03, -2.5])
  b.rod(M.iron(), [0.5, floor, -2.5], [0.5, floor + 1.4, -2.5], 0.035, 6)
  b.sphere(M.matte('#2b2622'), 0.11, [0.5, floor + 1.5, -2.45], 1, [1, 1.5, 1])

  // una chitarra appoggiata al parapetto, e abeti ai lati della pedana
  b.at([-1.6, floor + 0.05, fondale + 0.42], 0, () => {
    b.cyl(M.wood('#a8622f'), 0.3, 0.3, 0.1, 18, [0, 0.32, 0], [0.22, 0, 0.1])
    b.box(M.wood(C.woodDark), [0.1, 1.0, 0.07], [0.1, 0.95, 0], [0.22, 0, 0.1])
  })
  /*
   * Gli abeti stanno davanti, ai lati dei gradini, non di fianco alla pedana:
   * sul fianco verso le progressive basse finivano dentro il campanile, che
   * arriva a 39,9 m mentre il palco dichiara di cominciare a 40,1.
   */
  for (const sx of [-1, 1] as const) potTree(b, [sx * 2.95, 0, 0.78], 0.85)

  /*
   * Piazzola di fianco al palco, verso le progressive alte: Babbo Natale con la
   * slitta e i regali, come nel cortile della casa che stava qui prima. Ne
   * occupa anche lo spazio: senza, il tratto fino alla postazione successiva si
   * riempirebbe di una casa di contorno in piu'.
   */
  const fx = -w / 2 - 2.9
  b.boxOn(M.planar('#e8dfcf', 'slab', 3), [5.4, 0.06, 5.6], [fx, 0, -2.8])
  santa(b, [fx + 0.7, 0.06, -2.1], -2.5)
  sleigh(b, [fx - 1.2, 0.06, -3.9], 2.6)
  pine(b, [fx + 1.8, 0.06, -4.6], 2.6, 5, true)
  gifts(b, [fx - 0.6, 0.06, -1.1], 4, 0.9, 31)
  for (const s of [-1, 1]) {
    b.boxOn(M.stone(), [0.3, 0.6, 0.3], [fx + s * 2.6, 0, -0.1])
    b.sphere(M.gold(), 0.09, [fx + s * 2.6, 0.7, -0.1], 1)
  }
  b.box(M.trim(C.white), [5.2, 0.06, 0.06], [fx, 0.42, -0.1])
  for (let i = 0; i < 9; i++) b.boxOn(M.trim(C.white), [0.07, 0.5, 0.07], [fx - 2.6 + 0.4 + i * 0.6, 0, -5.5])
  b.box(M.trim(C.white), [5.2, 0.06, 0.06], [fx, 0.42, -5.5])

  /*
   * Due fari su piantana sul davanti della pedana, accesi di loro come i lampioni
   * della strada: danno un'origine visibile alla luce, che altrimenti sembrava
   * venire dal nulla quando si tocca il palco.
   * Stanno qui e non appesi alla traversa perché lassù sarebbero invisibili: la
   * cimasa centrale copre il centro e la mantovana della tenda copre i lati,
   * proprio dal verso da cui la mappa guarda il palco. Sulla pedana invece
   * sbucano sopra il parapetto e si vedono.
   */
  const fz = pz + 0.25
  for (const sx of [-1, 1] as const) {
    const x = sx * 2.5
    b.cyl(M.iron(), 0.11, 0.28, 0.09, 14, [x, floor + 0.06, fz])
    b.rod(M.iron(), [x, floor + 0.1, fz], [x, floor + 1.6, fz], 0.045, 6)
    b.cyl(M.iron(), 0.16, 0.26, 0.44, 14, [x, floor + 1.78, fz + 0.06], [deg(-34), 0, 0])
    // puntati verso la strada: dalla mappa si vede il dorso del faro, ma il
    // fascio illumina il pubblico, che è come stanno i fari di scena veri
    b.cyl(M.glow(2.2, '#ffd79a'), 0.23, 0.23, 0.05, 16, [x, floor + 1.6, fz + 0.19], [deg(-34), 0, 0])
    b.sphere(M.glow(2.6, '#ffe2ad'), 0.17, [x, floor + 1.56, fz + 0.24], 1, [1, 1, 0.7])
  }

  // niente targa: il numero sta sul segnaposto e la fascia della pedana resta liscia
  return { plaque: null, plaqueSize: 0.35, top: floor + H + 1.1 }
}

/**
 * Cartellone degli sponsor: tavola su due montanti, cornice dorata, tettuccio e
 * i riquadri dei loghi appena accennati. Apre la finestra degli sponsor.
 */
function cartellone(b: Builder, p: HouseParams): HouseInfo {
  const w = 3.3, h = 1.95, base = 1.0
  /*
   * Arretrato sul verde del suo lotto e girato di sghembo rispetto alla strada:
   * sul filo della carreggiata, dritto e grande, sembrava piantato in mezzo al
   * passaggio. L'ingombro dichiarato resta largo quanto prima, così la fila di
   * case non si riorganizza attorno.
   */
  b.at([0.35, 0, -2.05], deg(34), () => {
    // basamento e palo unico al centro
    b.boxOn(M.stone(C.stoneDark), [0.78, 0.42, 0.78], [0, 0, 0])
    b.boxOn(M.wood(C.woodDark), [0.32, base + h * 0.5, 0.32], [0, 0.38, 0])

    // tavola con cornice e pannello chiaro
    signBoard(b, w, h, [0, base + h / 2, 0.08], C.woodDark)
    b.box(M.matte(p.wall), [w - 0.3, h - 0.28, 0.06], [0, base + h / 2, 0.14])

    /*
     * I riquadri dei loghi: a questa scala non si leggerebbero comunque, quindi
     * sono macchie chiare che dicono solo che la tavola è piena di marchi.
     */
    const rnd = seeded(7)
    const cols = 3, rows = 2
    const cw = (w - 0.7) / cols, ch = (h - 0.75) / rows
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = -((cols - 1) * cw) / 2 + c * cw
        const y = base + h / 2 - 0.08 + ((rows - 1) * ch) / 2 - r * ch
        b.box(M.matte(rnd() > 0.5 ? C.white : '#f3e6cd'), [cw * 0.76, ch * 0.6, 0.03], [x, y, 0.17])
      }
    b.box(M.gold(), [w - 0.7, 0.1, 0.04], [0, base + h - 0.26, 0.17])

    // tettuccio spiovente, una lanterna e la ghirlanda
    b.box(M.roof(C.roofAlt), [w + 0.36, 0.12, 0.62], [0, base + h + 0.14, -0.16], [deg(16), 0, 0])
    b.box(M.trim(), [w + 0.4, 0.07, 0.1], [0, base + h + 0.04, 0.17])
    wallLantern(b, [w / 2 - 0.3, base + h - 0.5, 0.16])
    garland(b, [[-w / 2 + 0.2, base + h, 0.17], [0, base + h - 0.24, 0.2], [w / 2 - 0.2, base + h, 0.17]], 0.06)
  })

  return { plaque: null, plaqueSize: 0.3, top: base + h + 0.55 }
}

/** Capanna del presepe con stella cometa. */
function capanna(b: Builder) {
  const wood = M.wood(C.wood)
  const straw = M.matte('#bf9d62', true)
  for (const x of [-1.5, 1.5])
    for (const z of [-1.3, 0.9]) b.boxOn(wood, [0.16, z > 0 ? 2.0 : 2.45, 0.16], [x, 0, z])
  const slope = Math.atan2(0.45, 2.2)
  b.box(straw, [3.6, 0.22, 2.6], [0, 2.38, -0.2], [slope, 0, 0])
  b.box(wood, [3.3, 0.12, 0.12], [0, 2.05, 0.9])
  b.boxOn(M.matte('#d9c08a'), [3.4, 0.08, 2.6], [0, 0, -0.2])
  // mangiatoia
  b.boxOn(wood, [0.9, 0.4, 0.5], [0, 0.08, -0.3])
  b.boxOn(M.matte('#e7cf8e', true), [0.8, 0.1, 0.42], [0, 0.48, -0.3])
  b.sphere(M.matte(C.white), 0.12, [0, 0.6, -0.3], 1, [1.4, 0.8, 1])
  // figure stilizzate
  figure(b, [-0.85, 0.08, -0.2], '#3e5f8a', '#e9e2d0')
  figure(b, [0.85, 0.08, -0.25], '#7a5a3a', '#c9b48e')
  for (const [x, z] of [[-1.2, 0.5], [1.25, 0.55]] as const) b.boxOn(M.matte('#e2c47a', true), [0.6, 0.35, 0.4], [x, 0.08, z])
  b.at([0, 3.15, 0.95], 0, () => {
    b.extrude(M.gold(), starShape(0.42, 0.18), 0.08, [0, 0, 0], [0, 0, 0], 0.02)
    b.box(M.gold(), [0.9, 0.05, 0.05], [-0.65, -0.12, 0], [0, 0, 0.35])
  })
}

function figure(b: Builder, pos: V3, robe: string, veil: string) {
  const [x, y, z] = pos
  b.cyl(M.matte(robe, true), 0.16, 0.3, 1.0, 8, [x, y + 0.5, z])
  b.sphere(M.matte(C.skin), 0.15, [x, y + 1.12, z], 1)
  b.cyl(M.matte(veil, true), 0.13, 0.2, 0.32, 8, [x, y + 1.17, z - 0.03])
}

/**
 * Sede dell'associazione: facciata civica con balcone centrale, stendardi
 * e frontone con la stella dorata che sfonda la linea di gronda.
 */
function sede(b: Builder, p: HouseParams): HouseInfo {
  const w = 6.8, d = 7.0, G = 4.15, H = G + 2.95, pitch = deg(25)
  zoccolo(b, w, d, 0.6)
  b.boxOn(M.wall(p.wall), [w, H, d], [0, 0, -d / 2])
  pilasters(b, w, d, 0.6, H)
  band(b, w, d, G, 0.2, 0.09)
  cornice(b, w, d, H)
  const top = portone(b, { w: 2.5, h: 3.15, rise: 1.15, color: p.door, door: p.doorBuilder, studs: true, festoon: true })
  const pl = plaque(b, [0, top + 0.3, 0.02], 0.86, 0.48, p.enamel)
  // balcone d'onore con portafinestra ad arco
  balcony(b, 3.3, 0.95, G)
  b.at([0, G + 1.09, 0], 0, () => windowPart(b, { w: 1.05, h: 1.9, arch: true, lit: true, sill: false }))
  garland(b, [[-1.6, G + 1.05, 0.98], [-0.8, G + 0.78, 1.0], [0, G + 0.72, 1.0], [0.8, G + 0.78, 1.0], [1.6, G + 1.05, 0.98]], 0.07)
  for (const s of [-1, 1]) banner(b, [s * 2.3, G + 0.35, 0.1], C.goldDark)
  for (const s of [-1, 1]) {
    win(b, s * 2.4, 1.75, { w: 0.8, h: 1.2, grille: true, lit: true })
    b.at([s * 2.4, 0, 0], 0, () => wallLantern(b, [0, 2.95, 0]))
    // abeti in vaso d'onore ai lati dell'ingresso
    potTree(b, [s * 1.85, 0, 0.78], 0.78)
  }
  const ridge = hipRoof(b, { w, d, eaveY: H, pitch, center: [0, -d / 2] })
  // frontone: timpano con la stella, a cavallo della gronda
  b.box(M.trim(), [4.9, 0.2, 0.46], [0, H + 0.1, 0.03])
  const tympanum = new THREE.Shape([new THREE.Vector2(-2.3, 0), new THREE.Vector2(2.3, 0), new THREE.Vector2(0, 1.2)])
  b.extrude(M.wall(p.wall), tympanum, 0.42, [0, H + 0.2, -0.21])
  b.extrude(M.gold(), starShape(0.32, 0.14), 0.08, [0, H + 0.62, 0.21], [0, 0, 0], 0.025)
  chimney(b, [-2.1, H + 0.5, -d * 0.68], 1.5, p.wall)
  onBack(b, d, () => {
    for (const x of [-2.3, 2.3]) win(b, x, 1.8, { w: 0.85, h: 1.15 })
    for (const x of [-2.3, 0, 2.3]) win(b, x, G + 1.3, { w: 0.82, h: 1.35, shutters: true, lit: x === 0 })
  })
  for (const s of [-1, 1] as const)
    onSide(b, s, w, d, () => {
      win(b, 0, 1.8, { w: 0.8, h: 1.1, grille: true })
      win(b, 0, G + 1.3, { w: 0.8, h: 1.35, shutters: true, lit: s > 0 })
    })
  return { plaque: pl, plaqueSize: 0.37, top: ridge }
}

// ---------------------------------------------------------------------------
// Famiglia A — stand enogastronomici: un solo modello per tutta la categoria.

const AWNINGS: [string, string][] = [
  [C.red, C.white],
  [C.pine, C.white],
  [C.redDark, '#f1e3c6'],
  ['#2f6a4d', '#f3e7cd'],
]
const SHUTTERS = [C.shutter, '#7d9a7c', '#8a6a4a', '#5f7f8a']

/**
 * Casetta-bottega: silhouette identica per tutti gli stand (zoccolo, piano terra con
 * vetrine e tende, insegna con il numero, piano superiore con persiane, tetto a padiglione).
 * A cambiare sono i colori presi dai dati (muro, portone) e pochi dettagli scelti dal seme:
 * righe delle tende, colore delle persiane, legno dell'insegna, lato del comignolo,
 * fioriere, abete in vaso e cassette della merce ai lati dell'ingresso.
 */
function casetta(b: Builder, p: HouseParams): HouseInfo {
  const w = 6.8, d = 6.4, G = 4.3, H = 6.3, pitch = deg(27)
  const r = seeded((p.seed ?? 1) * 17 + 5)
  const [a1, a2] = AWNINGS[Math.floor(r() * AWNINGS.length)]
  const shutter = SHUTTERS[Math.floor(r() * SHUTTERS.length)]
  const signWood = r() < 0.5 ? C.woodDark : C.wood
  const side = r() < 0.5 ? -1 : 1
  const flowers = r() < 0.7
  // corpo
  zoccolo(b, w, d, 0.5)
  b.boxOn(M.wall(p.wall), [w, H, d], [0, 0, -d / 2])
  quoins(b, w, d, 0.5, G - 0.15)
  band(b, w, d, G, 0.16, 0.07)
  cornice(b, w, d, H)
  // piano terra: portone con lunetta, due vetrine sotto le tende, insegna illuminata
  portone(b, { w: 2.2, h: 2.8, rise: 0, transom: true, color: p.door, door: p.doorBuilder, frameW: 0.26, studs: true })
  signBoard(b, 2.9, 0.56, [0, 3.33, 0.06], signWood)
  // senza numero (edificio di contorno messo a mano fra i 'monumenti') l'insegna resta vuota
  const plPos: V3 = [0, 3.33, 0.11]
  const pl = p.numbered === false ? plPos : plaque(b, plPos, 0.76, 0.44, p.enamel)
  for (const s of [-1, 1]) {
    b.at([s * 2.25, 1.65, 0], 0, () => {
      windowPart(b, { w: 1.15, h: 1.6, lit: true, frame: p.door })
      awning(b, 1.72, 0.8, 1.32, a1, a2)
    })
    b.at([s * 1.9, 0, 0], 0, () => wallLantern(b, [0, 3.35, 0]))
  }
  festoonRun(b, 3.0, 4.12, 0.1, 0.32)
  // piano superiore
  for (const x of [-2.2, 0, 2.2])
    win(b, x, 5.25, { w: 0.8, h: 1.3, shutters: true, shutterColor: shutter, lit: x === 0, flowers: flowers && x !== 0 })
  // stessa falda per tutti, ma il cotto cambia leggermente di tono da una casetta all'altra
  const ridge = hipRoof(b, { w, d, eaveY: H, pitch, center: [0, -d / 2], color: [C.roof, C.roofWarm, C.roofAlt][Math.floor(r() * 3)] })
  chimney(b, [side * 1.95, H + 0.5, -d * 0.68], 1.4, p.wall)
  // ai lati dell'ingresso: abete in vaso e cassette della merce
  potTree(b, [-side * 2.95, 0, 0.72], 0.8)
  crates(b, [side * 2.9, 0, 0.72], Math.floor(r() * 90) + 7)
  onBack(b, d, () => {
    // metà delle file mostra il retro alla vista principale: anche qui finestre illuminate
    for (const x of [-2.2, 2.2]) win(b, x, 1.8, { w: 0.8, h: 1.1, shutters: true, shutterColor: shutter })
    for (const x of [-2.2, 0, 2.2]) win(b, x, 5.25, { w: 0.8, h: 1.3, shutters: true, shutterColor: shutter, lit: x === 2.2 })
  })
  for (const s of [-1, 1] as const)
    onSide(b, s, w, d, () => {
      win(b, 0, 1.8, { w: 0.8, h: 1.1, grille: true })
      win(b, 0, 5.25, { w: 0.78, h: 1.3, shutters: true, shutterColor: shutter, lit: s > 0 })
    })
  return { plaque: pl, plaqueSize: 0.34, top: ridge }
}

// ---------------------------------------------------------------------------
// Famiglia B — eventi e attrazioni: timpano alto sulla strada, tettoia d'ingresso,
// rosone e stendardi. Due varianti: semplice e con la corte del presepe.

interface EventoOpts {
  /** corte con la capanna del presepe (verso -X) */
  corte?: boolean
  /** campanile a vela sul timpano */
  vela?: boolean
}

function eventoBase(b: Builder, p: HouseParams, o: EventoOpts = {}): HouseInfo {
  const w = 7.2, d = 6.8, H = 5.9, pitch = deg(34)
  const r = seeded((p.seed ?? 1) * 23 + 11)
  const first = r() < 0.5
  const apex = gableBody(b, p.wall, w, d, H, pitch, 'z')
  zoccolo(b, w, d, 0.6)
  pilasters(b, w, d, 0.6, H)
  for (const z of [0, -d]) b.box(M.trim(), [w + 0.42, 0.24, 0.34], [0, H - 0.02, z])
  for (const x of [-w / 2, w / 2]) b.box(M.trim(), [0.34, 0.24, d + 0.42], [x, H - 0.02, -d / 2])
  const ridge = gableRoof(b, {
    span: w, length: d, eaveY: H + 0.1, pitch, axis: 'z', center: [0, -d / 2], gableOverhang: 0.4, color: C.roofAlt,
  })
  // ingresso ad arco sotto la tettoia in legno
  portone(b, { w: 2.5, h: 3.3, rise: 1.2, color: p.door, door: p.doorBuilder, studs: true, lanterns: true })
  const cz = 1.0, cy = 4.15
  for (const s of [-1, 1]) {
    b.box(M.wood(C.woodDark), [0.2, 0.24, cz + 0.22], [s * 2.15, cy - 0.13, cz / 2])
    b.rod(M.wood(C.woodDark), [s * 2.15, cy - 0.34, cz - 0.05], [s * 2.15, cy - 1.2, 0.07], 0.07, 5)
  }
  b.box(M.wood(C.woodDark), [4.7, 0.28, 0.32], [0, cy, cz])
  const slope = Math.atan2(0.38, cz + 0.3)
  b.box(M.roof(), [5.1, 0.14, Math.hypot(cz + 0.3, 0.38)], [0, cy + 0.44, (cz + 0.3) / 2 - 0.1], [slope, 0, 0])
  b.box(M.ridge(), [5.1, 0.12, 0.17], [0, cy + 0.66, -0.12])
  const plPos: V3 = [0, cy, cz + 0.18]
  const pl = p.numbered === false ? plPos : plaque(b, plPos, 0.8, 0.46, p.enamel)
  garland(b, [
    [-2.35, cy + 0.22, cz + 0.2], [-1.2, cy - 0.14, cz + 0.26], [0, cy - 0.24, cz + 0.28],
    [1.2, cy - 0.14, cz + 0.26], [2.35, cy + 0.22, cz + 0.2],
  ], 0.08)
  // finestroni ad arco ai lati dell'ingresso
  for (const s of [-1, 1]) win(b, s * 2.75, 2.15, { w: 0.92, h: 1.7, arch: true, lit: true })
  // rosone sul timpano
  b.at([0, H + (apex - H) * 0.46, 0], 0, () => {
    b.add(M.trim(), new THREE.TorusGeometry(0.6, 0.1, 6, 24), [0, 0, 0.05])
    b.cyl(M.glass(true), 0.58, 0.58, 0.04, 24, [0, 0, 0], [HP, 0, 0])
    for (let i = 0; i < 6; i++) b.box(M.trim(), [1.16, 0.045, 0.05], [0, 0, 0.05], [0, 0, (i * Math.PI) / 6])
    b.cyl(M.trim(), 0.12, 0.12, 0.08, 12, [0, 0, 0.05], [HP, 0, 0])
  })
  // stendardi sul fronte
  for (const s of [-1, 1]) banner(b, [s * 2.75, 4.3, 0.08], (s < 0) === first ? C.redDark : C.pineDark)
  chimney(b, [-2.3, H + 0.4, -d * 0.72], 1.3, p.wall)
  onBack(b, d, () => {
    for (const s of [-1, 1]) win(b, s * 2.3, 3.5, { w: 0.85, h: 1.6, arch: true, lit: true })
  })
  for (const s of [-1, 1] as const)
    onSide(b, s, w, d, () => {
      for (const x of [-1.9, 1.9]) win(b, x, 3.3, { w: 0.8, h: 1.8, arch: true, lit: true })
    })
  if (o.vela) vela(b, p.wall, apex)
  if (o.corte) cortePresepe(b, w)
  return { plaque: pl, plaqueSize: 0.35, top: Math.max(ridge, o.vela ? apex + 1.9 : 0) }
}

const evento = (b: Builder, p: HouseParams) => eventoBase(b, p)
const eventoCorte = (b: Builder, p: HouseParams) => eventoBase(b, p, { corte: true, vela: true })

/** Campanile a vela sul timpano, con campana e croce. */
function vela(b: Builder, wall: string, apex: number) {
  b.at([0, apex - 0.3, -0.25], 0, () => {
    const s = new THREE.Shape([
      new THREE.Vector2(-0.8, 0), new THREE.Vector2(0.8, 0), new THREE.Vector2(0.8, 1.55),
      new THREE.Vector2(0, 2.05), new THREE.Vector2(-0.8, 1.55),
    ])
    const hole = new THREE.Path()
    hole.moveTo(-0.36, 0.45)
    hole.lineTo(0.36, 0.45)
    hole.lineTo(0.36, 1.05)
    hole.absarc(0, 1.05, 0.36, 0, Math.PI, false)
    hole.lineTo(-0.36, 0.45)
    s.holes.push(hole)
    b.extrude(M.wall(wall), s, 0.36, [0, 0, -0.18])
    b.box(M.trim(), [1.75, 0.12, 0.46], [0, 0.4, 0])
    b.cyl(M.matte(C.bronze), 0.08, 0.26, 0.42, 10, [0, 0.95, 0])
    b.sphere(M.matte(C.bronze), 0.08, [0, 1.17, 0], 0)
    b.box(M.gold(), [0.06, 0.5, 0.06], [0, 2.3, 0])
    b.box(M.gold(), [0.3, 0.06, 0.06], [0, 2.4, 0])
  })
}

/** Corte del presepe: selciato, muretto, capanna con la stella, abete e regali. */
function cortePresepe(b: Builder, w: number) {
  const cx = -w / 2 - 2.3
  b.boxOn(M.planar('#e9e0d0', 'slab', 3), [4.5, 0.05, 5.0], [cx, 0, -2.45])
  b.at([cx, 0.05, -2.0], 0, () => capanna(b))
  b.boxOn(M.stone(), [4.4, 0.55, 0.3], [cx, 0, -0.1])
  b.boxOn(M.trim(), [4.5, 0.08, 0.36], [cx, 0.55, -0.1])
  for (const s of [-1, 1]) {
    b.boxOn(M.stone(C.stoneDark), [0.34, 0.9, 0.34], [cx + s * 2.2, 0, -0.1])
    b.sphere(M.gold(), 0.1, [cx + s * 2.2, 1.0, -0.1], 1)
  }
  pine(b, [cx - 1.5, 0.05, -4.4], 2.6, 17, true)
  gifts(b, [cx + 1.5, 0.05, -4.3], 3, 0.85, 23)
}

/** Campanile con portone alla base, orologio, cella campanaria aperta e stella in cima. */
function campanile(b: Builder, p: HouseParams): HouseInfo {
  const w = 4.2, d = 4.2, shaft = 8.6, cell = 2.7
  // fusto
  zoccolo(b, w, d, 0.7)
  b.boxOn(M.wall(p.wall), [w, shaft, d], [0, 0, -d / 2])
  quoins(b, w, d, 0.7, shaft - 0.2)
  band(b, w, d, 4.3, 0.18, 0.08)
  band(b, w, d, shaft, 0.22, 0.1)
  // portone e targa con il numero
  const top = portone(b, { w: 2.0, h: 2.9, rise: 1.0, color: p.door, door: p.doorBuilder, studs: true, festoon: true })
  const plaquePos: V3 = [0, top + 0.32, 0.02]
  const pl = p.numbered === false ? plaquePos : plaque(b, plaquePos, 0.78, 0.45, p.enamel)
  // orologio sulla facciata
  b.at([0, 6.4, 0], 0, () => {
    b.cyl(M.trim(), 0.62, 0.62, 0.06, 28, [0, 0, 0.03], [HP, 0, 0])
    b.add(M.gold(), new THREE.TorusGeometry(0.62, 0.05, 6, 28), [0, 0, 0.07])
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      b.box(M.iron(), [0.04, 0.12, 0.02], [Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0.08], [0, 0, -a])
    }
    b.box(M.iron(), [0.05, 0.4, 0.02], [0, 0.18, 0.1])
    b.box(M.iron(), [0.28, 0.05, 0.02], [0.12, 0, 0.11])
  })
  // finestrelle sul retro e sui fianchi
  onBack(b, d, () => {
    win(b, 0, 2.4, { w: 0.5, h: 1.0, arch: true, sill: false })
    win(b, 0, 6.2, { w: 0.5, h: 1.0, arch: true, sill: false, lit: true })
  })
  for (const s of [-1, 1] as const) onSide(b, s, w, d, () => win(b, 0, 6.2, { w: 0.5, h: 1.0, arch: true, sill: false }))
  // cella campanaria: quattro pareti con un arco aperto
  const y0 = shaft + 0.11
  const faces: [V3, number][] = [[[0, y0, 0], 0], [[0, y0, -d], Math.PI], [[w / 2, y0, -d / 2], HP], [[-w / 2, y0, -d / 2], -HP]]
  for (const [pos, ry] of faces) {
    b.at(pos, ry, () => {
      const wall = new THREE.Shape([
        new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, cell), new THREE.Vector2(-w / 2, cell),
      ])
      const hole = new THREE.Path()
      hole.moveTo(-1.25, 0.25)
      hole.lineTo(1.25, 0.25)
      hole.lineTo(1.25, 1.3)
      hole.absarc(0, 1.3, 1.25, 0, Math.PI, false)
      hole.lineTo(-1.25, 0.25)
      wall.holes.push(hole)
      b.extrude(M.wall(p.wall), wall, 0.35, [0, 0, -0.35])
      b.add(M.trim(), new THREE.TorusGeometry(1.3, 0.07, 5, 18, Math.PI), [0, 1.3, 0.02])
    })
  }
  // campana
  b.box(M.iron(), [w - 0.6, 0.12, 0.12], [0, y0 + 2.1, -d / 2])
  b.cyl(M.matte(C.bronze), 0.16, 0.6, 0.8, 14, [0, y0 + 1.55, -d / 2])
  b.sphere(M.matte(C.bronze), 0.13, [0, y0 + 1.05, -d / 2], 1)
  // cornicione, cuspide e stella
  b.box(M.trim(), [w + 0.5, 0.3, d + 0.5], [0, y0 + cell + 0.15, -d / 2])
  const roofH = 2.6
  b.add(M.roof(C.roofAlt), new THREE.ConeGeometry(w * 0.76, roofH, 4, 1), [0, y0 + cell + 0.3 + roofH / 2, -d / 2], [0, Math.PI / 4, 0])
  // la cuspide finisce a punta: senza la stella il segnaposto scende di tre metri buoni
  const cuspide = y0 + cell + 0.3 + roofH
  return { plaque: pl, plaqueSize: 0.35, top: cuspide + 0.25 }
}

export const STAND_MODELS: Record<StandModel, (b: Builder, p: HouseParams) => HouseInfo> = {
  casetta, evento, eventoCorte, sede, timpano, campanile, palco, cartellone,
}

// ---------------------------------------------------------------------------
// Case di contorno (non interattive), più semplici e dai toni tenui.

export interface FillerSpec {
  w: number
  d: number
  floors: 1 | 2
  roof: 'gx' | 'gz' | 'hip'
  wall: string
  shutter: string
  doorX: number
  seed: number
}

const FILLER_WALLS = [MURI.sabbia, MURI.avorio, MURI.pesca, MURI.crema, MURI.salvia, MURI.beige]
const FILLER_SHUTTERS = [C.shutter, '#7d9a7c', '#8a6a4a', '#5f7f8a']

export function fillerSpec(w: number, seed: number, low = false): FillerSpec {
  const r = seeded(seed)
  const floors: 1 | 2 = low ? (r() < 0.15 ? 2 : 1) : w > 5.4 ? (r() < 0.75 ? 2 : 1) : r() < 0.5 ? 2 : 1
  const roof = (['gx', 'gz', 'hip'] as const)[Math.floor(r() * 3)]
  return {
    w,
    d: 5.4 + r() * 0.9,
    floors,
    roof,
    wall: FILLER_WALLS[Math.floor(r() * FILLER_WALLS.length)],
    shutter: FILLER_SHUTTERS[Math.floor(r() * FILLER_SHUTTERS.length)],
    doorX: (r() - 0.5) * (w - 2.6),
    seed,
  }
}

/** Casa di contorno: origine al centro della facciata. */
export function fillerHouse(b: Builder, f: FillerSpec) {
  const r = seeded(f.seed * 7 + 3)
  const { w, d } = f
  const G = 3.2
  const H = f.floors === 2 ? G + 2.7 : 3.5
  const pitch = deg(26 + r() * 8)
  if (f.roof === 'hip') b.boxOn(M.wall(f.wall), [w, H, d], [0, 0, -d / 2])
  else gableBody(b, f.wall, w, d, H, pitch, f.roof === 'gx' ? 'x' : 'z')
  zoccolo(b, w, d, 0.4)
  if (f.floors === 2) band(b, w, d, G, 0.12, 0.05)
  if (f.roof === 'hip') {
    cornice(b, w, d, H)
    hipRoof(b, { w, d, eaveY: H, pitch, center: [0, -d / 2], color: r() < 0.5 ? C.roof : C.roofWarm })
  } else if (f.roof === 'gx') {
    cornice(b, w, d, H, false)
    gableRoof(b, { span: d, length: w, eaveY: H, pitch, axis: 'x', center: [0, -d / 2], color: r() < 0.5 ? C.roof : C.roofWarm })
  } else {
    for (const z of [0, -d]) b.box(M.trim(), [w + 0.3, 0.18, 0.26], [0, H - 0.04, z])
    gableRoof(b, { span: w, length: d, eaveY: H + 0.05, pitch, axis: 'z', center: [0, -d / 2], color: r() < 0.5 ? C.roof : C.roofAlt })
  }
  const facade = (front: boolean) => {
    const dx = front ? f.doorX : -f.doorX * 0.6
    // la porta sta solo sulla strada: sul retro al suo posto una finestra
    if (front) {
      b.at([dx, 0, 0], 0, () => plainDoor(b, 1.05, 2.3, C.woodDark))
      wreath(b, [dx, 1.56, 0.14], 0.24)
    } else {
      win(b, dx, 1.75, { w: 0.72, h: 1.05, shutters: w > 5.2, shutterColor: f.shutter })
    }
    const other = dx > 0 ? -w / 4 - 0.2 : w / 4 + 0.2
    if (Math.abs(other - dx) > 1.5 && Math.abs(other) < w / 2 - 0.7) win(b, other, 1.75, { w: 0.72, h: 1.05, shutters: w > 5.2, shutterColor: f.shutter })
    if (f.floors === 2) {
      const n = w > 5 ? 2 : 1
      for (let i = 0; i < n; i++) {
        const x = n === 1 ? 0 : (i - 0.5) * (w * 0.46)
        win(b, x, G + 1.25, { w: 0.74, h: 1.25, shutters: true, shutterColor: f.shutter, lit: r() < 0.3, flowers: front && r() < 0.4 })
      }
    }
  }
  facade(true)
  onBack(b, d, () => facade(false))
  // festone sotto la gronda su una casa su due, con o senza fiocchi
  if (r() < 0.5) festoonRun(b, Math.min(w / 2 - 0.5, 2.8), H - 0.52, 0.1, 0.26, r() < 0.55)
  if (r() < 0.6) chimney(b, [(r() - 0.5) * (w - 1.6), H + 0.5, -d * (0.3 + r() * 0.4)], 1.3, f.wall)
  if (r() < 0.5) {
    const s = r() < 0.5 ? -1 : 1
    b.at([s * (w / 2 - 0.9), 0, 0], 0, () => wallLantern(b, [0, 2.4, 0]))
  }
}

