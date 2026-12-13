import * as THREE from 'three'
import { layout } from './config.js'

const targetImageUrl = new URL(
  './assets/textures/pixel-art-26x26.png',
  import.meta.url,
).href

export async function loadTargetPixelColors() {
  const image = new Image()
  image.src = targetImageUrl
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = layout.targetCount
  canvas.height = layout.targetCount
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Unable to create the target image canvas context.')

  context.drawImage(image, 0, 0, layout.targetCount, layout.targetCount)
  const { data } = context.getImageData(
    0,
    0,
    layout.targetCount,
    layout.targetCount,
  )
  return Array.from({ length: layout.targetCount }, (_, row) =>
    Array.from({ length: layout.targetCount }, (_, column) => {
      const pixelIndex = (row * layout.targetCount + column) * 4
      return (data[pixelIndex] << 16) | (data[pixelIndex + 1] << 8) | data[pixelIndex + 2]
    }),
  )
}

export function createTargetGrid(scene, targets, targetGrid, pixelColors) {
  const spacing = layout.targetSize + layout.targetGap
  const offset = ((layout.targetCount - 1) * spacing) / 2

  for (let row = 0; row < layout.targetCount; row += 1) {
    for (let column = 0; column < layout.targetCount; column += 1) {
      const color = pixelColors[row][column]
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(layout.targetSize, layout.targetSize, layout.targetSize),
        new THREE.MeshStandardMaterial({ color, roughness: 0.68 }),
      )
      cube.position.set(
        column * spacing - offset,
        layout.targetSize / 2,
        row * spacing - offset + layout.beltZ,
      )
      cube.userData.gridRow = row
      cube.userData.gridColumn = column
      cube.userData.color = color
      cube.castShadow = true
      cube.receiveShadow = true
      scene.add(cube)
      targets.push(cube)
      targetGrid[row][column] = cube
    }
  }
}
