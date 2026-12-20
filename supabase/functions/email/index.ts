// Email for signed-in people: a six-digit code to prove an address, then a welcome
// (also sent on its own to people who signed in with their email).
// Mail goes out through Resend. Set it up once:
//
//   supabase secrets set RESEND_API_KEY=re_...
//   supabase functions deploy email
//
// The domain joinscooch.com is verified in Resend. Codes come from login@ and the welcome from
// hello@, so the welcome's design never counts against the codes in Gmail.
//
// The database keeps the rules (how often, how many tries, nobody else's address)
// and only a hash of the code; this function makes the code and sends the mail.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { LOGO_GIF } from './logo.ts'
import { codeEmail, welcomeEmail } from './mail.ts'

const KEY = Deno.env.get('RESEND_API_KEY') ?? ''
const CODES = 'Scooch <login@joinscooch.com>'
const HELLO = Deno.env.get('EMAIL_FROM') ?? 'Scooch <hello@joinscooch.com>'
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const problem = (p: string, more: Record<string, unknown> = {}) => json({ problem: p, ...more })
const known = ['sign-in', 'banned', 'too-fast', 'bad-input', 'taken']
const fromDb = (e: { message?: string }) => problem(known.includes(e.message ?? '') ? e.message! : 'offline')

const hash = async (who: string, code: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${who}:${code}`)))].map((b) => b.toString(16).padStart(2, '0')).join('')
/** Six digits from a secure random number, never starting with a zero so it reads as six. */
const newCode = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000))

const send = async (from: string, to: string, mail: { subject: string; html: string; text: string }) => {
  if (!KEY) throw new Error('RESEND_API_KEY is not set')
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from, to: [to], subject: mail.subject, html: mail.html, text: mail.text,
      // The welcome's logo travels with the mail, so it shows even where remote pictures are blocked.
      ...(mail.html.includes('cid:logo') ? { attachments: [{ filename: 'scooch.gif', content: LOGO_GIF, content_id: 'logo', content_type: 'image/gif' }] } : {}),
      // A fresh id per mail keeps Gmail from folding several code emails into one thread.
      headers: { 'X-Entity-Ref-ID': crypto.randomUUID() },
    }),
  })
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const { data: auth } = await admin.auth.getUser(token)
  const who = auth?.user?.id
  if (!who) return problem('sign-in')
  const a = await req.json().catch(() => ({}))
  const lang = a?.lang === 'en' ? 'en' : 'vi'

  if (a?.kind === 'send') {
    if (typeof a.email !== 'string') return problem('bad-input')
    const code = newCode()
    const { data, error } = await admin.rpc('email_code_start', { who, addr: a.email, code_hash: await hash(who, code) })
    if (error) return fromDb(error)
    try {
      await send(CODES, data.email, codeEmail(code, data.name, lang))
    } catch (e) {
      console.error('code email', e)
      return problem('offline')
    }
    return json({ email: data.email })
  }

  if (a?.kind === 'verify') {
    if (typeof a.code !== 'string' || !/^\d{6}$/.test(a.code)) return problem('wrong-code')
    const { data, error } = await admin.rpc('email_code_check', { who, code_hash: await hash(who, a.code) })
    if (error) return fromDb(error)
    if (data.problem) return problem(data.problem, data.left === undefined ? {} : { left: data.left })
    // The welcome is a nice extra: the address is proved whether or not it goes out.
    if (data.welcome) await send(HELLO, data.email, welcomeEmail(data.name, data.username, data.city, lang)).catch((e) => console.error('welcome email', e))
    return json({ email: data.email })
  }

  // After a profile is made by someone who signed in with their email: the welcome, once.
  if (a?.kind === 'welcome') {
    const { data, error } = await admin.rpc('email_welcome_due', { who })
    if (error) return fromDb(error)
    if (data) await send(HELLO, data.email, welcomeEmail(data.name, data.username, data.city, lang)).catch((e) => console.error('welcome email', e))
    return json({ sent: !!data })
  }

  return problem('bad-input')
})
