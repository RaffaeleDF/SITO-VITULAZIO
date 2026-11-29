import programma from '../data/programma.json'
import { useMap } from '../state/store'

/*
 * Programma dell'intrattenimento: finestra sopra la mappa, una colonna per giornata.
 * Tutti i contenuti arrivano da src/data/programma.json.
 */

interface Voce {
  ora: string
  titolo: string
  dettaglio?: string
  luogo?: string
}

interface Giorno {
  id: string
  giorno: string
  data: string
  eventi: Voce[]
  nota?: string
}

const GIORNI = programma.giorni as Giorno[]

export function Programme() {
  const open = useMap((s) => s.programOpen)
  const setOpen = useMap((s) => s.setProgramOpen)
  const close = () => setOpen(false)
  return (
    <>
      {/* il velo sta sotto l'intestazione, così il pulsante "Programma" continua a rispondere */}
      <button
        className={`program-scrim ${open ? 'is-open' : ''}`}
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={close}
      />
      <section
        className={`program-card ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="false"
        aria-hidden={!open}
        aria-labelledby="program-title"
      >
        <div className="sheet-handle" aria-hidden />
        <button className="panel-close" type="button" aria-label="Chiudi il programma" onClick={close}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <header className="program-head">
          <p className="kicker">{programma.edizione}</p>
          <h2 id="program-title">{programma.titolo}</h2>
        </header>
        <div className="program-days">
          {GIORNI.map((g) => (
            <section className="program-day" key={g.id}>
              <h3>
                <span className="day-name">{g.giorno}</span>
                <span className="day-date">{g.data}</span>
              </h3>
              <ol>
                {g.eventi.map((e, i) => (
                  <li key={i}>
                    <span className="ora">{e.ora}</span>
                    <span className="voce">
                      <strong>{e.titolo}</strong>
                      {e.dettaglio && <span className="dett">{e.dettaglio}</span>}
                      {e.luogo && (
                        <span className="luogo">
                          <svg viewBox="0 0 24 24" aria-hidden>
                            <path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" />
                            <circle cx="12" cy="10" r="2.3" />
                          </svg>
                          {e.luogo}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
              {g.nota && <p className="program-note">{g.nota}</p>}
            </section>
          ))}
        </div>
      </section>
    </>
  )
}
