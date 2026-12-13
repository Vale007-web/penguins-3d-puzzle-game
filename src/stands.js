import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { layout } from './config.js'
import { createTextSprite, setTextSprite } from './ui.js'

const surfboardUrl = new URL('./assets/models/surfboard.glb', import.meta.url).href
const standBenchRockHeight = 0.5
// Local surfboard rotation in degrees, applied once on both bench and conveyor.
const surfboardRotationOffset = {
  x: 0,
  y: 180,
  z: 90,
}
// Rotation of the support relative to the penguin while traveling on the belt.
const standConveyorRotation = {
  x: 0,
  y: -90,
  z: 90,
}

function createRockGeometry() {
  const geometry = new THREE.IcosahedronGeometry(1, 1)
  const positions = geometry.getAttribute('position')
  const vertex = new THREE.Vector3()

  for (let index = 0; index < positions.count; index += 1) {
    vertex.fromBufferAttribute(positions, index)
    const displacement = 0.9 + Math.random() * 0.2
    positions.setXYZ(
      index,
      vertex.x * displacement,
      vertex.y * (0.92 + Math.random() * 0.16),
      vertex.z * displacement,
    )
  }

  geometry.computeVertexNormals()
  return geometry
}

function createRotationQuaternion(rotation) {
  return new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      THREE.MathUtils.degToRad(rotation.x),
      THREE.MathUtils.degToRad(rotation.y),
      THREE.MathUtils.degToRad(rotation.z),
    ),
  )
}

