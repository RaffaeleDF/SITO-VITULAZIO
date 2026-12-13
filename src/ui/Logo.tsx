/** Logo ufficiale dell'evento (public/logo-piccolo.png, ridotto da logo.png) con il sottotitolo della pagina. */
export function Logo() {
  return (
    <h1 className="logo-h1">
      <a className="logo" href="#" aria-label="Natale ’Ndo Purton — torna alla mappa">
        <img className="logo-img" src="logo-piccolo.png" alt="Natale ’Ndo Purton" width="136" height="136" />
        <span className="logo-sub">Mappa delle postazioni</span>
      </a>
    </h1>
  )
}
