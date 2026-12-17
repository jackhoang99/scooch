// Builds the "new features" walkthrough: node docs/demo/new-features/make.mjs [output.mp4]
// Narration comes from ElevenLabs when ELEVENLABS_API_KEY is set (in the shell or in .env) and is kept in voice/,
// so it is only paid for once. Without a key, scenes are timed from their words and the video is silent.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const kit = path.dirname(new URL(import.meta.url).pathname)
const root = path.resolve(kit, '../../..')
const out = process.argv[2] ?? path.join(process.env.HOME, 'Desktop', 'Scooch new features - English.mp4')
const { voice, model, scenes } = JSON.parse(fs.readFileSync(path.join(kit, 'narration.json'), 'utf8'))
const screen = { x: 1253, y: 58, w: 430, h: 964 }
const lead = 0.4 // quiet before each line
const tail = 0.9 // and after it
const fastest = 2.2 // how much a clip may be sped up to fit its line

const env = fs.existsSync(path.join(root, '.env')) ? fs.readFileSync(path.join(root, '.env'), 'utf8') : ''
const key = process.env.ELEVENLABS_API_KEY || env.match(/^ELEVENLABS_API_KEY=(.+)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '')

const ff = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })
const seconds = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString())

async function speak(scene) {
  const file = path.join(kit, 'voice', `${scene.id}.mp3`)
  const words = path.join(kit, 'voice', `${scene.id}.txt`)
  if (fs.existsSync(file) && fs.existsSync(words) && fs.readFileSync(words, 'utf8') === scene.say) return file
  if (!key) return null
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: scene.say, model_id: model, voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2 } }),
  })
  if (!res.ok) throw new Error(`ElevenLabs said ${res.status}: ${(await res.text()).slice(0, 300)}`)
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
  fs.writeFileSync(words, scene.say)
  console.log('voiced', scene.id)
  return file
}

const work = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'scooch-video-'))
const parts = []
let voiced = 0
for (const scene of scenes) {
  const audio = await speak(scene)
  if (audio) voiced++
  const talk = audio ? seconds(audio) : scene.say.split(/\s+/).length / 2.6
  const clip = path.join(kit, 'clips', `${scene.id}.mp4`)
  const footage = seconds(clip) - scene.skip
  const length = Math.max(lead + talk + tail, footage / fastest, 3)
  const speed = Math.max(1, footage / length)
  const part = path.join(work, `${scene.id}.mp4`)
  const video =
    `[1:v]trim=start=${scene.skip},setpts=(PTS-STARTPTS)/${speed.toFixed(4)},fps=30,` +
    `scale=-2:${screen.h},crop=${screen.w}:${screen.h},tpad=stop_mode=clone:stop_duration=${Math.ceil(length)},format=rgba[raw];` +
    `[3:v]format=gray[mask];[raw][mask]alphamerge[app];` +
    `[0:v][app]overlay=${screen.x}:${screen.y}[on];[on][2:v]overlay=0:0,format=yuv420p,` +
    `fade=in:st=0:d=0.25,fade=out:st=${(length - 0.25).toFixed(3)}:d=0.25[v]`
  const sound = audio
    ? `[4:a]adelay=${lead * 1000}:all=1,aresample=48000,apad,atrim=0:${length.toFixed(3)}[a]`
    : `anullsrc=r=48000:cl=stereo,atrim=0:${length.toFixed(3)}[a]`
  ff(
    '-loop', '1', '-framerate', '30', '-i', path.join(kit, 'slides', `${scene.id}.png`),
    '-i', clip,
    '-loop', '1', '-framerate', '30', '-i', path.join(kit, 'slides', 'bezel.png'),
    '-loop', '1', '-framerate', '30', '-i', path.join(kit, 'slides', 'screen-mask.png'),
    ...(audio ? ['-i', audio] : []),
    '-filter_complex', `${video};${sound}`,
    '-map', '[v]', '-map', '[a]', '-t', length.toFixed(3),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-r', '30', '-c:a', 'aac', '-b:a', '160k', '-ac', '2', part,
  )
  parts.push(part)
  console.log(`${scene.id.padEnd(8)} ${length.toFixed(1)}s${speed > 1 ? `, app at ${speed.toFixed(1)}x` : ''}`)
}
fs.writeFileSync(path.join(work, 'list.txt'), parts.map((p) => `file '${p}'`).join('\n'))
ff('-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out)
fs.rmSync(work, { recursive: true, force: true })
console.log(`${voiced === scenes.length ? 'Narrated' : `${voiced} of ${scenes.length} scenes voiced (no ELEVENLABS_API_KEY for the rest)`}: ${out}, ${seconds(out).toFixed(1)}s`)