export function createStandSystem(scene) {
  const standMeshes = []
  const availableStands = []
  const returningStands = []

  const platform = new THREE.Mesh(
    createRockGeometry(),
    new THREE.MeshStandardMaterial({
      color: 0x77746d,
      roughness: 0.94,
      flatShading: true,
    }),
  )
  platform.scale.set(
    layout.standBenchWidth / 2,
    standBenchRockHeight / 2,
    layout.standBenchDepth / 2,
  )
  platform.position.set(
    layout.standBenchX,
    standBenchRockHeight / 2,
    layout.standBenchZ,
  )
  platform.castShadow = true
  platform.receiveShadow = true
  scene.add(platform)

  const standSpacing = layout.standThickness + 0.35
  const firstX = layout.standBenchX - ((layout.maxStands - 1) * standSpacing) / 2

  for (let index = 0; index < layout.maxStands; index += 1) {
    const stand = new THREE.Group()
    stand.position.set(
      firstX + index * standSpacing,
      0.25 + layout.playerBoxSize / 2,
      layout.standBenchZ,
    )
    stand.userData.stackPosition = stand.position.clone()
    stand.userData.stackRotation = stand.rotation.clone()
    stand.userData.trackMountRotation = createRotationQuaternion(standConveyorRotation)
    scene.add(stand)
    standMeshes.push(stand)
    availableStands.push(stand)
  }

  async function initialize() {
    const gltf = await new GLTFLoader().loadAsync(surfboardUrl)
    const surfboardTemplate = gltf.scene.getObjectByName('Surfboard')
    if (!surfboardTemplate) {
      throw new Error('The surfboard model does not contain a Surfboard mesh.')
    }

    for (const stand of standMeshes) {
      const surfboard = new THREE.Group()
      const model = surfboardTemplate.clone(true)
      model.rotation.set(0, 0, 0)
      model.updateMatrixWorld(true)
      const bounds = new THREE.Box3().setFromObject(model)
      const center = bounds.getCenter(new THREE.Vector3())
      const width = bounds.getSize(new THREE.Vector3()).x
      const modelScale = (layout.standThickness / width) * 6.5
      model.scale.multiplyScalar(modelScale)
      model.position.addScaledVector(center, -modelScale)
      model.traverse((part) => {
        if (!part.isMesh) return
        part.castShadow = true
        part.receiveShadow = true
      })
      surfboard.add(model)
      surfboard.rotation.set(
        THREE.MathUtils.degToRad(surfboardRotationOffset.x),
        THREE.MathUtils.degToRad(surfboardRotationOffset.y),
        THREE.MathUtils.degToRad(surfboardRotationOffset.z),
      )
      stand.add(surfboard)
    }
  }

  const counter = createTextSprite(`${availableStands.length}/${layout.maxStands}`)
  counter.position.set(layout.standBenchX, layout.standCounterY, layout.standBenchZ + 2.50)
  counter.scale.set(1.8, 1.36, 1)
  scene.add(counter)

  function updateCounter() {
    setTextSprite(counter, `${availableStands.length}/${layout.maxStands}`)
  }

  function getStackPosition(slot) {
    const spacing = layout.standThickness + 0.35
    const first = layout.standBenchX - ((layout.maxStands - 1) * spacing) / 2
    return new THREE.Vector3(
      first + slot * spacing,
      0.25 + layout.playerBoxSize / 2,
      layout.standBenchZ,
    )
  }

  function animateStand(stand, destination, destinationRotation, onComplete) {
    stand.userData.motion = {
      startPosition: stand.position.clone(),
      destination,
      startRotation: stand.quaternion.clone(),
      destinationRotation: destinationRotation.clone(),
      elapsed: 0,
      onComplete,
    }
  }

  function animateToStackSlot(stand, slot) {
    const destination = getStackPosition(slot)
    stand.userData.stackPosition = destination.clone()
    animateStand(
      stand,
      destination,
      new THREE.Quaternion().setFromEuler(stand.userData.stackRotation),
    )
  }

  function updateStandPosition(box) {
    const stand = box.userData.stand
    if (!stand || stand.userData.motion) return
    stand.position.set(box.position.x, 0.465 + layout.standThickness / 2, box.position.z)
    stand.quaternion.copy(box.quaternion).multiply(stand.userData.trackMountRotation)
  }

  function assign(box, conveyorPath) {
    const stand = availableStands.pop()
    if (!stand) return false

    box.userData.stand = stand
    box.userData.standReady = false
    stand.userData.box = box
    updateCounter()
    for (let index = 0; index < availableStands.length; index += 1) {
      animateToStackSlot(availableStands[index], index + 1)
    }

    const spawnPoint = conveyorPath.getPointAt(0)
    const tangent = conveyorPath.getTangentAt(0).normalize()
    const facing = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize()
    const boxSpawnRotation = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0, -Math.atan2(facing.x, -facing.z), 0),
    )
    animateStand(
      stand,
      new THREE.Vector3(spawnPoint.x, 0.465 + layout.standThickness / 2, spawnPoint.z),
      boxSpawnRotation.multiply(stand.userData.trackMountRotation),
      () => {
        if (box.userData.stand === stand) box.userData.standReady = true
      },
    )
    return true
  }

  function release(box) {
    const stand = box.userData.stand
    if (!stand) return
    delete box.userData.stand
    box.userData.standReady = false
    delete stand.userData.box
    returningStands.push(stand)
    animateStand(
      stand,
      getStackPosition(0),
      new THREE.Quaternion().setFromEuler(stand.userData.stackRotation),
      () => {
        const returnIndex = returningStands.indexOf(stand)
        if (returnIndex !== -1) returningStands.splice(returnIndex, 1)
        availableStands.unshift(stand)
        for (let index = 0; index < availableStands.length; index += 1) {
          animateToStackSlot(availableStands[index], index)
        }
        updateCounter()
      },
    )
  }

  function update(deltaTime) {
    for (const stand of standMeshes) {
      const motion = stand.userData.motion
      if (!motion) {
        if (stand.userData.box) updateStandPosition(stand.userData.box)
        continue
      }
      motion.elapsed += deltaTime
      const progress = Math.min(motion.elapsed / layout.standTravelDuration, 1)
      const easedProgress = progress * progress * (3 - 2 * progress)
      stand.position.lerpVectors(motion.startPosition, motion.destination, easedProgress)
      stand.quaternion.slerpQuaternions(
        motion.startRotation,
        motion.destinationRotation,
        easedProgress,
      )
      if (progress < 1) continue
      stand.position.copy(motion.destination)
      stand.quaternion.copy(motion.destinationRotation)
      delete stand.userData.motion
      motion.onComplete?.()
    }
  }

  function reset() {
    availableStands.length = 0
    returningStands.length = 0
    for (const [index, stand] of standMeshes.entries()) {
      stand.position.copy(getStackPosition(index))
      stand.rotation.copy(stand.userData.stackRotation)
      stand.userData.stackPosition.copy(getStackPosition(index))
      delete stand.userData.motion
      delete stand.userData.box
      availableStands.push(stand)
    }
    updateCounter()
  }

  return {
    initialize,
    assign,
    release,
    updatePosition: updateStandPosition,
    update,
    reset,
    get availableCount() {
      return availableStands.length
    },
  }
}
