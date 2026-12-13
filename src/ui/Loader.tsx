import { useMap } from '../state/store'

export function Loader() {
  const ready = useMap((s) => s.ready)
  return (
    <div className={`loader ${ready ? 'is-done' : ''}`} aria-hidden={ready} role="status">
      <img className="loader-logo" src="logo-piccolo.png" alt="" width="136" height="136" fetchPriority="high" />
      <p>Allestiamo il villaggio…</p>
    </div>
  )
}
