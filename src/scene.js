import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { layout, colors } from './config.js'

const palmUrl = new URL('./assets/models/palm.glb', import.meta.url).href
const waterFlowSpeed = 4.0
const trackFadeLength = 3.5
const splashParticleCount = 64
const summerMoteCount = 58
const splashLifeMin = 1.2
const splashLifeMax = 2.2
const splashHeight = 0.3
const cameraTiltDegrees = 26
const cameraHeight = 24
const cameraHudClearance = 4.5
const beachSurfaceY = -0.42
const beachColor = 0xeacb72
const palmScale = 0.95
const palmPosition = { x: -9.5, y:3.2, z: 26.7 }
const palmRotation = { x: -10, y: 85, z: 0 }
const stonePositions = [
  { x: 9.4, z: 28.1 },
  { x: 10.8, z: 20.6 },
  { x: 11.1, z: 19.3 },
]
const stoneRotations = [
  { x: 0, y: -98, z: 90 },
  { x: 0, y: 12, z: 150 },
  { x: 0, y: -125, z: 40 },
]
const stoneScale = [1.75, 1.08, 0.76]
const cameraTilt = THREE.MathUtils.degToRad(cameraTiltDegrees)
const cameraDepthOffset = cameraHeight * Math.tan(cameraTilt)

export function createGameScene(app) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(colors.background)

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  camera.position.set(0, cameraHeight, cameraDepthOffset)
  camera.up.set(0, 0, -1)
  camera.lookAt(0, 0, 0)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1

  const { path, segments } = createConveyorPath()
  const oceanTime = { value: 0 }
  addLighting(scene)
  addEnvironment(scene, oceanTime)
  addSandyBeach(scene)
  const beachProps = addBeachStones(scene)
  const summerMotes = createSummerMotes()
  scene.add(summerMotes.points)
  const splashParticles = addConveyorLoop(scene, path, oceanTime)

  const resize = () => resizeGameView(app, camera, renderer)
  return {
    scene,
    camera,
    renderer,
    conveyorPath: path,
    conveyorSegments: segments,
    initialize: beachProps.initialize,
    resize,
    update(deltaTime) {
      oceanTime.value += deltaTime
      splashParticles.update(deltaTime)
      summerMotes.update(deltaTime)
    },
  }
}

function addLighting(scene) {
  scene.add(new THREE.HemisphereLight(colors.white, colors.hemisphereGround, 2))

  const sunlight = new THREE.DirectionalLight(colors.sunlight, 2.5)
  sunlight.position.set(-8, 30, 22)
  sunlight.castShadow = true
  sunlight.shadow.mapSize.set(2048, 2048)
  sunlight.shadow.camera.left = -22
  sunlight.shadow.camera.right = 22
  sunlight.shadow.camera.top = 24
  sunlight.shadow.camera.bottom = -24
  sunlight.shadow.camera.near = 0.5
  sunlight.shadow.camera.far = 80
  sunlight.shadow.normalBias = 0.03
  sunlight.target.position.set(0, 0, 12)
  sunlight.shadow.camera.updateProjectionMatrix()
  scene.add(sunlight, sunlight.target)
}

