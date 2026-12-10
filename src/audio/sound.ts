/*
 * Identità sonora di "Natale 'Ndo Purton".
 *
 * Tutto è sintetizzato al volo con la Web Audio API: nessun file da scaricare,
 * nessuna dipendenza, nessuna latenza di decodifica. Il timbro è quello di una
 * piccola campana di bronzo colpita piano — parziali leggermente inarmoniche,
 * attacco percussivo, coda che si spegne da sé — tenuto nel registro caldo fra
 * 350 e 1100 Hz, lontano dalla banda 2-5 kHz che affatica l'orecchio.
 *
 * Tutte le note stanno nella pentatonica di Fa. È una scelta pratica, non
 * estetica: due suoni che partono insieme non possono stridere, quindi
 * l'accavallamento non è un caso da evitare ma una cosa che suona bene da sé.
 */

/** nomi degli eventi sonori; la gerarchia è nella tabella PRIORITA */
export type SoundName = 'tocco' | 'passo' | 'apri' | 'campana' | 'chiudi' | 'ritorno' | 'giorno' | 'notte'

const F3 = 174.61
const F4 = 349.23
const A4 = 440.0
const C5 = 523.25
const D5 = 587.33
const F5 = 698.46
const G5 = 784.0
const A5 = 880.0
const C6 = 1046.5

interface Nota {
  hz: number
  /** ritardo rispetto all'inizio del suono, in secondi */
  t: number
  /** durata della coda della fondamentale, in secondi */
  dur: number
  /** peso dentro la ricetta, da 0 a 1 */
  gain: number
}

interface Ricetta {
  note: Nota[]
  /** ampiezza di picco della ricetta */
  gain: number
  /** variazione casuale di intonazione, in centesimi di semitono */
  detune: number
  /*
   * Intervallo minimo fra due ripetizioni, in ms. Serve solo a fermare le
   * raffiche involontarie — lo zoom tenuto premuto, Esc che si ripete da solo —
   * quindi sta sotto il tempo di reazione umano: due gesti distinti e voluti
   * non cadono mai dentro questa finestra.
   */
  pausa: number
}

/*
 * Il catalogo. Il livello di un suono si legge dalla durata e dall'escursione:
 * micro-feedback = una nota sola e corta, funzionale = due note che disegnano
 * un movimento, signature = arpeggio con coda lunga.
 *
 * Il detune casuale serve contro la ripetitività: cento click non producono
 * mai due volte esattamente la stessa cosa. I due suoni di firma non lo hanno,
 * perché devono restare riconoscibili uguali a sé stessi.
 */
