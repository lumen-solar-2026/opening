import * as THREE from 'three'
import { PALETTE } from './rig'

function displayFamily() {
  const probe = document.createElement('span')
  probe.className = 'font-display'
  probe.style.position = 'absolute'
  probe.style.visibility = 'hidden'
  document.body.appendChild(probe)
  const family = getComputedStyle(probe).fontFamily || 'Impact, sans-serif'
  probe.remove()
  return family
}

/** Two-frame LED content strip; the screen material scrolls between frames via texture offset. */
export function createLedTexture() {
  const w = 1024
  const h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h * 2
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const family = displayFamily()

  // Frame 1: split purple / gold lockup
  ctx.fillStyle = PALETTE.ink
  ctx.fillRect(0, 0, w, h * 2)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(w * 0.56, 0)
  ctx.lineTo(w * 0.44, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fillStyle = PALETTE.lumenDeep
  ctx.fill()
  ctx.restore()
  ctx.beginPath()
  ctx.moveTo(w * 0.56, 0)
  ctx.lineTo(w, 0)
  ctx.lineTo(w, h)
  ctx.lineTo(w * 0.44, h)
  ctx.closePath()
  ctx.fillStyle = PALETTE.solar
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate(-0.09)
  ctx.font = `200px ${family}`
  ctx.fillStyle = PALETTE.bone
  ctx.fillText('LUMEN', -150, -40)
  ctx.fillStyle = PALETTE.ink
  ctx.fillText('SOLAR', 170, 110)
  ctx.restore()

  // Frame 2: LIVE slate
  ctx.save()
  ctx.translate(0, h)
  ctx.fillStyle = PALETTE.ink
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = PALETTE.lumen
  ctx.lineWidth = 14
  ctx.strokeRect(30, 30, w - 60, h - 60)
  ctx.font = `150px ${family}`
  ctx.fillStyle = PALETTE.solar
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('LIVE', w / 2, h / 2 - 60)
  ctx.font = `64px ${family}`
  ctx.fillStyle = PALETTE.bone
  ctx.fillText('LUMEN & SOLAR · STAGE 01', w / 2, h / 2 + 90)
  ctx.restore()

  // LED pixel grid
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  for (let y = 0; y < h * 2; y += 6) ctx.fillRect(0, y, w, 2)
  for (let x = 0; x < w; x += 6) ctx.fillRect(x, 0, 2, h * 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.repeat.set(1, 0.5)
  texture.offset.set(0, 0.5)
  texture.anisotropy = 4
  return texture
}
