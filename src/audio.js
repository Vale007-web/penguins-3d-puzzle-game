const penguinClickSoundUrl = new URL(
  './assets/sfx/penguin_click.wav',
  import.meta.url,
).href
const cubeBreakSoundUrl = new URL(
  './assets/sfx/cube_break.wav',
  import.meta.url,
).href

export function createGameAudio() {
  const AudioContextClass = window.AudioContext
  if (!AudioContextClass) {
    throw new Error('Web Audio is not supported in this browser.')
  }

  const audioContext = new AudioContextClass()
  let soundMuted = false
  let soundVolume = 0.7
  let penguinClickBuffer
  let cubeBreakBuffer

  async function loadSoundBuffer(url) {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Unable to load game audio (${response.status}): ${url}`)
    }
    return audioContext.decodeAudioData(await response.arrayBuffer())
  }

  const initializePromise = Promise.all([
    loadSoundBuffer(penguinClickSoundUrl),
    loadSoundBuffer(cubeBreakSoundUrl),
  ]).then(([clickBuffer, breakBuffer]) => {
    penguinClickBuffer = clickBuffer
    cubeBreakBuffer = breakBuffer
  })

  function playSound(buffer) {
    if (soundMuted || soundVolume === 0) return
    if (!buffer) throw new Error('Game audio was played before initialization.')

    const source = audioContext.createBufferSource()
    const gain = audioContext.createGain()
    source.buffer = buffer
    gain.gain.value = soundVolume
    source.connect(gain)
    gain.connect(audioContext.destination)
    source.addEventListener(
      'ended',
      () => {
        source.disconnect()
        gain.disconnect()
      },
      { once: true },
    )
    source.start()
  }

  return {
    initialize() {
      return initializePromise
    },
    unlock() {
      return audioContext.resume()
    },
    playPenguinClick() {
      playSound(penguinClickBuffer)
    },
    playCubeBreak() {
      playSound(cubeBreakBuffer)
    },
    setSettings({ muted, volume }) {
      soundMuted = muted
      soundVolume = Math.max(0, Math.min(1, volume))
    },
  }
}