const CATALOGO: Record<SoundName, Ricetta> = {
  // zoom: l'azione più ripetibile del sito, quindi la più leggera di tutte
  tocco: { gain: 0.11, detune: 14, pausa: 70, note: [{ hz: A5, t: 0, dur: 0.11, gain: 1 }] },
  // scorrere le postazioni con le frecce: un passo, non un'apertura
  passo: { gain: 0.14, detune: 10, pausa: 60, note: [{ hz: C5, t: 0, dur: 0.16, gain: 1 }] },
  // quarta ascendente: qualcosa si apre
  apri: {
    gain: 0.34,
    detune: 8,
    pausa: 40,
    note: [
      { hz: F4, t: 0, dur: 0.42, gain: 1 },
      { hz: C5, t: 0.045, dur: 0.5, gain: 0.78 },
    ],
  },
  /*
   * Aprire la scheda di una casetta: una campanella vera, quinta e ottava sopra
   * la fondamentale, con la coda lunga che lascia la stanza addobbata. È il
   * suono che si sente più spesso girando la mappa, quindi è l'unico a cui vale
   * la pena dare una coda: è il Natale del sito.
   */
  campana: {
    gain: 0.3,
    detune: 6,
    pausa: 60,
    note: [
      { hz: C5, t: 0, dur: 0.95, gain: 1 },
      { hz: G5, t: 0.055, dur: 0.62, gain: 0.58 },
      { hz: C6, t: 0.11, dur: 0.46, gain: 0.32 },
    ],
  },
  // la stessa quarta al contrario e più breve: si richiude
  chiudi: {
    gain: 0.3,
    detune: 8,
    pausa: 40,
    note: [
      { hz: C5, t: 0, dur: 0.26, gain: 0.85 },
      { hz: F4, t: 0.05, dur: 0.38, gain: 1 },
    ],
  },
  // vista generale: triade che sale e si posa, un ritorno a casa
  ritorno: {
    gain: 0.3,
    detune: 6,
    pausa: 50,
    note: [
      { hz: F4, t: 0, dur: 0.3, gain: 0.9 },
      { hz: A4, t: 0.055, dur: 0.34, gain: 0.85 },
      { hz: C5, t: 0.11, dur: 0.6, gain: 0.8 },
    ],
  },
  // firma: il borgo si accende, quattro note che salgono e restano
  giorno: {
    gain: 0.32,
    detune: 0,
    pausa: 70,
    note: [
      { hz: F4, t: 0, dur: 0.35, gain: 0.85 },
      { hz: A4, t: 0.07, dur: 0.4, gain: 0.8 },
      { hz: C5, t: 0.14, dur: 0.5, gain: 0.8 },
      { hz: F5, t: 0.22, dur: 1.1, gain: 0.58 },
    ],
  },
  // firma: cala la sera, le stesse note al contrario con una grave sotto
  notte: {
    gain: 0.32,
    detune: 0,
    pausa: 70,
    note: [
      { hz: D5, t: 0, dur: 0.4, gain: 0.68 },
      { hz: A4, t: 0.08, dur: 0.5, gain: 0.78 },
      { hz: F4, t: 0.17, dur: 0.75, gain: 0.88 },
      { hz: F3, t: 0.28, dur: 1.4, gain: 0.52 },
    ],
  },
}

/*
 * Le parziali di una campana non sono multipli esatti della fondamentale: è
 * proprio lo scarto a far sentire il metallo invece di un fischio. Le più acute
 * si spengono prima delle gravi, come nella realtà.
 */
const PARZIALI = [
  { mult: 1, gain: 1, decay: 1 },
  { mult: 2.01, gain: 0.42, decay: 0.62 },
  { mult: 3.02, gain: 0.16, decay: 0.38 },
  { mult: 4.24, gain: 0.07, decay: 0.2 },
]

/** abbastanza rapido da sembrare percussivo, abbastanza morbido da non fare "click" */
const ATTACCO = 0.004
const VOLUME = 0.55
/** oltre questo numero di ricette in corso il suono nuovo viene scartato */
const MAX_VOCI = 6

/** a parità di ampiezza l'orecchio sente più forte le note acute: le riporto in pari */
const peso = (hz: number) => Math.min(1, Math.pow(440 / hz, 0.35))

const durata = (r: Ricetta) => Math.max(...r.note.map((n) => n.t + n.dur)) + ATTACCO + 0.05

/** Costruisce gli oscillatori di una ricetta e li programma a partire da t0. */
function emit(ctx: BaseAudioContext, out: AudioNode, r: Ricetta, t0: number) {
  const cents = r.detune ? (Math.random() * 2 - 1) * r.detune : 0
  const stona = Math.pow(2, cents / 1200)
  for (const n of r.note) {
    const hz = n.hz * stona
    const inizio = t0 + n.t
    const w = peso(hz)
    for (const p of PARZIALI) {
      const f = hz * p.mult
      if (f > 11000) continue
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = f
      const g = ctx.createGain()
      const coda = n.dur * p.decay
      // la rampa esponenziale non può arrivare a zero: ci si ferma sotto la soglia udibile
      g.gain.setValueAtTime(0, inizio)
      g.gain.linearRampToValueAtTime(r.gain * n.gain * p.gain * w, inizio + ATTACCO)
      g.gain.exponentialRampToValueAtTime(0.0001, inizio + ATTACCO + coda)
      osc.connect(g).connect(out)
      osc.start(inizio)
      osc.stop(inizio + ATTACCO + coda + 0.02)
    }
  }
}

