import { useEffect, useRef, useState } from 'react'
import peaks from './peaks.json'

export type Clip = keyof typeof peaks

// All separated tracks share one clock, including when a fader is toggled mid-play.
export function usePlayer(clips: Clip[], levels: number[]) {
  const [time, setTime] = useState(0)
  const [state, setState] = useState<'paused' | 'loading' | 'playing' | 'error'>('paused')
  const duration = peaks[clips[0]!].seconds
  const session = useRef<AudioContext | undefined>(undefined)
  const run = useRef(0)
  const startTime = useRef(0)
  const position = useRef(0)
  const tracks = useRef<{ gain: GainNode; source: AudioBufferSourceNode }[]>([])
  const cache = useRef(new Map<string, AudioBuffer>())
  const media = useRef<HTMLAudioElement[]>([])
  const frame = useRef(0)
  function release() {
    ++run.current
    cancelAnimationFrame(frame.current)
    for (const { source, gain } of tracks.current) {
      source.stop()
      source.disconnect()
      gain.disconnect()
    }
    tracks.current = []
    for (const a of media.current) a.pause()
  }
  useEffect(
    () => () => {
      release()
      for (const a of media.current) a.removeAttribute('src')
      void session.current?.close()
    },
    [],
  )
  const gains = useRef(levels)
  useEffect(() => {
    if (levels.every((level, i) => gains.current[i] === level)) return
    gains.current = levels
    media.current.forEach((a, i) => {
      a.muted = !levels[i]
    })
    tracks.current.forEach(({ gain }, i) =>
      gain.gain.setTargetAtTime(levels[i]!, gain.context.currentTime, 0.009),
    )
  }, [levels])
  const update = (value: number) => {
    position.current = value
    setTime(value)
  }
  const pause = () => {
    release()
    setState('paused')
  }
  async function play(from: number) {
    release()
    const turn = run.current
    setState('loading')
    try {
      // WebKit on Windows can play MP3 but does not expose Web Audio.
      if (typeof AudioContext === 'undefined') {
        if (!media.current.length)
          media.current = clips.map((id) => new Audio('/lab/media/' + id + '.mp3'))
        await Promise.all(
          media.current.map((a, i) => {
            a.muted = !gains.current[i]
            a.currentTime = from
            return a.play()
          }),
        )
        if (turn !== run.current) return
        setState('playing')
        const lead = media.current[0]!
        function follow() {
          if (lead.ended || lead.currentTime >= duration) {
            update(duration)
            pause()
            return
          }
          update(lead.currentTime)
          frame.current = requestAnimationFrame(follow)
        }
        follow()
        return
      }
      const context = (session.current ??= new AudioContext())
      await context.resume()
      const buffers = await Promise.all(
        clips.map(async (id) => {
          const known = cache.current.get(id)
          if (known) return known
          const response = await fetch('/lab/media/' + id + '.mp3')
          if (!response.ok) throw Error('Audio unavailable')
          const decoded = await context.decodeAudioData(await response.arrayBuffer())
          cache.current.set(id, decoded)
          return decoded
        }),
      )
      if (turn !== run.current) return
      const now = context.currentTime
      startTime.current = now - from
      tracks.current = buffers.map((buffer, i) => {
        const source = context.createBufferSource(),
          gain = context.createGain()
        source.buffer = buffer
        gain.gain.value = gains.current[i]!
        source.connect(gain).connect(context.destination)
        source.start(now, from)
        return { source, gain }
      })
      setState('playing')
      function tick() {
        const elapsed = context.currentTime - startTime.current
        if (elapsed >= duration) {
          update(duration)
          pause()
          return
        }
        update(elapsed)
        frame.current = requestAnimationFrame(tick)
      }
      tick()
    } catch {
      if (turn === run.current) {
        release()
        setState('error')
      }
    }
  }
  function seek(next: number) {
    update(next)
    if (next === duration) return pause()
    // While paused, play() will apply the position. Seeking a paused MP3 can mark it ended early.
    if (state !== 'playing') return
    for (const a of media.current) a.currentTime = next
    if (tracks.current.length) void play(next)
  }
  return {
    time,
    duration,
    state,
    seek,
    toggle: () => {
      if (state === 'playing' || state === 'loading') return pause()
      void play(position.current === duration ? 0 : position.current)
    },
  }
}
