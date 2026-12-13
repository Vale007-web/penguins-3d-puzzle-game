import * as THREE from 'three'
import { layout, colors } from './config.js'

export function createTextSprite(text) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Unable to create the 3D text canvas.')

  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  const sprite = new THREE.Sprite(material)
  sprite.renderOrder = 2
  sprite.userData.canvas = canvas
  sprite.userData.context = context
  sprite.userData.texture = texture
  setTextSprite(sprite, text)
  return sprite
}

export function setTextSprite(sprite, text) {
  const { canvas, context, texture } = sprite.userData
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.font = 'bold 240px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineWidth = 30
  context.strokeStyle = colors.textOutline
  context.fillStyle = colors.white
  context.strokeText(text, canvas.width / 2, canvas.height / 2)
  context.fillText(text, canvas.width / 2, canvas.height / 2)
  texture.needsUpdate = true
}

export function addAmmoCounter(box) {
  const canvas = document.createElement('canvas')
  canvas.width = 192
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Unable to create the ammo counter canvas.')

  context.font = 'bold 104px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineWidth = 10
  context.strokeStyle = colors.ammoOutline
  context.fillStyle = colors.white
  context.strokeText(String(box.userData.ammo), canvas.width / 2, canvas.height / 2)
  context.fillText(String(box.userData.ammo), canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  const counter = new THREE.Sprite(material)
  counter.renderOrder = 10
  counter.scale.set(1.53, 0.93, 1)
  counter.position.set(0, layout.playerBoxSize / 2 + 0.1, 0)
  box.add(counter)
  box.userData.ammoCounter = { canvas, context, texture, sprite: counter }
}

export function updateAmmoCounter(box) {
  const { canvas, context, texture } = box.userData.ammoCounter
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.font = 'bold 104px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineWidth = 8
  context.strokeStyle = colors.ammoOutline
  context.fillStyle = colors.white
  context.strokeText(String(box.userData.ammo), canvas.width / 2, canvas.height / 2)
  context.fillText(String(box.userData.ammo), canvas.width / 2, canvas.height / 2)
  texture.needsUpdate = true
}

export function createGameUI(app) {
  app.style.position = 'relative'

  const startScreen = document.createElement('div')
  startScreen.className = 'game-start'
  startScreen.setAttribute('role', 'dialog')
  startScreen.setAttribute('aria-modal', 'true')
  startScreen.setAttribute('aria-label', 'Start game')
  const startPanel = document.createElement('div')
  startPanel.className = 'game-start__panel'
  const startEmblem = document.createElement('div')
  startEmblem.className = 'game-start__emblem'
  startEmblem.setAttribute('aria-hidden', 'true')
  startEmblem.textContent = '🐧'
  const startTitle = document.createElement('h1')
  startTitle.textContent = 'Ready to dive in?'
  const startSubtitle = document.createElement('p')
  startSubtitle.textContent = 'A splash of fun is waiting!'
  const startButton = document.createElement('button')
  startButton.className = 'game-start__button'
  startButton.type = 'button'
  startButton.disabled = true
  startButton.textContent = 'Getting things ready…'
  const startStatus = document.createElement('span')
  startStatus.className = 'game-start__status'
  startStatus.setAttribute('role', 'status')
  startStatus.textContent = 'Loading your ocean…'
  startPanel.append(startEmblem, startTitle, startSubtitle, startButton, startStatus)
  startScreen.append(startPanel)
  app.append(startScreen)

  const hud = document.createElement('div')
  hud.className = 'game-hud'
  hud.setAttribute('aria-label', 'Game status')

  const levelBadge = document.createElement('div')
  levelBadge.className = 'game-hud__level'
  levelBadge.innerHTML = '<span class="game-hud__level-caption">WORLD</span><strong>Level 1</strong>'

  const progressPanel = document.createElement('section')
  progressPanel.className = 'game-hud__progress'
  progressPanel.setAttribute('aria-label', 'Cube destruction progress')
  const progressTitle = document.createElement('span')
  progressTitle.textContent = 'OCEAN CLEANUP'
  const progressValue = document.createElement('strong')
  progressValue.className = 'game-hud__progress-value'
  progressValue.textContent = '0%'
  const progressTrack = document.createElement('div')
  progressTrack.className = 'game-hud__progress-track'
  progressTrack.setAttribute('role', 'progressbar')
  progressTrack.setAttribute('aria-label', 'Destroyed cubes')
  progressTrack.setAttribute('aria-valuemin', '0')
  progressTrack.setAttribute('aria-valuemax', '100')
  progressTrack.setAttribute('aria-valuenow', '0')
  const progressFill = document.createElement('div')
  progressFill.className = 'game-hud__progress-fill'
  progressTrack.append(progressFill)
  progressPanel.append(progressTitle, progressValue, progressTrack)

  const actions = document.createElement('div')
  actions.className = 'game-hud__actions'
  const scoreBadge = document.createElement('div')
  scoreBadge.className = 'game-hud__score'
  scoreBadge.setAttribute('aria-label', 'Destroyed cubes')
  const scoreIcon = document.createElement('span')
  scoreIcon.className = 'game-hud__score-icon'
  scoreIcon.setAttribute('aria-hidden', 'true')
  scoreIcon.textContent = '✦'
  const scoreValue = document.createElement('strong')
  scoreValue.textContent = '0'
  scoreBadge.append(scoreIcon, scoreValue)

  const pauseButton = document.createElement('button')
  pauseButton.className = 'game-hud__pause'
  pauseButton.type = 'button'
  pauseButton.setAttribute('aria-label', 'Pause game')
  pauseButton.title = 'Pause'
  pauseButton.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="2.5"/><rect x="14" y="4" width="5" height="16" rx="2.5"/></svg>'
  actions.append(scoreBadge, pauseButton)
  hud.append(levelBadge, progressPanel, actions)
  app.append(hud)

  const pauseScreen = document.createElement('div')
  pauseScreen.className = 'game-pause'
  pauseScreen.hidden = true
  pauseScreen.setAttribute('role', 'dialog')
  pauseScreen.setAttribute('aria-modal', 'true')
  pauseScreen.setAttribute('aria-label', 'Game paused')
  const pausePanel = document.createElement('div')
  pausePanel.className = 'game-pause__panel'
  const pauseTitle = document.createElement('h2')
  pauseTitle.textContent = 'Taking a breather?'
  const pauseSubtitle = document.createElement('p')
  pauseSubtitle.textContent = 'The ocean can wait!'
  const resumeButton = document.createElement('button')
  resumeButton.className = 'game-pause__resume'
  resumeButton.type = 'button'
  resumeButton.textContent = 'Let’s play!'
  const restartButton = document.createElement('button')
  restartButton.className = 'game-pause__restart'
  restartButton.type = 'button'
  restartButton.textContent = 'Restart Game'
  const pauseActions = document.createElement('div')
  pauseActions.className = 'game-pause__actions'
  pauseActions.append(resumeButton, restartButton)

  const audioControls = document.createElement('div')
  audioControls.className = 'game-pause__audio'
  const muteButton = document.createElement('button')
  muteButton.className = 'game-pause__mute'
  muteButton.type = 'button'
  const volumeControl = document.createElement('label')
  volumeControl.className = 'game-pause__volume'
  const volumeLabel = document.createElement('span')
  volumeLabel.textContent = 'Volume'
  const volumeSlider = document.createElement('input')
  volumeSlider.type = 'range'
  volumeSlider.min = '0'
  volumeSlider.max = '1'
  volumeSlider.step = '0.01'
  volumeSlider.value = '0.7'
  volumeSlider.setAttribute('aria-label', 'Sound effects volume')
  volumeControl.append(volumeLabel, volumeSlider)
  audioControls.append(muteButton, volumeControl)
  pausePanel.append(pauseTitle, pauseSubtitle, pauseActions, audioControls)
  pauseScreen.append(pausePanel)
  app.append(pauseScreen)

  const modal = document.createElement('div')
  modal.className = 'game-modal'
  modal.setAttribute('role', 'dialog')
  modal.setAttribute('aria-modal', 'true')
  modal.style.cssText = [
    'position:absolute',
    'inset:0',
    'display:none',
  ].join(';')

  const panel = document.createElement('div')
  panel.className = 'game-modal__panel'
  const title = document.createElement('h2')
  title.className = 'game-modal__title'
  const subtitle = document.createElement('p')
  subtitle.className = 'game-modal__subtitle'
  subtitle.hidden = true
  const retry = document.createElement('button')
  retry.className = 'game-modal__retry'
  retry.type = 'button'
  retry.textContent = 'Play Again'
  retry.addEventListener('click', () => retryHandler?.())
  panel.append(title, subtitle, retry)
  modal.append(panel)
  app.append(modal)

  let retryHandler = null
  let pauseHandler = null
  let startHandler = null
  let audioSettingsHandler = null
  let hasStarted = false
  let muted = false
  let volume = Number(volumeSlider.value)
  const updateAudioControls = () => {
    muteButton.textContent = muted ? 'Sound Off' : 'Sound On'
    muteButton.classList.toggle('game-pause__mute--muted', muted)
    muteButton.setAttribute('aria-pressed', String(muted))
    volumeSlider.disabled = muted
    volumeControl.classList.toggle('game-pause__volume--disabled', muted)
  }
  const setPaused = (paused) => {
    pauseScreen.hidden = !paused
    pauseButton.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game')
    pauseButton.title = paused ? 'Resume' : 'Pause'
    pauseButton.innerHTML = paused
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.8c0-.8.9-1.3 1.6-.8l10.2 7.2a1 1 0 0 1 0 1.6L8.6 20A1 1 0 0 1 7 19.2z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="2.5"/><rect x="14" y="4" width="5" height="16" rx="2.5"/></svg>'
  }
  pauseButton.addEventListener('click', () => pauseHandler?.())
  resumeButton.addEventListener('click', () => pauseHandler?.())
  restartButton.addEventListener('click', () => retryHandler?.())
  muteButton.addEventListener('click', () => {
    muted = !muted
    updateAudioControls()
    audioSettingsHandler?.({ muted, volume })
  })
  volumeSlider.addEventListener('input', () => {
    volume = Number(volumeSlider.value)
    audioSettingsHandler?.({ muted, volume })
  })
  updateAudioControls()
  startButton.addEventListener('click', async () => {
    if (hasStarted || !startHandler) return
    startButton.disabled = true
    startButton.textContent = 'One moment…'
    startStatus.textContent = 'Waking up the waves…'
    try {
      await startHandler()
      hasStarted = true
      startStatus.textContent = 'Let’s splash!'
      startScreen.classList.add('game-start--leaving')
      window.setTimeout(() => {
        startScreen.hidden = true
      }, 420)
    } catch (error) {
      console.error('Unable to start the game audio:', error)
      startStatus.textContent = 'Audio could not start. Tap to try again.'
      startButton.textContent = 'TAP TO PLAY'
      startButton.disabled = false
    }
  })

  return {
    setStartHandler(handler) {
      startHandler = handler
    },
    setStartReady() {
      startButton.disabled = false
      startButton.textContent = 'TAP TO PLAY'
      startStatus.textContent = 'Sound on • adventure ahead'
    },
    updateGameProgress(percentage, destroyedCount = 0) {
      const progress = Math.max(0, Math.min(100, percentage))
      progressValue.textContent = `${Math.round(progress)}%`
      progressFill.style.width = `${progress}%`
      progressTrack.setAttribute('aria-valuenow', String(Math.round(progress)))
      scoreValue.textContent = String(destroyedCount)
    },
    setPauseHandler(handler) {
      pauseHandler = handler
    },
    setAudioSettingsHandler(handler) {
      audioSettingsHandler = handler
      handler?.({ muted, volume })
    },
    setPaused,
    setRetryHandler(handler) {
      retryHandler = handler
    },
    finishGame(state, reason) {
      const victory = state === 'won'
      title.textContent = victory ? 'Victory!' : 'Game Over'
      retry.textContent = victory ? 'Play Again' : 'Try Again'
      subtitle.textContent = victory ? '' : reason ?? ''
      subtitle.hidden = victory || !reason
      modal.className = `game-modal ${victory ? 'game-modal--victory' : 'game-modal--game-over'}`
      panel.className = `game-modal__panel ${victory ? 'game-modal__panel--victory' : 'game-modal__panel--game-over'}`
      modal.style.display = 'flex'
    },
    hideGameOver() {
      modal.style.display = 'none'
      modal.className = 'game-modal'
      panel.className = 'game-modal__panel'
    },
  }
}