/*
 * Curva del limitatore. La tangente iperbolica vale x per gli x piccoli, quindi
 * ai volumi normali non tocca nulla, e non supera mai 1, quindi se per caso si
 * sovrappongono molti suoni il segnale si arrotonda invece di spezzarsi.
 * (Il DynamicsCompressorNode farebbe lo stesso lavoro, ma in Chrome toglie
 * 12 dB anche quando il segnale è ben sotto la soglia: misurato, scartato.)
 */
function curvaLimite() {
  const n = 1024
  const c = new Float32Array(n)
  for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1)) * 2 - 1)
  return c
}

/** Volume generale, addolcimento delle alte e limitatore contro il clipping. */
function catena(ctx: BaseAudioContext) {
  const master = ctx.createGain()
  master.gain.value = VOLUME
  const tono = ctx.createBiquadFilter()
  tono.type = 'lowpass'
  tono.frequency.value = 3400
  tono.Q.value = 0.7
  const limite = ctx.createWaveShaper()
  limite.curve = curvaLimite()
  master.connect(tono).connect(limite).connect(ctx.destination)
  return master
}

const CHIAVE = 'ndo-purton:audio'
const leggiPreferenza = () => {
  try {
    return localStorage.getItem(CHIAVE) !== 'off'
  } catch {
    return true
  }
}

let attivo = leggiPreferenza()
let ctx: AudioContext | null = null
let bus: AudioNode | null = null
let voci = 0
const ultimo: Partial<Record<SoundName, number>> = {}

/*
 * I browser non lasciano suonare nulla prima di un gesto dell'utente. Il
 * contesto nasce quindi al primo tocco, in fase di cattura: quando il click
 * arriva al pulsante il contesto è già sveglio e il primo suono non si perde.
 */
function sveglia() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return false
    ctx = new AC()
    bus = catena(ctx)
    contesti++
  }
  // resume() è asincrono: aspettare che lo stato diventi "running" vorrebbe dire
  // buttare via il primo suono dopo il caricamento. Un contesto sospeso non fa
  // avanzare currentTime, quindi quello che programmiamo adesso parte intatto
  // appena il contesto si apre.
  // "suspended" ovunque, "interrupted" su iOS (chiamata, altra app audio): si riprova sempre
  if (ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => {})
  return ctx.state !== 'closed'
}

// ---------------------------------------------------------------------------
// Musica di sottofondo

/*
 * Il brano sta sotto ai suoni, mai sopra: è l'atmosfera della festa, non una
 * cosa da ascoltare. Il file è già normalizzato a -16 LUFS (vedi README), qui
 * si decide solo quanto starne sotto.
 *
 * Suona da un AudioBuffer e non da un tag <audio>: il giro ricomincia senza il
 * buco che lascia il loop di <audio>, e le dissolvenze sono precise al
 * campione invece di dipendere da un timer.
 */
const MUSICA = 'audio/musica.mp3'
/** circa -10 dB: i suoni delle interazioni restano in primo piano */
const MUSICA_VOLUME = 0.32
/** all'avvio entra piano: si accorge di lei chi la sta cercando, non la subisce */
const ENTRATA = 4
const USCITA = 0.8
/** mentre suona un effetto la musica si scansa un poco, poi torna */
const SCANSO = 0.55

let preparazione: Promise<AudioBuffer> | null = null
let bufferMusica: AudioBuffer | null = null
let sorgente: AudioBufferSourceNode | null = null
let volumeMusica: GainNode | null = null
/** fino a questo istante del contesto è in corso l'entrata: niente scanso */
let entrataFinoA = 0
/** dove era arrivato il brano e quando: serve a riprenderlo dallo stesso punto in un contesto nuovo */
let posizioneBase = 0
let inizioMusica = 0
/** punto da cui ripartire al prossimo avvio (0 = dall'inizio, con l'entrata lunga) */
let riprendiDa = 0
/** contesti creati dall'apertura della pagina: solo diagnostica */
let contesti = 0

/*
 * Scarica e decodifica il brano prima che serva. La decodifica usa un contesto
 * offline, che i browser lasciano lavorare senza gesto dell'utente: così al
 * primo tocco il brano è già un AudioBuffer pronto, e la riproduzione può
 * partire dentro il gesto stesso, come chiedono iPhone e iPad.
 */
