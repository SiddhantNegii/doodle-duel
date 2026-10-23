'use client'

import { useEffect, useState } from 'react'

const MUTE_KEY = 'doodlebomb:muted'
const listeners = new Set()
let ctx = null
let master = null
let muted = false

if (typeof window !== 'undefined') {
  try { muted = localStorage.getItem(MUTE_KEY) === '1' } catch {}
}

function audio() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return null
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.5
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

if (typeof window !== 'undefined') {
  const unlock = () => audio()
  window.addEventListener('pointerdown', unlock, { once: true })
  window.addEventListener('keydown', unlock, { once: true })
}

function tone(ac, freq, { at = 0, length = 0.15, type = 'sine', volume = 0.3, slideTo } = {}) {
  const start = ac.currentTime + at
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + length)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(gain).connect(master)
  osc.start(start)
  osc.stop(start + length + 0.02)
}

function noise(ac, { at = 0, length = 0.5, volume = 0.5, from = 4000, to = 200, type = 'lowpass' } = {}) {
  const start = ac.currentTime + at
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
  const source = ac.createBufferSource()
  const filter = ac.createBiquadFilter()
  const gain = ac.createGain()
  source.buffer = buffer
  filter.type = type
  filter.frequency.setValueAtTime(from, start)
  filter.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(volume, start)
  source.connect(filter).connect(gain).connect(master)
  source.start(start)
}

const notes = (ac, freqs, { step = 0.09, ...options } = {}) =>
  freqs.forEach((freq, i) => tone(ac, freq, { at: i * step, ...options }))

const SOUNDS = {
  tick: (ac) => tone(ac, 1100, { length: 0.05, type: 'square', volume: 0.08 }),
  tickUrgent: (ac) => {
    tone(ac, 1500, { length: 0.06, type: 'square', volume: 0.12 })
    tone(ac, 1500, { at: 0.12, length: 0.06, type: 'square', volume: 0.1 })
  },
  boom: (ac) => {
    noise(ac, { length: 1.6, volume: 0.9, from: 3500, to: 60 })
    tone(ac, 140, { length: 0.9, volume: 0.6, slideTo: 30 })
    noise(ac, { at: 0.05, length: 0.4, volume: 0.35, from: 8000, to: 1500, type: 'highpass' })
  },
  reveal: (ac) => {
    noise(ac, { length: 0.35, volume: 0.25, from: 600, to: 4000, type: 'bandpass' })
    notes(ac, [392, 523], { step: 0.12, type: 'triangle', volume: 0.2, length: 0.25 })
  },
  correct: (ac) => notes(ac, [659, 880], { type: 'triangle', volume: 0.18, length: 0.18 }),
  youGotIt: (ac) => {
    notes(ac, [523, 659, 784, 1047], { step: 0.08, type: 'triangle', volume: 0.25, length: 0.22 })
    tone(ac, 2093, { at: 0.34, length: 0.3, volume: 0.08 })
  },
  close: (ac) => notes(ac, [587, 554], { step: 0.11, type: 'square', volume: 0.08, length: 0.12 }),
  pop: (ac) => tone(ac, 880, { length: 0.07, volume: 0.1, slideTo: 520 }),
  join: (ac) => notes(ac, [880, 1320], { step: 0.1, volume: 0.15, length: 0.2 }),
  yourTurn: (ac) => notes(ac, [392, 523, 659, 784], { step: 0.1, type: 'square', volume: 0.09, length: 0.16 }),
  start: (ac) => {
    tone(ac, 220, { length: 0.45, type: 'sawtooth', volume: 0.08, slideTo: 880 })
    notes(ac, [523, 659, 784], { step: 0.06, type: 'triangle', volume: 0.18, length: 0.4 })
  },
  fanfare: (ac) => {
    notes(ac, [523, 523, 523, 659], { step: 0.13, type: 'square', volume: 0.1, length: 0.12 })
    notes(ac, [784, 1047], { step: 0.18, type: 'triangle', volume: 0.22, length: 0.5 })
  }
}

export function play(name) {
  if (muted || !SOUNDS[name]) return
  const ac = audio()
  if (ac?.state === 'running') SOUNDS[name](ac)
}

export function setMuted(value) {
  muted = value
  try { localStorage.setItem(MUTE_KEY, value ? '1' : '0') } catch {}
  listeners.forEach(fn => fn(value))
  if (!value) play('pop')
}

export function useMuted() {
  const [value, setValue] = useState(false)
  useEffect(() => {
    setValue(muted)
    listeners.add(setValue)
    return () => listeners.delete(setValue)
  }, [])
  return [value, () => setMuted(!muted)]
}
