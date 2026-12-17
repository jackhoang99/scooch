import AsyncStorage from '@react-native-async-storage/async-storage'
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'
import type { AudioPlayer } from 'expo-audio'
import { useEffect, useState } from 'react'

/**
 * Sound goes where something good happens, never on plain taps or tabs.
 * A soft pop when you save or send, a bright ding for good news, one big
 * chime when you're in (Scooch's match), a gentle low note when something
 * fails. The sounds are the SINE kit by Yasuhiro Tsuchiya from SND (snd.dev),
 * free for commercial use; copyright stays with the designer. Don't ship the
 * raw files on their own or use one as a trademark sound logo.
 */
const files = {
  tap: require('../assets/sounds/tap.wav'),
  pop: require('../assets/sounds/pop.wav'),
  send: require('../assets/sounds/send.wav'),
  receive: require('../assets/sounds/receive.wav'),
  success: require('../assets/sounds/success.wav'),
  match: require('../assets/sounds/match.wav'),
  swipe: require('../assets/sounds/swipe.wav'),
  error: require('../assets/sounds/error.wav'),
}
export type Sound = keyof typeof files

const KEY = 'scooch-sound'
let on = true
let ready = false
// Two players per sound: a quick second pop plays on the other one instead of cutting the first off.
const players: Partial<Record<Sound, AudioPlayer[]>> = {}
const turn: Partial<Record<Sound, number>> = {}
const listeners = new Set<(on: boolean) => void>()

/** Load every sound once, quietly, so the first one plays without a delay. */
const warm = () => {
  if (ready) return
  ready = true
  // Silent switch on means silent, and someone's music keeps playing underneath.
  void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {})
  for (const name of Object.keys(files) as Sound[]) {
    try {
      players[name] = [0, 1].map(() => {
        const p = createAudioPlayer(files[name])
        // Rewind the moment it ends, so the next play starts at the top without waiting for a seek.
        p.addListener('playbackStatusUpdate', (s) => {
          if (s.didJustFinish) void p.seekTo(0).catch(() => {})
        })
        return p
      })
    } catch {}
  }
}

AsyncStorage.getItem(KEY)
  .then((v) => {
    on = v !== 'off'
    listeners.forEach((l) => l(on))
    if (on) warm()
  })
  .catch(() => warm())

/** Play one, from the start, even if it's still ringing from last time. */
export const play = (name: Sound) => {
  if (!on) return
  warm()
  const pair = players[name]
  if (!pair) return
  // A player that's free and already at the start plays at once; otherwise take the other one and rewind it first.
  const ready = pair.find((p) => p.isLoaded && !p.playing && p.currentTime < 0.01)
  const i = ready ? pair.indexOf(ready) : (turn[name] = ((turn[name] ?? 0) + 1) % pair.length)
  const p = pair[i]
  try {
    if (ready) return p.play()
    p.pause()
    void p.seekTo(0).then(() => p.play(), () => p.play())
  } catch {}
}

/** The switch in Settings. */
export const setSounds = (next: boolean) => {
  on = next
  listeners.forEach((l) => l(on))
  void AsyncStorage.setItem(KEY, next ? 'on' : 'off').catch(() => {})
  if (next) {
    warm()
    play('pop')
  }
}

export function useSounds() {
  const [now, setNow] = useState(on)
  useEffect(() => {
    listeners.add(setNow)
    setNow(on)
    return () => void listeners.delete(setNow)
  }, [])
  return { on: now, setSounds }
}