function preparaMusica() {
  preparazione ??= fetch(MUSICA)
    .then((r) => {
      if (!r.ok) throw new Error(`musica: ${r.status}`)
      return r.arrayBuffer()
    })
    .then((dati) => new OfflineAudioContext(2, 1, 44100).decodeAudioData(dati))
    .then((b) => (bufferMusica = b))
  // se la rete cade si riprova al gesto successivo invece di restare muti
  preparazione.catch(() => (preparazione = null))
  return preparazione
}

/** Porta il volume della musica a `verso` in `dur` secondi, ripartendo da dov'è adesso. */
function dissolvi(verso: number, dur: number) {
  if (!ctx || !volumeMusica) return
  const g = volumeMusica.gain
  const t = ctx.currentTime
  const da = g.value
  g.cancelScheduledValues(t)
  /*
   * Curva quadratica invece di una retta: l'orecchio sente il volume in modo
   * logaritmico, e una rampa lineare sembra salire tutta all'inizio per poi
   * restare piatta. Al quadrato la crescita si sente regolare.
   */
  const n = 32
  const curva = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1)
    curva[i] = verso > da ? da + (verso - da) * k * k : verso + (da - verso) * (1 - k) * (1 - k)
  }
  g.setValueCurveAtTime(curva, t, dur)
}

/**
 * Fa partire la musica. Sincrona di proposito: chiamata dal gesto dell'utente,
 * start() avviene dentro il gesto. Solo se il brano non è ancora pronto (rete
 * lenta) parte appena arriva, a contesto ormai sbloccato.
 */
function avviaMusica() {
  if (!attivo || !ctx || sorgente || document.hidden) return
  if (!bufferMusica) {
    preparaMusica().then(avviaMusica, () => {
      /* senza musica il sito funziona lo stesso: i suoni restano */
    })
    return
  }
  const c = ctx
  if (!volumeMusica) {
    // il volume passa sempre da qui: su iOS element.volume è di sola lettura
    volumeMusica = c.createGain()
    volumeMusica.gain.value = 0
    volumeMusica.connect(c.destination)
  }
  const s = c.createBufferSource()
  s.buffer = bufferMusica
  s.loop = true
  s.connect(volumeMusica)
  // dopo un contesto ricreato si riprende da dove era rimasta, con un'entrata breve
  const da = riprendiDa % bufferMusica.duration
  const entrata = da > 0 ? 1.5 : ENTRATA
  riprendiDa = 0
  s.start(0, da)
  sorgente = s
  posizioneBase = da
  inizioMusica = c.currentTime
  entrataFinoA = c.currentTime + entrata
  dissolvi(MUSICA_VOLUME, entrata)
}

/*
 * Telefono bloccato e poi riaperto: iOS interrompe il contesto audio della
 * pagina, e al ritorno non lo lascia riprendere senza un gesto. A volte
 * nemmeno col gesto: il contesto resta muto per sempre, e con lui suoni e
 * musica, fino al ricaricamento. Allora non si insiste su quello: al primo
 * gesto dopo il ritorno se ne crea uno nuovo, dentro il gesto, e la musica
 * riparte dal punto in cui era.
 */
const IOS = typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
let daRicreare = false

function ricrea() {
  daRicreare = false
  const vecchio = ctx
  if (!vecchio) return
  if (sorgente && bufferMusica) riprendiDa = posizioneBase + (vecchio.currentTime - inizioMusica)
  try {
    sorgente?.stop()
  } catch {
    /* già ferma */
  }
  void vecchio.close().catch(() => {})
  ctx = null
  bus = null
  volumeMusica = null
  sorgente = null
}

function fermaMusica(dur = USCITA) {
  const s = sorgente
  if (!s || !ctx) return
  sorgente = null
  dissolvi(0, dur)
  s.stop(ctx.currentTime + dur + 0.05)
}

