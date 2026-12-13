// Font locali per i testi 3D (troika richiede woff/ttf, non woff2).
import playfair700 from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff?url'
import dmSans600 from '@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff?url'
// @ts-expect-error troika-three-text non ha i tipi; serve solo questa funzione
import { configureTextBuilder } from 'troika-three-text'

// Le lettere 3D si preparano in un worker e non sulla scheda video: rileggendole,
// la scheda video si fermava un attimo all'avvio ("GPU stall due to ReadPixels").
configureTextBuilder({ useWorker: true, gpuAccelerateSDF: false })

export const FONT_NUMBERS = playfair700
export const FONT_LABELS = dmSans600
