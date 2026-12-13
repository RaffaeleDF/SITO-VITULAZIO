/* Per capire quale postazione è selezionata, quale ha il mouse sopra e quali comandi deve eseguire la telecamera */
import { create } from 'zustand'
import { audioAttivo, play, setAudio } from '../audio/sound'

export interface Insets {
  top: number
  right: number
  bottom: number
}

export type Overlay = 'programma' | 'info' | 'sponsor' | 'social' | null

export type CameraCommand =
  | { type: 'reset' }
  | { type: 'zoom'; factor: number }
  | { type: 'focus'; id: string }

interface MapState {
  selectedId: string | null
  hoveredId: string | null
  ready: boolean
  listOpen: boolean
  /** finestra aperta sopra la mappa: una sola per volta */
  overlay: Overlay
  /** vista notturna: luci basse, finestre e luminarie accese */
  night: boolean
  /** feedback sonoro delle interazioni */
  audio: boolean
  /** porzione di schermo coperta da intestazione e pannelli, in px */
  insets: Insets
  command: (CameraCommand & { n: number }) | null
  /** scorrendo: si passa da una scheda all'altra coi tasti o con le frecce, non si apre nulla di nuovo */
  select: (id: string | null, scorrendo?: boolean) => void
  hover: (id: string | null) => void
  setReady: () => void
  setListOpen: (open: boolean) => void
  setOverlay: (o: Overlay) => void
  toggleNight: () => void
  toggleAudio: () => void
  setInsets: (i: Insets) => void
  send: (c: CameraCommand) => void
}

let counter = 0

export const useMap = create<MapState>((set, get) => ({
  selectedId: null,
  hoveredId: null,
  ready: false,
  listOpen: false,
  overlay: null,
  night: false,
  audio: audioAttivo(),
  insets: { top: 84, right: 0, bottom: 0 },
  command: null,
  select: (id, scorrendo) => {
    const prima = get().selectedId
    set({ selectedId: id, listOpen: false })
    if (id) {
      // toccare una casetta suona la campanella; scorrere le schede no, sarebbe un carillon
      play(scorrendo ? 'passo' : 'campana')
      get().send({ type: 'focus', id })
    } else if (prima) play('chiudi')
  },
  hover: (id) => set({ hoveredId: id }),
  setReady: () => set({ ready: true }),
  setListOpen: (listOpen) => {
    if (listOpen !== get().listOpen) play(listOpen ? 'apri' : 'chiudi')
    set({ listOpen })
  },
  // la finestra copre la mappa: aprendola si chiudono scheda ed elenco
  setOverlay: (overlay) => {
    if (overlay !== get().overlay) play(overlay ? 'apri' : 'chiudi')
    set(overlay ? { overlay, listOpen: false, selectedId: null } : { overlay })
  },
  toggleNight: () => {
    const night = !get().night
    play(night ? 'notte' : 'giorno')
    set({ night })
  },
  toggleAudio: () => {
    const audio = !get().audio
    setAudio(audio)
    set({ audio })
  },
  setInsets: (insets) => {
    const c = get().insets
    if (c.top !== insets.top || c.right !== insets.right || c.bottom !== insets.bottom) set({ insets })
  },
  send: (c) => {
    // il focus arriva da select, che ha già suonato per conto suo
    if (c.type === 'zoom') play('tocco')
    else if (c.type === 'reset') play('ritorno')
    set({ command: { ...c, n: ++counter } })
  },
}))


// accesso di comodo per test automatici e debug dalla console (solo in sviluppo)
if (import.meta.env.DEV) {
  const g = globalThis as unknown as Record<string, unknown>
  g.__select = (id: string | null) => useMap.getState().select(id)
  g.__send = (c: CameraCommand) => useMap.getState().send(c)
  g.__state = () => useMap.getState()
}