/** Lo scanso: la musica cede spazio all'effetto appena partito e poi risale da sola. */
function scansa(durataEffetto: number) {
  if (!ctx || !volumeMusica || !sorgente || ctx.currentTime < entrataFinoA) return
  const g = volumeMusica.gain
  const t = ctx.currentTime
  g.cancelScheduledValues(t)
  g.setValueAtTime(g.value, t)
  g.linearRampToValueAtTime(MUSICA_VOLUME * SCANSO, t + 0.06)
  g.setTargetAtTime(MUSICA_VOLUME, t + Math.min(0.5, durataEffetto * 0.5), 0.4)
}

if (typeof window !== 'undefined') {
  /*
   * Ogni gesto valido sblocca l'audio e, la prima volta, fa partire la musica,
   * dentro il gesto: un tocco qualsiasi sullo schermo, anche fuori dalle
   * casette, un trascinamento della mappa, un click o un tasto.
   *
   * Su iPhone (Safari e Chrome, che lì usa lo stesso motore) valgono solo il
   * rilascio del dito (touchend) e il click: la pressione e pointerup no, e un
   * contesto creato lì nasce bloccato. In più WebKit può dichiarare il contesto
   * "running" mentre è ancora muto. Per questo lo sblocco non si fida dello
   * stato e si ripete a ogni gesto: costa un campione muto, ed è lo stesso
   * effetto che ha il suono della campanella quando si tocca una casetta.
   */
  const eventi = ['pointerdown', 'touchend', 'click', 'keydown'] as const
  const primo = (e: Event) => {
    // col dito la pressione non è un gesto valido; col mouse sì
    if (e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return
    // di ritorno dal blocco schermo, o interrotto da una chiamata: contesto nuovo
    if (ctx && (daRicreare || (ctx.state as string) === 'interrupted')) ricrea()
    if (!sveglia() || !ctx) return
    const muto = ctx.createBufferSource()
    muto.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    muto.connect(ctx.destination)
    muto.start()
    avviaMusica()
  }
  for (const e of eventi) window.addEventListener(e, primo, true)

  // il brano si prepara appena la pagina ha finito di caricare il resto, così
  // il primo tocco lo trova pronto e non lo contende alla mappa
  window.addEventListener('load', () => {
    if (!attivo) return
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback
    ;(ric ?? ((f: () => void) => setTimeout(f, 1500)))(() => void preparaMusica().catch(() => {}))
  })

  /*
   * Scheda nascosta o telefono bloccato: la musica sfuma e il contesto si
   * ferma, poi riprende dallo stesso punto. Un sito che continua a suonare da
   * una scheda dimenticata è il modo più rapido per farsi chiudere.
   */
  let pausa: ReturnType<typeof setTimeout> | undefined
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    clearTimeout(pausa)
    if (document.hidden) {
      dissolvi(0, 0.3)
      const c = ctx
      pausa = setTimeout(() => void c.suspend(), 350)
    } else {
      const c = ctx
      void c.resume().catch(() => {})
      if (sorgente) dissolvi(MUSICA_VOLUME, 1.2)
      else avviaMusica()
      /*
       * Su iPhone il contesto si ricrea comunque al primo gesto: può dichiararsi
       * acceso pur essendo muto, e non c'è modo di accorgersene. Altrove solo se
       * non è ripartito da solo.
       */
      if (IOS) daRicreare = true
      else setTimeout(() => ctx === c && c.state !== 'running' && (daRicreare = true), 500)
    }
  })
}

/*
 * Un gesto solo deve produrre un suono solo. Aprire l'elenco mentre una scheda
 * è aperta, per esempio, passa per una chiusura e un'apertura: le richieste
 * dello stesso giro di eventi finiscono qui e ne esce la più importante.
 */
const PRIORITA: Record<SoundName, number> = {
  notte: 5,
  giorno: 5,
  campana: 4,
  apri: 3,
  ritorno: 3,
  chiudi: 2,
  passo: 1,
  tocco: 1,
}

let incoda: SoundName | null = null

function scarica() {
  const n = incoda
  incoda = null
  if (n) suona(n)
}

function suona(name: SoundName) {
  const r = CATALOGO[name]
  const ora = performance.now()
  // niente raffiche: tenere premuto lo zoom non deve diventare una mitragliata
  if (ora - (ultimo[name] ?? -Infinity) < r.pausa) return
  if (voci >= MAX_VOCI) return
  if (!sveglia() || !ctx || !bus) return
  ultimo[name] = ora
  voci++
  const d = durata(r)
  setTimeout(() => voci--, d * 1000)
  emit(ctx, bus, r, ctx.currentTime + 0.001)
  scansa(d)
}

