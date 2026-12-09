import { Text } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { useMap } from '../state/store'
import { C, getMaterial, getTexture } from './build/materials'
import { CameraRig } from './CameraRig'
import { FONT_LABELS, FONT_NUMBERS } from './fonts'
import { PLINTH_BASE, PLINTH_SOIL, type SceneData, buildScene, outlineShape } from './scene'
import { Stands } from './Stands'

function Village({ scene, night }: { scene: SceneData; night: boolean }) {
  return (
    <group>
      {scene.parts.map((p) => (
        <mesh
          key={p.key}
          geometry={p.geometry}
          material={getMaterial(p.spec)}
          castShadow={p.spec.shadow !== false}
          receiveShadow
        />
      ))}
      {scene.labels.map((l, i) => (
        <Text
          key={i}
          font={l.font === 'serif' ? FONT_NUMBERS : FONT_LABELS}
          position={l.pos}
          rotation={l.ground !== undefined ? [-Math.PI / 2, 0, l.ground] : [0, l.rotY, 0]}
          fontSize={l.size}
          letterSpacing={l.ground !== undefined ? 0.28 : 0}
          /* i nomi delle vie sono scritti sul selciato: di notte il bruno sparisce, servono chiari */
          color={l.ground !== undefined && night ? '#eef3ff' : l.color}
          fillOpacity={l.ground !== undefined ? (night ? 0.92 : 0.85) : 1}
          anchorX="center"
          anchorY="middle"
        >
          {l.text}
        </Text>
      ))}
    </group>
  )
}

/** Plastico: strato di terreno con prato e base color crema, poggiati su un "tavolo". */
function Plinth({ scene, night }: { scene: SceneData; night: boolean }) {
  const { soil, base, trim, mats } = useMemo(() => {
    const shape = outlineShape(scene.outline)
    const soil = new THREE.ExtrudeGeometry(shape, { depth: PLINTH_SOIL, bevelEnabled: false, curveSegments: 4 })
    soil.rotateX(-Math.PI / 2)
    soil.translate(0, -PLINTH_SOIL, 0)
    const base = new THREE.ExtrudeGeometry(shape, {
      depth: PLINTH_BASE,
      bevelEnabled: true,
      bevelSize: 0.12,
      bevelThickness: 0.12,
      bevelSegments: 2,
      curveSegments: 4,
    })
    base.rotateX(-Math.PI / 2)
    base.translate(0, -PLINTH_SOIL - PLINTH_BASE - 0.12, 0)
    const trim = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 4 })
    trim.rotateX(-Math.PI / 2)
    trim.translate(0, -PLINTH_SOIL - 0.13, 0)
    const lawnTex = getTexture('lawn').clone()
    lawnTex.repeat.set(1 / 6, 1 / 6)
    lawnTex.needsUpdate = true
    const lawn = new THREE.MeshStandardMaterial({ color: C.lawn, map: lawnTex, roughness: 1 })
    const soilSide = new THREE.MeshStandardMaterial({ color: C.plinthTop, roughness: 0.95 })
    const baseMat = new THREE.MeshStandardMaterial({ color: C.plinthBase, roughness: 0.75 })
    const goldMat = new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.8 })
    return { soil, base, trim, mats: { lawn, soilSide, baseMat, goldMat } }
  }, [scene])
  const H = PLINTH_SOIL + PLINTH_BASE + 0.25
  return (
    <group>
      <mesh geometry={soil} material={[mats.lawn, mats.soilSide]} receiveShadow castShadow />
      <mesh geometry={trim} material={mats.goldMat} />
      <mesh geometry={base} material={[mats.baseMat, mats.baseMat]} receiveShadow castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -H, 0]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial color={night ? TABLE.night : TABLE.day} roughness={1} />
      </mesh>
    </group>
  )
}

/** telefoni e tablet: il dito come puntatore principale */
const TOUCH = window.matchMedia('(pointer: coarse)').matches

/** Cielo e tavolo del plastico cambiano con l'ora del giorno. */
const SKY = { day: C.table, night: '#0d1426' }
const TABLE = { day: C.table, night: '#111a2e' }

