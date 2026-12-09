'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { watchViewportSize } from '@/lib/viewport-size'

export type VenueControls = { active: boolean; energy: number }

type Fan = { x: number; row: number; phase: number; stick: boolean; tone: 0 | 1; size: number }

function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function glowSprite(color: string) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const g = sprite.getContext('2d')
  if (!g) return sprite
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,.95)')
  gradient.addColorStop(0.25, color)
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gradient
  g.fillRect(0, 0, 64, 64)
  return sprite
}

const CROWD_COLORS = ['#2b1560', '#1b0c3e', '#0f0629']
const ROW_Y = [0.8, 0.875, 0.955]

/** Canvas 2D venue: purple and gold stage, swinging beams and a crowd of light sticks. No WebGL. */
export function EndingVenue({ controls }: { controls: VenueControls }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) {
      console.error('[EndingVenue] Canvas 2D context is unavailable')
      return
    }
    const lumenGlow = glowSprite('rgba(169,139,232,.8)')
    const solarGlow = glowSprite('rgba(240,190,90,.85)')
    let w = 0
    let h = 0
    let fans: Fan[] = []

    const build = () => {
      const rnd = seeded(7)
      fans = []
      for (let row = 0; row < 3; row++) {
        const size = h * (0.045 + row * 0.012)
        const step = size * 1.25
        for (let x = -step / 2; x < w + step; x += step) {
          fans.push({ x: x + (rnd() - 0.5) * step * 0.35, row, phase: rnd() * 6.28, stick: rnd() > 0.36, tone: rnd() > 0.5 ? 1 : 0, size: size * (0.9 + rnd() * 0.25) })
        }
      }
    }

    const host = canvas.parentElement
    if (!host) return
    const resize = (width: number, height: number) => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.25) * 0.7
      const nextWidth = Math.max(2, Math.round(width * scale))
      const nextHeight = Math.max(2, Math.round(height * scale))
      if (w === nextWidth && h === nextHeight) return
      w = nextWidth
      h = nextHeight
      canvas.width = w
      canvas.height = h
      build()
    }
    const stopResize = watchViewportSize(host, resize)

    const draw = (time: number) => {
      const energy = controls.energy
      ctx.globalCompositeOperation = 'source-over'
      const bg = ctx.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, '#14072e')
      bg.addColorStop(0.38, '#3a1f86')
      bg.addColorStop(0.7, '#7b52d8')
      bg.addColorStop(1, '#1d0c3f')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      const haze = ctx.createRadialGradient(w * 0.5, h * 0.62, 0, w * 0.5, h * 0.62, w * 0.62)
      haze.addColorStop(0, 'rgba(240,190,90,.7)')
      haze.addColorStop(0.45, 'rgba(227,178,79,.22)')
      haze.addColorStop(1, 'rgba(227,178,79,0)')
      ctx.fillStyle = haze
      ctx.fillRect(0, 0, w, h)

      const wall = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.6)
      wall.addColorStop(0, 'rgba(169,139,232,.18)')
      wall.addColorStop(1, 'rgba(227,178,79,.3)')
      ctx.fillStyle = wall
      ctx.fillRect(w * 0.27, h * 0.2, w * 0.46, h * 0.4)
      ctx.fillStyle = 'rgba(255,240,210,.1)'
      for (let i = 1; i < 9; i++) ctx.fillRect(w * 0.27 + (w * 0.46 * i) / 9, h * 0.2, 1, h * 0.4)

      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 8; i++) {
        const sx = (w * (i + 0.5)) / 8
        const angle = Math.sin(time * 0.7 + i * 1.1) * 0.42 * (i % 2 ? 1 : -1)
        const length = h * 0.95
        const ex = sx + Math.tan(angle) * length
        const spread = w * 0.05
        const rgb = i % 2 ? '169,139,232' : '240,190,90'
        const beam = ctx.createLinearGradient(sx, 0, ex, length)
        beam.addColorStop(0, `rgba(${rgb},${0.5 * energy})`)
        beam.addColorStop(1, `rgba(${rgb},0)`)
        ctx.fillStyle = beam
        ctx.beginPath()
        ctx.moveTo(sx - 2, 0)
        ctx.lineTo(sx + 2, 0)
        ctx.lineTo(ex + spread, length)
        ctx.lineTo(ex - spread, length)
        ctx.closePath()
        ctx.fill()
        ctx.drawImage(i % 2 ? lumenGlow : solarGlow, sx - 14, -14, 28, 28)
      }

      ctx.globalCompositeOperation = 'source-over'
      const floor = ctx.createLinearGradient(0, h * 0.68, 0, h * 0.84)
      floor.addColorStop(0, 'rgba(240,190,90,.55)')
      floor.addColorStop(1, 'rgba(40,16,80,.9)')
      ctx.fillStyle = floor
      ctx.fillRect(0, h * 0.68, w, h * 0.16)

      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = CROWD_COLORS[row]
        const baseY = h * ROW_Y[row]
        for (const fan of fans) {
          if (fan.row !== row) continue
          const bob = Math.sin(time * 2.2 + fan.phase) * fan.size * 0.07
          const y = baseY + bob
          ctx.beginPath()
          ctx.arc(fan.x, y, fan.size * 0.34, 0, 6.2832)
          ctx.fill()
          ctx.beginPath()
          ctx.ellipse(fan.x, y + fan.size * 0.62, fan.size * 0.62, fan.size * 0.5, 0, 0, 6.2832)
          ctx.fill()
          ctx.fillRect(fan.x - fan.size * 0.62, y + fan.size * 0.62, fan.size * 1.24, h)
          if (!fan.stick) continue
          const sway = Math.sin(time * 2.6 + fan.phase) * fan.size * 0.35
          const tx = fan.x + fan.size * 0.5 + sway
          const ty = y - fan.size * 1.15
          ctx.strokeStyle = CROWD_COLORS[row]
          ctx.lineWidth = Math.max(1.5, fan.size * 0.12)
          ctx.beginPath()
          ctx.moveTo(fan.x + fan.size * 0.35, y + fan.size * 0.4)
          ctx.lineTo(tx, ty)
          ctx.stroke()
          const pulse = 1.5 + 0.45 * Math.sin(time * 4 + fan.phase)
          const glow = fan.size * pulse * energy
          ctx.globalCompositeOperation = 'lighter'
          ctx.drawImage(fan.tone ? solarGlow : lumenGlow, tx - glow / 2, ty - glow / 2, glow, glow)
          ctx.globalCompositeOperation = 'source-over'
        }
      }
    }

    let last = 0
    const tick = (time: number) => {
      if (!controls.active || !w || !h || time - last < 1 / 30) return
      last = time
      draw(time)
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      stopResize()
    }
  }, [controls])

  return (
    <div className="ev" data-venue aria-hidden="true">
      <canvas ref={canvasRef} className="ev-canvas" />
    </div>
  )
}
