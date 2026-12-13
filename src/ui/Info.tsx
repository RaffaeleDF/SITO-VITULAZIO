import info from '../data/info.json'
import { useMap } from '../state/store'
import { Sheet } from './Sheet'

/*
 * Chi siamo: storia dell'associazione, scopi, beneficenza e descrizione dell'evento.
 * Tutti i contenuti arrivano da src/data/info.json.
 */

export function Info() {
  const open = useMap((s) => s.overlay === 'info')
  const setOverlay = useMap((s) => s.setOverlay)
  return (
    <Sheet open={open} onClose={() => setOverlay(null)} titleId="info-title" closeLabel="Chiudi le informazioni">
      <header className="sheet-head">
        <p className="kicker" data-nosnippet>{info.edizione}</p>
        <h2 id="info-title">{info.titolo}</h2>
        <p className="info-occhiello">{info.occhiello}</p>
      </header>
      <div className="sheet-body info-body">
        <section>
          <h3>{info.storia.titolo}</h3>
          {info.storia.paragrafi.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>

        <section>
          <h3>{info.scopi.titolo}</h3>
          <div className="info-scopi">
            {info.scopi.voci.map((v) => (
              <article key={v.titolo}>
                <h4>{v.titolo}</h4>
                <p>{v.testo}</p>
              </article>
            ))}
          </div>
        </section>

        <section>
          <h3>{info.beneficenza.titolo}</h3>
          <div className="info-beneficenza">
            <div className="info-numero">
              <strong>{info.beneficenza.numero}</strong>
              <span>{info.beneficenza.etichetta}</span>
            </div>
            <div className="info-testi">
              {info.beneficenza.paragrafi.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
          <ul className="info-fondazioni">
            {info.beneficenza.fondazioni.map((f) => (
              <li key={f.nome}>
                <strong>{f.nome}</strong> {f.testo}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>{info.evento.titolo}</h3>
          {info.evento.paragrafi.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      </div>
    </Sheet>
  )
}