/** Chiede un suono. La riproduzione avviene a fine del giro di eventi corrente. */
export function play(name: SoundName) {
  if (!attivo) return
  if (incoda === null) queueMicrotask(scarica)
  if (incoda === null || PRIORITA[name] > PRIORITA[incoda]) incoda = name
}

export const audioAttivo = () => attivo

export function setAudio(on: boolean) {
  attivo = on
  try {
    localStorage.setItem(CHIAVE, on ? 'on' : 'off')
  } catch {
    /* navigazione privata: la preferenza vale solo per questa sessione */
  }
  // riaccendendo si sente subito che cosa si è riacceso
  // un solo interruttore per suoni e musica: si accendono e si spengono insieme
  if (on) {
    play('tocco')
    if (sveglia()) avviaMusica()
  } else fermaMusica()
}

// banco di prova: rende una ricetta fuori tempo reale per misurarla (solo in sviluppo)
if (import.meta.env.DEV) {
  const g = globalThis as unknown as Record<string, unknown>
  g.__suoni = () => Object.keys(CATALOGO)
  // simula il contesto rotto che iOS lascia dopo il blocco schermo
  g.__rompi = () => {
    if (!ctx) return
    ctx.resume = () => Promise.reject(new Error('rotto'))
    void ctx.suspend()
  }
  g.__diag = () => ({
    stato: ctx?.state ?? 'nessun contesto',
    attivo,
    voci,
    ultimo,
    contesti,
    musica: { suona: !!sorgente, volume: volumeMusica ? +volumeMusica.gain.value.toFixed(3) : null, decodificata: !!bufferMusica, durata: bufferMusica?.duration },
  })
  g.__rendi = async (name: SoundName) => {
    const r = CATALOGO[name]
    const sr = 48000
    const off = new OfflineAudioContext(1, Math.ceil(durata(r) * sr), sr)
    emit(off, catena(off), r, 0)
    const buf = await off.startRendering()
    const d = buf.getChannelData(0)
    let picco = 0
    let somma = 0
    let clip = 0
    for (const v of d) {
      const a = Math.abs(v)
      if (a > picco) picco = a
      if (a >= 0.999) clip++
      somma += v * v
    }
    // contenuto spettrale dell'attacco, dove sta l'eventuale durezza
    const N = 2048
    const bande = [0, 500, 1000, 2000, 5000, 24000]
    const en = new Array(bande.length - 1).fill(0)
    for (let k = 1; k < N / 2; k++) {
      let re = 0
      let im = 0
      for (let i = 0; i < N; i++) {
        const a = (-2 * Math.PI * k * i) / N
        re += d[i] * Math.cos(a)
        im += d[i] * Math.sin(a)
      }
      const hz = (k * sr) / N
      const b = bande.findIndex((_, j) => j > 0 && hz < bande[j])
      if (b > 0) en[b - 1] += re * re + im * im
    }
    const tot = en.reduce((a, b) => a + b, 0) || 1
    return {
      durata: buf.duration,
      picco,
      rms: Math.sqrt(somma / d.length),
      clip,
      bande: en.map((e) => +((100 * e) / tot).toFixed(1)),
    }
  }
  // caso peggiore: MAX_VOCI ricette sovrapposte a 80 ms di distanza
  g.__stress = async () => {
    const sr = 48000
    const off = new OfflineAudioContext(1, 3 * sr, sr)
    const out = catena(off)
    const nomi = Object.keys(CATALOGO) as SoundName[]
    for (let i = 0; i < MAX_VOCI; i++) emit(off, out, CATALOGO[nomi[i % nomi.length]], i * 0.08)
    const buf = await off.startRendering()
    const d = buf.getChannelData(0)
    let picco = 0
    let clip = 0
    for (const v of d) {
      const a = Math.abs(v)
      if (a > picco) picco = a
      if (a >= 0.999) clip++
    }
    return { picco, clip }
  }
}
