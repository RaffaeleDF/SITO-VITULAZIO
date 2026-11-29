import { Builder, type V3, seeded } from './builder'
import { C, M } from './materials'

/** Piccoli oggetti condivisi da casette e decorazioni. */

export function potTree(b: Builder, pos: V3, s = 1) {
  const [x, y, z] = pos
  b.cyl(M.matte(C.roofWarm), 0.22 * s, 0.17 * s, 0.32 * s, 8, [x, y + 0.16 * s, z])
  b.cyl(M.foliage(C.pine), 0, 0.36 * s, 0.75 * s, 7, [x, y + 0.62 * s, z])
  b.cyl(M.foliage(C.pineLight), 0, 0.27 * s, 0.55 * s, 7, [x, y + 0.98 * s, z])
  b.sphere(M.gold(), 0.04 * s, [x, y + 1.27 * s, z], 0)
}

/** Cassette di legno della merce, accatastate accanto all'ingresso di una bottega. */
export function crates(b: Builder, pos: V3, seed = 3) {
  const r = seeded(seed)
  const [x, y, z] = pos
  // due cassette affiancate più una sopra, leggermente ruotate
  const s0 = 0.46 + r() * 0.06
  const put = (cx: number, cy: number, cz: number, s: number, ry: number) =>
    b.at([x + cx, y + cy, z + cz], ry, () => {
      b.boxOn(M.wood(C.wood), [s, s * 0.6, s * 0.72], [0, 0, 0])
      b.box(M.wood(C.woodDark), [s + 0.02, 0.055, s * 0.74], [0, s * 0.5, 0])
      b.box(M.wood(C.woodDark), [s + 0.02, 0.055, s * 0.74], [0, s * 0.14, 0])
    })
  put(-s0 * 0.55, 0, 0, s0, 0.12)
  put(s0 * 0.55, 0, -0.06, s0, -0.2)
  put(0, s0 * 0.6, -0.02, s0 * 0.88, 0.5)
  // qualche arancia e un rametto di pino sulla cassetta alta
  for (let i = 0; i < 4; i++)
    b.sphere(M.matte('#d98b3a'), 0.07, [x + (r() - 0.5) * 0.3, y + s0 * 1.14, z - 0.02 + (r() - 0.5) * 0.24], 0)
  b.sphere(M.foliage(C.pineDark), 0.12, [x + 0.16, y + s0 * 1.16, z + 0.06], 0, [1.4, 0.5, 1])
}

export function gifts(b: Builder, pos: V3, n: number, s = 1, seed = 3) {
  const r = seeded(seed)
  const palette: [string, string][] = [
    [C.red, C.gold], [C.pine, C.gold], [C.white, C.red], [C.gold, C.redDark], ['#3d5f86', C.white],
  ]
  for (let i = 0; i < n; i++) {
    const [body, ribbon] = palette[Math.floor(r() * palette.length)]
    const sz = (0.32 + r() * 0.22) * s
    const h = sz * (0.7 + r() * 0.5)
    const x = pos[0] + (r() - 0.5) * 0.9 * s
    const z = pos[2] + (r() - 0.5) * 0.7 * s
    const ry = r() * Math.PI
    const yb = pos[1] + (i > 2 && r() < 0.6 ? 0.3 * s : 0)
    giftBox(b, [x, yb, z], sz, h, ry, body, ribbon)
  }
}

export function giftBox(b: Builder, pos: V3, sz: number, h: number, ry: number, body: string, ribbon: string) {
  b.at(pos, ry, () => {
    b.boxOn(M.matte(body), [sz, h, sz], [0, 0, 0])
    b.boxOn(M.matte(ribbon), [sz + 0.01, h + 0.01, sz * 0.18], [0, 0, 0])
    b.boxOn(M.matte(ribbon), [sz * 0.18, h + 0.01, sz + 0.01], [0, 0, 0])
    b.sphere(M.matte(ribbon), sz * 0.14, [-sz * 0.1, h + sz * 0.06, 0], 0, [1.3, 0.7, 0.8])
    b.sphere(M.matte(ribbon), sz * 0.14, [sz * 0.1, h + sz * 0.06, 0], 0, [1.3, 0.7, 0.8])
  })
}

