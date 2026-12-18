import { useEffect, useRef, useState } from 'react'
import { play } from '../audio/sound'
import sponsor from '../data/sponsor.json'
import { useMap } from '../state/store'
import { Sheet } from './Sheet'

/*
 * Muro degli sponsor: alcune file che scorrono piano in direzioni alternate.
 * Sono circa duecento loghi — una griglia li renderebbe un elenco da scorrere,
 * mentre così passano tutti davanti senza che si debba fare niente.
 *
 * Le file sono contenitori che scorrono davvero, non animazioni: il movimento
 * lo dà un ciclo che sposta scrollLeft di poco a ogni fotogramma. Costa un po'
 * più di un'animazione CSS, ma in cambio il dito trascina la fila da solo, con
 * l'inerzia del sistema, senza che si debba scrivere niente per il tocco.
 *
 * Ogni fila contiene i suoi loghi due volte: quando lo scorrimento supera metà
 * traccia si torna indietro di metà, e siccome la seconda copia è identica alla
 * prima il salto non si vede. La copia è nascosta ai lettori di schermo, che
 * altrimenti leggerebbero ogni nome due volte.
 *
 * I contenuti arrivano da src/data/sponsor.json, generato da
 * scripts/prepara-sponsor.mjs.
 */

interface Voce {
  id: string
  nome: string
  file: string
  /** stessa immagine più grande, scaricata solo quando si apre l'ingrandimento */
  grande: string
  /** colore di fondo del logo: diventa il colore della casella, così il logo non galleggia dentro un riquadro che non gli appartiene */
  sfondo: string
}

const VOCI = sponsor.voci as Voce[]
const FILE = 4
/** passo del movimento automatico, in pixel al secondo: lento abbastanza da leggere i nomi */
const VELOCITA = 42
/** quiete da aspettare dopo un gesto prima che la fila riprenda ad andare da sola, in ms */
const RIPRESA = 1800
/** oltre questo spostamento il gesto è un trascinamento, non un clic sul logo */
const SOGLIA_CLIC = 8

/** Divide i loghi in file consecutive, tenendo l'ordine alfabetico leggibile. */
function dividi(voci: Voce[], n: number) {
  const per = Math.ceil(voci.length / n)
  return Array.from({ length: n }, (_, i) => voci.slice(i * per, (i + 1) * per)).filter((f) => f.length > 0)
}

const FILE_LOGHI = dividi(VOCI, FILE)

function Logo({ v, copia, onApri }: { v: Voce; copia?: boolean; onApri: (v: Voce) => void }) {
  return (
    <button
      type="button"
      className="sponsor-logo"
      title={v.nome}
      style={{ background: v.sfondo }}
      onClick={() => onApri(v)}
      {...(copia ? { 'aria-hidden': true, tabIndex: -1 } : { 'aria-label': `Ingrandisci il logo di ${v.nome}` })}
    >
      <img src={v.file} alt={v.nome} loading="lazy" decoding="async" />
    </button>
  )
}

interface FilaProps {
  voci: Voce[]
  verso: 1 | -1
  attiva: boolean
  /** l'ultima fila toccata resta ferma: si scorre col dito senza che il movimento automatico la contenda */
  bloccata: boolean
  onTocca: () => void
  onApri: (v: Voce) => void
}

