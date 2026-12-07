import { useMap } from '../state/store'

export function MapControls() {
  const send = useMap((s) => s.send)
  const hidden = useMap((s) => s.listOpen)
  const audio = useMap((s) => s.audio)
  const toggleAudio = useMap((s) => s.toggleAudio)
  // su desktop la scheda aperta occupa il lato destro: i pulsanti le si spostano accanto invece di finirci sotto
  const right = useMap((s) => s.insets.right)
  return (
    <div
      className={`controls ${hidden ? 'is-hidden' : ''}`}
      style={right ? { transform: `translateX(-${right}px)` } : undefined}
      role="group"
      aria-label="Controlli della mappa"
    >
      <button type="button" className="ctrl" aria-label="Avvicina" onClick={() => send({ type: 'zoom', factor: 1.45 })}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
      </button>
      <button type="button" className="ctrl" aria-label="Allontana" onClick={() => send({ type: 'zoom', factor: 1 / 1.45 })}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M5 12h14" /></svg>
      </button>
      <button type="button" className="ctrl ctrl-home" aria-label="Vista generale" title="Vista generale" onClick={() => send({ type: 'reset' })}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
      </button>
      <button
        type="button"
        className={`ctrl ctrl-audio ${audio ? '' : 'is-off'}`}
        aria-pressed={audio}
        aria-label={audio ? 'Disattiva i suoni' : 'Attiva i suoni'}
        title={audio ? 'Disattiva i suoni' : 'Attiva i suoni'}
        onClick={toggleAudio}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M11 5.5 6.6 9.2H3.4v5.6h3.2L11 18.5z" />
          {audio ? <path d="M14.9 9.6a3.6 3.6 0 0 1 0 4.8M17.6 7a7.3 7.3 0 0 1 0 10" /> : <path d="M15.4 10.1l4.2 3.8M19.6 10.1l-4.2 3.8" />}
        </svg>
      </button>
    </div>
  )
}
