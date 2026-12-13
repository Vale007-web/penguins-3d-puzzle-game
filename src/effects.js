import * as THREE from 'three'
import { layout } from './config.js'

const impactParticleCount = 18
const impactEffectDuration = 0.42

export function createTargetImpactEffects(scene) {
  const effects = []

  function create(target) {
    const particleGeometry = new THREE.IcosahedronGeometry(0.12, 0)
    particleGeometry.setAttribute(
      'instanceOpacity',
      new THREE.InstancedBufferAttribute(
        new Float32Array(impactParticleCount).fill(1),
        1,
      ),
    )
    const particleMaterial = new THREE.MeshBasicMaterial({
      color: 0xdffaff,
      transparent: true,
      depthWrite: false,
    })
    particleMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute float instanceOpacity;
          varying float vInstanceOpacity;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vInstanceOpacity = instanceOpacity;`,
        )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying float vInstanceOpacity;`,
        )
        .replace(
          '#include <output_fragment>',
          `#include <output_fragment>
          gl_FragColor.a *= vInstanceOpacity;`,
        )
    }
    particleMaterial.customProgramCacheKey = () => 'target-impact-particles-v1'

    const particles = new THREE.InstancedMesh(
      particleGeometry,
      particleMaterial,
      impactParticleCount,
    )
    particles.castShadow = false
    particles.renderOrder = 4

    const chunks = Array.from({ length: impactParticleCount }, () => {
      const direction = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 1.8 + 0.35,
        Math.random() * 2 - 1,
      ).normalize()
      return {
        velocity: direction.multiplyScalar(1.5 + Math.random() * 2.5),
        rotation: new THREE.Vector3(
          Math.random() * 8 - 4,
          Math.random() * 8 - 4,
          Math.random() * 8 - 4,
        ),
        size: 0.55 + Math.random() * 0.8,
      }
    })
    const particleOpacity = particleGeometry.getAttribute('instanceOpacity')
    const particleColor = new THREE.Color()
    for (let index = 0; index < chunks.length; index += 1) {
      particleColor.setHSL(
        0.52 + (index % 3) * 0.015,
        0.45,
        0.82 + (index % 4) * 0.025,
      )
      particles.setColorAt(index, particleColor)
    }

    const mistGeometry = new THREE.PlaneGeometry(1.5, 1.5)
    const mistMaterial = new THREE.MeshBasicMaterial({
      color: 0xf1fcff,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    mistMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vMistUv;`,
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
          vMistUv = uv;`,
        )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vMistUv;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float mistRadius = length(vMistUv - vec2(0.5)) * 2.0;
          float mistCore = exp(-mistRadius * mistRadius * 3.0) * 0.45;
          float mistRing = exp(-pow((mistRadius - 0.62) * 8.0, 2.0)) * 0.35;
          diffuseColor.a *= clamp(mistCore + mistRing, 0.0, 0.55);`,
        )
    }
    mistMaterial.customProgramCacheKey = () => 'target-impact-mist-v1'
    const mist = new THREE.Mesh(mistGeometry, mistMaterial)
    mist.rotation.x = -Math.PI / 2
    mist.position.set(
      target.position.x,
      target.position.y + layout.targetSize / 2 + 0.035,
      target.position.z,
    )
    mist.renderOrder = 4.1

    scene.add(particles, mist)
    effects.push({
      particles,
      particleGeometry,
      particleMaterial,
      particleOpacity,
      mist,
      mistGeometry,
      mistMaterial,
      chunks,
      elapsed: 0,
      position: target.position.clone(),
    })
  }

  function dispose(effect) {
    scene.remove(effect.particles, effect.mist)
    effect.particleGeometry.dispose()
    effect.particleMaterial.dispose()
    effect.mistGeometry.dispose()
    effect.mistMaterial.dispose()
  }

  function update(deltaTime) {
    const particleTransform = new THREE.Object3D()
    for (let index = effects.length - 1; index >= 0; index -= 1) {
      const effect = effects[index]
      effect.elapsed += deltaTime
      const progress = Math.min(effect.elapsed / impactEffectDuration, 1)
      const remaining = 1 - progress

      for (
        let particleIndex = 0;
        particleIndex < effect.chunks.length;
        particleIndex += 1
      ) {
        const chunk = effect.chunks[particleIndex]
        particleTransform.position
          .copy(effect.position)
          .addScaledVector(chunk.velocity, effect.elapsed)
        particleTransform.position.y -= 1.8 * effect.elapsed * effect.elapsed
        particleTransform.rotation.set(
          chunk.rotation.x * effect.elapsed,
          chunk.rotation.y * effect.elapsed,
          chunk.rotation.z * effect.elapsed,
        )
        particleTransform.scale.setScalar(chunk.size * remaining)
        particleTransform.updateMatrix()
        effect.particles.setMatrixAt(particleIndex, particleTransform.matrix)
        effect.particleOpacity.setX(
          particleIndex,
          1 - THREE.MathUtils.smoothstep(progress, 0.55, 1),
        )
      }
      effect.particleOpacity.needsUpdate = true
      effect.particles.instanceMatrix.needsUpdate = true

      const mistScale = 0.75 + progress * 1.7
      effect.mist.scale.set(mistScale, mistScale, mistScale)
      effect.mistMaterial.opacity = 0.4 * remaining

      if (progress < 1) continue
      dispose(effect)
      effects.splice(index, 1)
    }
  }

  function clear() {
    for (const effect of effects) dispose(effect)
    effects.length = 0
  }

  return { create, update, clear }
}
