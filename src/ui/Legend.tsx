import { useMap } from '../state/store'

export function Legend() {
  const touched = useMap((s) => s.selectedId !== null || s.listOpen)
  return (
    <div className="legend" aria-hidden={touched}>
      {/* ogni voce è un blocco unico: così il pallino non resta mai staccato dalla sua etichetta */}
      <div className="legend-row">
        <span className="legend-voce"><span className="dot dot-food" /> Stand enogastronomici</span>
        <span className="legend-voce"><span className="dot dot-event" /> Eventi</span>
        {/* su telefono le ultime due voci vanno su una riga loro */}
        <span className="a-capo" aria-hidden />
        <span className="legend-voce"><span className="dot dot-assoc" /> Associazione e spettacoli</span>
        <span className="legend-voce"><span className="dot dot-sponsor" /> Sponsor</span>
      </div>
      <p className={`hint ${touched ? 'is-gone' : ''}`}>Tocca un numero o una casetta per aprire la scheda</p>
    </div>
  )
}