function Fila({ voci, verso, attiva, bloccata, onTocca, onApri }: FilaProps) {
  const ref = useRef<HTMLDivElement>(null)
  /* in un ref e non in uno stato: cambiano a ogni fotogramma e non devono ridisegnare niente */
  const sopra = useRef(false)
  const inMano = useRef(false)
  const fermoFino = useRef(0)
  const partenza = useRef({ x: 0, scroll: 0, mosso: false, mouse: false })

  /*
   * Si parte dall'inizio della seconda copia: si vede lo stesso primo logo, ma
   * col dito si può tirare da entrambe le parti senza sbattere subito contro il bordo.
   */
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollLeft = el.scrollWidth / 2
  }, [])

  useEffect(() => {
    const el = ref.current
    /*
     * Solo a finestra aperta: la finestra chiusa resta nel DOM, e quattro cicli
     * che girano a ogni fotogramma per una fila invisibile consumerebbero
     * batteria sul telefono per tutta la visita.
     *
     * Ferma anche la fila toccata per ultima. Sul telefono, appena il dito
     * trascina, il browser prende lo scorrimento e manda pointercancel: senza
     * questo blocco il ciclo ripartiva mentre la fila correva ancora per
     * inerzia, e i due si contendevano la posizione (lo "scatto").
     */
    if (!el || !attiva || bloccata) return
    // chi ha chiesto meno movimento vede le stesse file, ferme ma trascinabili
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let ultimo = performance.now()
    /*
     * La posizione la teniamo qui invece di rileggerla dall'elemento: scrollLeft
     * restituisce un intero, e i 0,7 px di avanzamento per fotogramma tornavano
     * indietro arrotondati a 1, facendo correre la fila a 60 px/s invece di 42.
     */
    let pos = el.scrollLeft
    let raf = requestAnimationFrame(function passo(ora) {
      raf = requestAnimationFrame(passo)
      // dt limitato: tornando su una scheda lasciata aperta la fila non deve fare un balzo
      const dt = Math.min(0.05, (ora - ultimo) / 1000)
      ultimo = ora
      const meta = el.scrollWidth / 2
      if (meta < 1) return
      // fermi: la fila è in mano a chi guarda, ci si limita a stare dietro a dov'è finita
      if (sopra.current || inMano.current || ora <= fermoFino.current) {
        pos = el.scrollLeft
        return
      }
      pos += verso * VELOCITA * dt
      /*
       * Il riavvolgimento va calcolato prima di scrivere: scrollLeft non scende
       * sotto zero, il browser lo blocca lì, e una fila che va all'indietro
       * resterebbe ferma all'inizio per sempre. La posizione resta fra un quarto
       * e tre quarti della traccia: così, quando la si prende col dito, c'è
       * spazio da tirare da entrambe le parti prima del bordo.
       */
      if (pos >= meta * 1.5) pos -= meta
      else if (pos < meta / 2) pos += meta
      el.scrollLeft = pos
    })
    return () => cancelAnimationFrame(raf)
  }, [verso, attiva, bloccata])

  /*
   * Col dito ci pensa il browser: la fila è un contenitore che scorre, quindi
   * il trascinamento e l'inerzia arrivano gratis. Col mouse no, e va fatto a
   * mano — ma solo per il mouse, altrimenti si litiga con lo scorrimento vero.
   */
  const giu = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    onTocca()
    inMano.current = true
    partenza.current = { x: e.clientX, scroll: el.scrollLeft, mosso: false, mouse: e.pointerType === 'mouse' }
  }

  const muovi = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el || !inMano.current) return
    const p = partenza.current
    const dx = e.clientX - p.x
    if (!p.mosso && Math.abs(dx) > SOGLIA_CLIC) {
      p.mosso = true
      /*
       * Il puntatore si trattiene solo adesso, che il gesto è chiaramente un
       * trascinamento. Trattenerlo già alla pressione farebbe arrivare il clic
       * alla fila invece che al logo, e i loghi non si aprirebbero più.
       */
      if (p.mouse) el.setPointerCapture(e.pointerId)
    }
    if (p.mouse && p.mosso) el.scrollLeft = p.scroll - dx
  }

  const su = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (el?.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    inMano.current = false
    fermoFino.current = performance.now() + RIPRESA
  }

  return (
    <div
      className="sponsor-fila"
      ref={ref}
      onPointerEnter={() => (sopra.current = true)}
      onPointerLeave={() => {
        sopra.current = false
        inMano.current = false
      }}
      onPointerDown={giu}
      onPointerMove={muovi}
      onPointerUp={su}
      onPointerCancel={su}
      onWheel={() => (fermoFino.current = performance.now() + RIPRESA)}
      // un trascinamento non deve aprire il logo che capita sotto le dita
      onClickCapture={(e) => {
        if (partenza.current.mosso) {
          e.stopPropagation()
          e.preventDefault()
        }
      }}
    >
      <div className="sponsor-nastro">
        {voci.map((v) => (
          <Logo key={v.id} v={v} onApri={onApri} />
        ))}
        {voci.map((v) => (
          <Logo key={`${v.id}-copia`} v={v} copia onApri={onApri} />
        ))}
      </div>
    </div>
  )
}

export function Sponsor() {
  const open = useMap((s) => s.overlay === 'sponsor')
  const setOverlay = useMap((s) => s.setOverlay)
  const [zoom, setZoom] = useState<Voce | null>(null)
  const [ferma, setFerma] = useState<number | null>(null)

  const apri = (v: Voce) => {
    play('apri')
    setZoom(v)
  }
  const chiudiZoom = () => {
    play('chiudi')
    setZoom(null)
  }

  /*
   * Esc deve chiudere prima l'ingrandimento e solo dopo la finestra. In fase di
   * cattura si arriva prima di chi ascolta in App, che altrimenti chiuderebbe
   * tutto insieme.
   */
  useEffect(() => {
    if (!zoom) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      chiudiZoom()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  // la finestra si chiude: non deve restare aperto un ingrandimento invisibile, e alla riapertura le file ripartono tutte
  useEffect(() => {
    if (!open) {
      setZoom(null)
      setFerma(null)
    }
  }, [open])

  return (
    <>
      <Sheet open={open} onClose={() => setOverlay(null)} titleId="sponsor-title" closeLabel="Chiudi gli sponsor">
        <header className="sheet-head">
          <p className="kicker">{VOCI.length} attività del territorio</p>
          <h2 id="sponsor-title">Sponsor</h2>
          <p className="sponsor-grazie">
            <span>La festa esiste perché queste attività hanno scelto di sostenerla. Il ricavato va tutto in beneficenza:</span>{' '}
            <span>il loro contributo è il primo mattone.</span>
          </p>
        </header>
        <div className="sponsor-muro">
          {FILE_LOGHI.map((fila, i) => (
            <Fila
              key={i}
              voci={fila}
              verso={i % 2 ? -1 : 1}
              attiva={open}
              bloccata={ferma === i}
              onTocca={() => setFerma(i)}
              onApri={apri}
            />
          ))}
        </div>
      </Sheet>

      {zoom && (
        <div className="sponsor-zoom" role="dialog" aria-modal="true" aria-label={zoom.nome} onClick={chiudiZoom}>
          <button className="panel-close" type="button" aria-label="Chiudi l'ingrandimento">
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          {/* il clic sull'immagine non chiude: si chiude toccando fuori, o con la X */}
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={zoom.grande} alt={zoom.nome} style={{ background: zoom.sfondo }} />
            <figcaption>{zoom.nome}</figcaption>
          </figure>
        </div>
      )}
    </>
  )
}