function addEnvironment(scene, oceanTime) {
  const oceanMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    transparent: true,
    opacity: 0.6,
    depthTest: true,
    depthWrite: false,
  })
  oceanMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uOceanTime = oceanTime
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vOceanPosition;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 oceanWorldPosition = modelMatrix * vec4(position, 1.0);
        vOceanPosition = oceanWorldPosition.xz;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uOceanTime;
        varying vec2 vOceanPosition;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float oceanGradient = smoothstep(-22.0, 35.0, vOceanPosition.y);
        vec3 oceanColor = mix(
          vec3(0.006, 0.045, 0.15),
          vec3(0.02, 0.72, 0.82),
          oceanGradient
        );
        float flowX = vOceanPosition.x - uOceanTime * 1.25;
        float broadWave = sin(flowX * 0.24 + sin(vOceanPosition.y * 0.12) * 1.4);
        float fineWave = sin(flowX * 0.57 + vOceanPosition.y * 0.08);
        float currentLine = smoothstep(
          0.88,
          0.99,
          sin(flowX * 0.34 + sin(vOceanPosition.y * 0.16) * 1.8)
        );
        oceanColor += broadWave * 0.014 + fineWave * 0.006;
        oceanColor += currentLine * 0.025;
        diffuseColor.rgb = oceanColor;`,
      )
  }
  oceanMaterial.customProgramCacheKey = () => 'procedural-ocean-background-v2-world-gradient'

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 148),
    oceanMaterial,
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -1.25
  ground.renderOrder = 1
  ground.receiveShadow = true
  scene.add(ground)
}

function addSandyBeach(scene) {
  const beachWidth = 80
  const shoreZ = layout.playerBoxesTopZ - layout.playerBoxSize / 2
  const beachEndZ = shoreZ + 100
  const shorelineSegments = 80
  const shorelineWaveAmplitude = 0.28
  const shorelineWaveLength = 8
  const beachShape = new THREE.Shape()
  for (let index = 0; index <= shorelineSegments; index += 1) {
    const progress = index / shorelineSegments
    const x = -beachWidth / 2 + progress * beachWidth
    const normalizedX = (x / (beachWidth / 2)) ** 2
    const convexArch = 0.75 * (1 - normalizedX)
    const wave = Math.sin((2 * Math.PI * x) / shorelineWaveLength) *
      shorelineWaveAmplitude
    const z = shoreZ - convexArch + wave
    if (index === 0) beachShape.moveTo(x, z)
    else beachShape.lineTo(x, z)
  }
  beachShape.lineTo(beachWidth / 2, beachEndZ)
  beachShape.lineTo(-beachWidth / 2, beachEndZ)
  beachShape.closePath()

  const beach = new THREE.Mesh(
    new THREE.ShapeGeometry(beachShape, 32),
    new THREE.MeshStandardMaterial({
      color: beachColor,
      roughness: 1,
      side: THREE.DoubleSide,
    }),
  )
  beach.geometry.rotateX(Math.PI / 2)
  beach.position.y = beachSurfaceY
  beach.receiveShadow = true
  beach.renderOrder = 4
  scene.add(beach)
}

function addBeachStones(scene) {
  const stoneGeometry = new THREE.IcosahedronGeometry(1, 1)
  const stoneMaterial = new THREE.MeshStandardMaterial({
    color: 0x77746d,
    roughness: 1,
    flatShading: true,
  })
  const stoneShapes = [
    { x: -0.95, y: 0.72, z: 0, scale: [1.05, 0.78, 0.9] },
    { x: 0, y: 0.98, z: -0.12, scale: [1.16, 1.02, 1] },
    { x: 0.92, y: 0.67, z: 0.08, scale: [1, 0.72, 0.86] },
    { x: 0.05, y: 0.49, z: 0.68, scale: [0.92, 0.58, 0.76] },
  ]

  for (const [index, stone] of stonePositions.entries()) {
    const stoneGroup = new THREE.Group()
    stoneGroup.position.set(stone.x, beachSurfaceY, stone.z)
    const rotation = stoneRotations[index]
    stoneGroup.rotation.set(
      THREE.MathUtils.degToRad(rotation.x),
      THREE.MathUtils.degToRad(rotation.y),
      THREE.MathUtils.degToRad(rotation.z),
    )
    stoneGroup.scale.setScalar(stoneScale[index])
    for (const shape of stoneShapes) {
      const rock = new THREE.Mesh(stoneGeometry, stoneMaterial)
      rock.position.set(shape.x, shape.y, shape.z)
      rock.scale.set(...shape.scale)
      rock.castShadow = true
      rock.receiveShadow = true
      stoneGroup.add(rock)
    }
    scene.add(stoneGroup)
  }

  const palmPromise = new GLTFLoader().loadAsync(palmUrl).then((gltf) => {
    const palmTemplate = gltf.scene.getObjectByName('Palm')
    if (!palmTemplate) {
      throw new Error('The palm model does not contain a Palm mesh.')
    }

    const palm = new THREE.Group()
    const model = palmTemplate.clone(true)
    model.scale.multiplyScalar(palmScale)
    palm.add(model)
    palm.rotation.set(
      THREE.MathUtils.degToRad(palmRotation.x),
      THREE.MathUtils.degToRad(palmRotation.y),
      THREE.MathUtils.degToRad(palmRotation.z),
    )
    palm.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(palm)
    const center = bounds.getCenter(new THREE.Vector3())
    palm.position.x += palmPosition.x - center.x
    palm.position.y += palmPosition.y - center.y
    palm.position.y += beachSurfaceY - bounds.min.y
    palm.position.z += palmPosition.z - center.z
    palm.traverse((part) => {
      if (!part.isMesh) return
      part.castShadow = true
      part.receiveShadow = true
    })
    scene.add(palm)
  })

  return { initialize: () => palmPromise }
}

function createSummerMotes() {
  const positions = new Float32Array(summerMoteCount * 3)
  const colors = new Float32Array(summerMoteCount * 3)
  const motion = []
  const warmGold = new THREE.Color(0xffd273)
  const softWhite = new THREE.Color(0xfff5d6)
  const color = new THREE.Color()

  for (let index = 0; index < summerMoteCount; index += 1) {
    positions[index * 3] = THREE.MathUtils.randFloatSpread(26)
    positions[index * 3 + 1] = THREE.MathUtils.randFloat(0.5, 5.5)
    positions[index * 3 + 2] = THREE.MathUtils.randFloat(-17, 29)
    color.copy(warmGold).lerp(softWhite, Math.random() * 0.75)
    colors[index * 3] = color.r
    colors[index * 3 + 1] = color.g
    colors[index * 3 + 2] = color.b
    motion.push({
      driftX: THREE.MathUtils.randFloat(-0.12, 0.12),
      driftY: THREE.MathUtils.randFloat(0.04, 0.14),
      driftZ: THREE.MathUtils.randFloat(-0.1, 0.1),
      phase: Math.random() * Math.PI * 2,
      sway: THREE.MathUtils.randFloat(0.08, 0.3),
    })
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const textureCanvas = document.createElement('canvas')
  textureCanvas.width = 64
  textureCanvas.height = 64
  const context = textureCanvas.getContext('2d')
  if (!context) throw new Error('Unable to create the summer mote texture.')
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.18, 'rgba(255,255,255,0.9)')
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.28)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)

  const texture = new THREE.CanvasTexture(textureCanvas)
  const material = new THREE.PointsMaterial({
    map: texture,
    size: 6,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: false,
  })
  const points = new THREE.Points(geometry, material)
  points.renderOrder = 5

  let elapsed = 0
  function update(deltaTime) {
    elapsed += deltaTime
    for (let index = 0; index < summerMoteCount; index += 1) {
      const offset = index * 3
      const particleMotion = motion[index]
      const phase = elapsed * 0.55 + particleMotion.phase
      positions[offset] +=
        (particleMotion.driftX + Math.sin(phase) * particleMotion.sway) * deltaTime
      positions[offset + 1] += particleMotion.driftY * deltaTime
      positions[offset + 2] +=
        (particleMotion.driftZ + Math.cos(phase * 0.7) * particleMotion.sway) *
        deltaTime

      if (positions[offset + 1] > 6) {
        positions[offset + 1] = 0.35
        positions[offset] = THREE.MathUtils.randFloatSpread(26)
        positions[offset + 2] = THREE.MathUtils.randFloat(-17, 29)
      }
      if (positions[offset] < -14) positions[offset] = 14
      else if (positions[offset] > 14) positions[offset] = -14
      if (positions[offset + 2] < -18) positions[offset + 2] = 30
      else if (positions[offset + 2] > 30) positions[offset + 2] = -18
    }
    geometry.attributes.position.needsUpdate = true
  }

  return { points, update }
}

function addConveyorLoop(scene, path, oceanTime) {
  const pathLength = path.getLength()
  const track = new THREE.Mesh(
    createTrackRibbon(path, layout.trackBandWidth, 0.08, 128),
    createFlowingWaterMaterial(oceanTime, 'outer', pathLength),
  )
  track.castShadow = false
  track.receiveShadow = true
  track.renderOrder = 2
  scene.add(track)

  const splashParticles = createWaterSplashParticles(path, layout.trackBandWidth)
  scene.add(splashParticles.mesh)

  const beltSurface = new THREE.Mesh(
    createTrackRibbon(path, layout.trackBandWidth - 0.28, 0.465, 128),
    createFlowingWaterMaterial(oceanTime, 'inner', pathLength),
  )
  beltSurface.receiveShadow = true
  beltSurface.renderOrder = 3
  scene.add(beltSurface)
  return splashParticles
}

const thinLineTurbulence = 0.70

function createFlowingWaterMaterial(oceanTime, layer, pathLength) {
  const waterMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: layer === 'outer' ? 0.3 : 0.38,
    metalness: 0.12,
    transparent: true,
    opacity: 0.8,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  waterMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uFlowTime = oceanTime
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vWaterUv;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vWaterUv = uv;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uFlowTime;
        varying vec2 vWaterUv;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float flowDistance = vWaterUv.x - uFlowTime * ${waterFlowSpeed.toFixed(1)};
        float crossWave = sin(vWaterUv.y * 8.0 + flowDistance * 0.0);
        float longWave = sin(flowDistance * 0.9 + crossWave * 0.32);
        float crest = smoothstep(0.72, 0.98, longWave);
        float ripple = smoothstep(
          0.74,
          0.799,
          sin(
            flowDistance * -0.3 +
              vWaterUv.y * 20.0 +
              sin(flowDistance * 0.7) * ${thinLineTurbulence.toFixed(2)}
          )
        );
        float trackFade = smoothstep(0.0, ${trackFadeLength.toFixed(1)}, vWaterUv.x) *
          (1.0 - smoothstep(
            ${(pathLength - trackFadeLength).toFixed(2)},
            ${pathLength.toFixed(2)},
            vWaterUv.x
          ));
        ${
          layer === 'outer'
            ? `vec3 waterDeep = vec3(0.012, 0.20, 0.34);
        vec3 waterLight = vec3(0.025, 0.46, 0.58);
        float highlightStrength = 0.1;`
            : `vec3 waterDeep = vec3(0.008, 0.12, 0.24);
        vec3 waterLight = vec3(0.018, 0.32, 0.45);
        float highlightStrength = 0.075;`
        }
        diffuseColor.rgb = mix(waterDeep, waterLight, crest * 0.58);
        diffuseColor.rgb += ripple * highlightStrength;
        diffuseColor.a *= trackFade;`,
      )
  }
  waterMaterial.customProgramCacheKey = () =>
    `flowing-water-${layer}-v1-${waterFlowSpeed}-${thinLineTurbulence}-${pathLength}-${trackFadeLength}`
  return waterMaterial
}