function Lights({ scene, night }: { scene: SceneData; night: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const { x0, x1, z0, z1 } = scene.bounds
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  const dir = new THREE.Vector3(-0.42, 0.78, 0.46).normalize()
  const ext = Math.max(x1 - x0, z1 - z0) * 0.62 + 6
  useLayoutEffect(() => {
    const l = sun.current
    if (!l) return
    l.target.position.set(cx, 0, cz)
    l.target.updateMatrixWorld()
    const cam = l.shadow.camera
    cam.left = -ext
    cam.right = ext
    cam.top = ext
    cam.bottom = -ext
    cam.near = 1
    cam.far = 400
    cam.updateProjectionMatrix()
  }, [cx, cz, ext])
  return (
    <>
      <hemisphereLight args={night ? ['#41548a', '#0b1220', 0.55] : ['#fff4e2', '#b3a385', 0.72]} />
      <directionalLight
        ref={sun}
        position={[cx + dir.x * 150, dir.y * 150, cz + dir.z * 150]}
        intensity={night ? 0.8 : 3.3}
        color={night ? '#b4c6ef' : '#ffeed4'}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
        shadow-radius={3}
      />
      <directionalLight position={[cx + 80, 40, cz - 10]} intensity={night ? 0.12 : 0.45} color={night ? '#7f94cf' : '#e9eefc'} />
    </>
  )
}

/** Scena statica: le ombre vengono calcolate una sola volta. */
function StaticRendering({ night }: { night: boolean }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  const setReady = useMap((s) => s.setReady)
  const frames = useRef(0)
  useEffect(() => {
    const t0 = performance.now()
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    if (import.meta.env.DEV) (globalThis as unknown as Record<string, unknown>).__envMs = Math.round(performance.now() - t0)
    scene.environment = env
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => {
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  // di notte l'ambiente riflesso quasi si spegne: restano accese solo finestre e luminarie
  useEffect(() => {
    scene.environmentIntensity = night ? 0.1 : 0.4
  }, [scene, night])
  /*
   * Il velo di caricamento se ne va al secondo fotogramma, quando c'è davvero
   * qualcosa di disegnato. Ma la scena rende su richiesta: dopo il primo
   * fotogramma nessuno chiede il secondo, che arrivava due secondi più tardi
   * per caso — e se nessuno toccava nulla non arrivava affatto, lasciando il
   * velo lì per sempre. Il secondo fotogramma va chiesto.
   */
  useFrame(() => {
    frames.current++
    if (import.meta.env.DEV && frames.current === 1) (globalThis as unknown as Record<string, unknown>).__frame1Ms = Math.round(performance.now())
    if (frames.current === 1) invalidate()
    if (frames.current === 2) {
      setReady()
      if (import.meta.env.DEV) (globalThis as unknown as Record<string, unknown>).__readyMs = Math.round(performance.now())
    }
  })
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const g = globalThis as unknown as Record<string, unknown>
    g.__gl = gl
    g.__three = scene
  }, [gl, scene])
  return null
}

function Effects({ night }: { night: boolean }) {
  return (
    <EffectComposer multisampling={0} frameBufferType={THREE.HalfFloatType}>
      {/*
       * L'occlusione ambientale è l'effetto più costoso della scena: a piena risoluzione
       * da sola pesa più di tutto il resto messo insieme. `halfRes` la calcola a metà
       * risoluzione e la riporta a dimensione piena tenendo conto della profondità:
       * a schermo è indistinguibile, ma il tempo per fotogramma si dimezza.
       */}
      <N8AO
        aoRadius={1.4}
        distanceFalloff={0.8}
        intensity={night ? 2.4 : 4}
        color={night ? '#070c18' : '#2b1d12'}
        // 8 campioni e 4 passate di pulizia invece di 16 e 8: circa metà del costo dell'effetto
        quality="performance"
        halfRes
      />
      {/* di notte la soglia del bloom scende: si accendono lanterne, vetrine e luminarie */}
      <Bloom mipmapBlur intensity={night ? 1.45 : 0.7} luminanceThreshold={night ? 0.42 : 1.35} luminanceSmoothing={night ? 0.32 : 0.2} radius={night ? 0.72 : 0.55} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <BrightnessContrast brightness={night ? 0.02 : -0.015} contrast={night ? 0.03 : 0.07} />
      <HueSaturation saturation={night ? -0.04 : 0.02} />
      <SMAA />
    </EffectComposer>
  )
}

export function MapCanvas() {
  const night = useMap((s) => s.night)
  const scene = useMemo(() => {
    const t0 = performance.now()
    const s = buildScene()
    if (import.meta.env.DEV) (globalThis as unknown as Record<string, unknown>).__buildMs = Math.round(performance.now() - t0)
    return s
  }, [])
  const onMissed = () => {
    document.body.style.cursor = ''
  }
  useEffect(() => {
    if (import.meta.env.DEV) (globalThis as unknown as Record<string, unknown>).__scene = scene
  }, [scene])
  return (
    <Canvas
      className="map-canvas"
      orthographic
      shadows="percentage"
      frameloop="demand"
      /*
       * Sui dispositivi touch la risoluzione si ferma a 1,5 volte lo schermo invece
       * di 2: quasi metà dei pixel da disegnare a ogni fotogramma, e su uno schermo
       * piccolo la differenza di nitidezza non si vede. Il computer resta a 2.
       */
      dpr={[1, TOUCH ? 1.5 : 2]}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ near: 1, far: 2000, zoom: 8, position: [200, 200, 200] }}
      onPointerMissed={onMissed}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping
      }}
    >
      <color attach="background" args={[night ? SKY.night : SKY.day]} />
      <StaticRendering night={night} />
      <Lights scene={scene} night={night} />
      <Plinth scene={scene} night={night} />
      <Village scene={scene} night={night} />
      <Stands scene={scene} />
      <CameraRig scene={scene} />
      <Effects night={night} />
    </Canvas>
  )
}

