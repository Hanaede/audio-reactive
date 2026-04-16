# Audio Reactive

App desktop audio reactiva para performance contemporanea y sonido experimental.

La v1 incluye:

- `React + TypeScript + Vite` para la interfaz
- `Tauri 2` para empaquetado desktop
- `Web Audio API` + `AudioWorklet` para analisis de audio en tiempo real
- `Web MIDI API` para control macro desde hardware
- `Three.js` + shaders `WebGL` para las escenas visuales
- editor visual simple de bloques, inspector y presets JSON

## Escenas incluidas

- `Glitch Field`
- `Broken CRT`
- `Analog Bloom Noise`

## Flujo

1. Arranca la app.
2. Pulsa `Armar audio + MIDI`.
3. Concede acceso al microfono o a tu interfaz.
4. Selecciona una escena.
5. Ajusta macros, parametros y ganancias de mapeo.
6. Lanza `Fullscreen` para salida de directo.

## Scripts

```bash
npm install
npm run dev
npm run tauri:dev
```

Build de produccion:

```bash
npm run build
npm run tauri:build
```

Release con auto-update firmado:

```bash
export AUDIO_REACTIVE_RELEASE_BASE_URL="https://github.com/Hanaede/audio-reactive/releases/download/v0.1.1"
npm run release:mac
```

Eso genera:

- el `.app` y el `.dmg`
- el bundle de updater `.app.tar.gz` con su `.sig`
- `src-tauri/release/latest.json`

Sube a GitHub Releases:

- `Audio Reactive.app.tar.gz`
- `Audio Reactive.app.tar.gz.sig`
- `Audio Reactive_0.1.0_aarch64.dmg`
- `latest.json`

La app queda preparada para usar por defecto esta URL:

`https://github.com/Hanaede/audio-reactive/releases/latest/download/latest.json`

Desde ese momento, las siguientes versiones se descargan e instalan desde dentro de la app.

## Arquitectura rapida

- `src/components`
  UI principal, stage y canvas de bloques.
- `src/lib/runtime`
  Motores de audio, MIDI, mapeo reactivo, shaders y render.
- `src/store`
  Estado global con `Zustand`.
- `src/data/presets.ts`
  Presets base y layout del patch.

## Estado actual

El MVP esta centrado en:

- audio en vivo
- MIDI CC basico
- escenas procedurales experimentales
- macros performativas
- import/export de presets
- safe mode, FPS y latencia visibles
- updater configurable con feed URL y releases firmadas

Quedan fuera de esta v1:

- video/camara
- mapping espacial
- multisalida avanzada
- scripting libre de shaders
- colaboracion en red