function createTrackRibbon(path, width, y, subdivisions) {
  const positions = []
  const uvs = []
  const indices = []
  const halfWidth = width / 2
  const pathLength = path.getLength()

  for (let index = 0; index <= subdivisions; index += 1) {
    const progress = index / subdivisions
    const point = path.getPointAt(progress)
    const tangent = path.getTangentAt(progress).normalize()
    const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x)
    const edgeA = point.clone().addScaledVector(perpendicular, halfWidth)
    const edgeB = point.clone().addScaledVector(perpendicular, -halfWidth)
    positions.push(edgeA.x, y, edgeA.z, edgeB.x, y, edgeB.z)
    const distance = progress * pathLength
    uvs.push(distance, 0, distance, 1)

    if (index < subdivisions) {
      const vertex = index * 2
      indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createWaterSplashParticles(path, trackWidth) {
  const pathLength = path.getLength()
  const geometry = new THREE.IcosahedronGeometry(0.15, 1)
  geometry.scale(0.65, 0.65, 2.2)
  geometry.setAttribute(
    'instanceAlpha',
    new THREE.InstancedBufferAttribute(new Float32Array(splashParticleCount), 1),
  )
  const material = new THREE.MeshBasicMaterial({
    color: 0xc9f7ff,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float instanceAlpha;
        varying float vInstanceAlpha;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vInstanceAlpha = instanceAlpha;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vInstanceAlpha;`,
      )
      .replace(
        '#include <output_fragment>',
        `#include <output_fragment>
        gl_FragColor.a *= vInstanceAlpha;`,
      )
  }
  material.customProgramCacheKey = () => 'water-splash-particles-v1'

  const mesh = new THREE.InstancedMesh(geometry, material, splashParticleCount)
  mesh.castShadow = false
  mesh.renderOrder = 3.5

  const particles = Array.from({ length: splashParticleCount }, (_, index) => {
    const lifetime =
      splashLifeMin + Math.random() * (splashLifeMax - splashLifeMin)
    return {
      side: index % 2 === 0 ? -1 : 1,
      startDistance: Math.random() * pathLength,
      age: Math.random() * lifetime,
      lifetime,
      phase: Math.random() * Math.PI * 2,
      size: 0.8 + Math.random() * 0.6,
      lateralOffset: (Math.random() - 0.5) * 0.16,
    }
  })
  const alphaAttribute = geometry.getAttribute('instanceAlpha')
  const dummy = new THREE.Object3D()
  const point = new THREE.Vector3()
  const tangent = new THREE.Vector3()
  const perpendicular = new THREE.Vector3()
  const longitudinalAxis = new THREE.Vector3(0, 0, 1)
  const color = new THREE.Color()

  function update(deltaTime) {
    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index]
      particle.age += deltaTime
      if (particle.age >= particle.lifetime) {
        particle.age = 0
        particle.startDistance = Math.random() * pathLength
        particle.lifetime =
          splashLifeMin + Math.random() * (splashLifeMax - splashLifeMin)
        particle.phase = Math.random() * Math.PI * 2
        particle.size = 0.8 + Math.random() * 0.6
        particle.lateralOffset = (Math.random() - 0.5) * 0.16
      }

      const lifeProgress = particle.age / particle.lifetime
      const distance =
        (particle.startDistance + waterFlowSpeed * particle.age) % pathLength
      const progress = distance / pathLength
      path.getPointAt(progress, point)
      path.getTangentAt(progress, tangent).normalize()
      perpendicular.set(-tangent.z, 0, tangent.x)
      const sideOffset =
        particle.side * (trackWidth / 2 + 0.08 + particle.lateralOffset)
      const fadeIn = THREE.MathUtils.smoothstep(lifeProgress, 0, 0.22)
      const fadeOut = 1 - THREE.MathUtils.smoothstep(lifeProgress, 0.72, 1)
      const lifeScale = Math.sin(Math.PI * lifeProgress)
      const alpha = fadeIn * fadeOut
      const bounce =
        Math.abs(Math.sin(lifeProgress * Math.PI * 3 + particle.phase)) *
        splashHeight *
        alpha

      dummy.position
        .copy(point)
        .addScaledVector(perpendicular, sideOffset)
      dummy.position.y = 0.12 + bounce
      const scale = particle.size * (0.45 + lifeScale * 0.75)
      dummy.scale.setScalar(scale)
      dummy.quaternion.setFromUnitVectors(longitudinalAxis, tangent)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
      alphaAttribute.setX(index, alpha)
      color.setHSL(0.52, 0.55, 0.82 + Math.sin(particle.phase) * 0.08)
      mesh.setColorAt(index, color)
    }
    alphaAttribute.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.instanceMatrix.needsUpdate = true
  }

  update(0)
  return { mesh, update }
}

function createConveyorPath() {
  const halfWidth = layout.beltWidth / 2 - layout.trackBandWidth / 2
  const halfDepth = layout.beltDepth / 2 - layout.trackBandWidth / 2
  const radius = layout.beltCornerRadius - layout.trackBandWidth / 2
  const path = new THREE.CurvePath()
  const segments = []
  const point = (x, z) => new THREE.Vector3(x, 0, z + layout.beltZ)
  let current = point(-halfWidth + radius, halfDepth)

  const addLine = (end, side) => {
    const curve = new THREE.LineCurve3(current, end)
    path.add(curve)
    segments.push({ curve, type: 'straight', side })
    current = end
  }
  const addCorner = (control, end) => {
    const curve = new THREE.QuadraticBezierCurve3(current, control, end)
    path.add(curve)
    segments.push({ curve, type: 'corner' })
    current = end
  }

  addLine(point(halfWidth - radius, halfDepth), 'bottom')
  addCorner(point(halfWidth, halfDepth), point(halfWidth, halfDepth - radius))
  addLine(point(halfWidth, -halfDepth + radius), 'right')
  addCorner(point(halfWidth, -halfDepth), point(halfWidth - radius, -halfDepth))
  addLine(point(-halfWidth + radius, -halfDepth), 'top')
  addCorner(point(-halfWidth, -halfDepth), point(-halfWidth, -halfDepth + radius))
  addLine(point(-halfWidth, halfDepth - radius), 'left')

  return { path, segments }
}

function resizeGameView(app, camera, renderer) {
  const { width, height } = app.getBoundingClientRect()
  if (width === 0 || height === 0) return

  const aspect = width / height
  const boxSpacing = layout.playerBoxSize + layout.playerBoxGap
  const benchHalfWidth =
    ((layout.boxColumns - 1) * boxSpacing) / 2 + layout.playerBoxSize / 2
  const worldMinX = Math.min(
    -layout.beltWidth / 2,
    layout.standBenchX - layout.standBenchWidth / 2,
    -benchHalfWidth,
  )
  const worldMaxX = Math.max(
    layout.beltWidth / 2,
    layout.standBenchX + layout.standBenchWidth / 2,
    benchHalfWidth,
  )
  const requiredWidth =
    2 * Math.max(Math.abs(worldMinX), Math.abs(worldMaxX)) +
    layout.horizontalPadding * 2
  const worldTop = layout.beltZ - layout.beltDepth / 2 - layout.trackBandWidth / 2
  const visibleBenchRows = Math.min(3, layout.boxRows)
  const firstBenchRowZ = layout.playerBoxesTopZ
  const playerBenchMinZ = firstBenchRowZ - layout.playerBoxSize / 2
  const playerBenchMaxZ =
    firstBenchRowZ +
    (visibleBenchRows - 1) * boxSpacing +
    layout.playerBoxSize / 2
  const worldBottom = Math.max(
    layout.beltZ + layout.beltDepth / 2 + layout.trackBandWidth / 2,
    layout.waitingSlotZ + layout.playerBoxSize / 2,
    playerBenchMaxZ,
    layout.standBenchZ + layout.standBenchDepth / 2,
  )
  const worldMinZ = Math.min(
    worldTop,
    layout.waitingSlotZ - layout.playerBoxSize / 2,
    playerBenchMinZ,
    layout.standBenchZ - layout.standBenchDepth / 2,
  )
  const centerZ = (worldMinZ + worldBottom) / 2
  const cameraUpY = Math.sin(cameraTilt)
  const cameraUpZ = -Math.cos(cameraTilt)
  const maxWorldY = Math.max(
    layout.playerBoxSize + 0.57,
    layout.standCounterY + 0.68,
  )
  const projectedBounds = [worldMinZ, worldBottom].flatMap((z) =>
    [0, maxWorldY].map((y) => y * cameraUpY + (z - centerZ) * cameraUpZ),
  )
  const projectedMin = Math.min(...projectedBounds)
  const projectedMax = Math.max(...projectedBounds)
  const verticalFitHeight =
    projectedMax - projectedMin + layout.verticalPadding * 2
  const horizontalFitHeight = requiredWidth / aspect
  const viewHeight =
    Math.max(verticalFitHeight, horizontalFitHeight) + cameraHudClearance
  const viewWidth = viewHeight * aspect
  const viewCenterY =
    (projectedMin + projectedMax) / 2 + cameraHudClearance / 2

  camera.left = -viewWidth / 2
  camera.right = viewWidth / 2
  camera.top = viewCenterY + viewHeight / 2
  camera.bottom = viewCenterY - viewHeight / 2
  camera.position.set(0, cameraHeight, centerZ + cameraDepthOffset)
  camera.lookAt(0, 0, centerZ)
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}
