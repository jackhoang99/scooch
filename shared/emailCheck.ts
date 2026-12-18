/**
 * Checks on an email address before a code goes to it, the way careful sign-up
 * forms do (Mailcheck, used by Kickstarter and others): catch a typo'd domain
 * ("gmial.com") and offer the fix, and turn away throwaway inboxes, since an
 * account has to be reachable later.
 */

/** The inboxes people here really use, most common first. */
const COMMON = ['gmail.com', 'yahoo.com', 'icloud.com', 'outlook.com', 'hotmail.com', 'yahoo.com.vn', 'live.com', 'me.com', 'fpt.edu.vn', 'protonmail.com']
/** Real inboxes that sit one letter from a common one: never "fix" these. */
const REAL = new Set(['mail.com', 'ymail.com', 'gmx.com', 'gmx.net', 'aol.com', 'msn.com', 'zoho.com', 'proton.me', 'pm.me', 'yandex.com', 'qq.com', 'naver.com', 'daum.net', 'hanmail.net', 'email.com', 'inbox.com', 'mac.com', 'hotmail.co.uk', 'yahoo.co.jp', 'outlook.com.vn'])
const ENDINGS = ['com', 'net', 'org', 'vn', 'com.vn', 'edu.vn', 'edu', 'io', 'co']
/** Throwaway inboxes: a code arrives, then the address is gone for good. */
const THROWAWAY = new Set([
  'mailinator.com', 'yopmail.com', '10minutemail.com', 'guerrillamail.com', 'guerrillamail.net', 'sharklasers.com', 'temp-mail.org', 'tempmail.com',
  'tempmail.dev', 'trashmail.com', 'getnada.com', 'dispostable.com', 'maildrop.cc', 'mohmal.com', 'emailondeck.com', 'throwawaymail.com', 'fakeinbox.com', 'mailnesia.com',
])

/** How many single-letter edits (with swaps) turn a into b. */
const distance = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  return d[a.length][b.length]
}

export type EmailCheck =
  | { ok: true; address: string; suggest?: string }
  | { ok: false; why: 'empty' | 'no-at' | 'no-domain' | 'spaces' | 'shape' | 'throwaway'; suggest?: string }

/** Is this address worth sending a code to, and is there a likely typo to offer a fix for? */
export function checkEmail(typed: string): EmailCheck {
  const address = typed.trim().toLowerCase()
  if (!address) return { ok: false, why: 'empty' }
  if (/\s/.test(address)) return { ok: false, why: 'spaces' }
  if (!address.includes('@')) return { ok: false, why: 'no-at' }
  const [user, domain = ''] = address.split(/@(?=[^@]*$)/)
  if (!domain || !domain.includes('.')) return { ok: false, why: 'no-domain', suggest: fix(user, domain) }
  if (!/^[^@\s]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(address) || user.includes('@') || address.includes('..')) return { ok: false, why: 'shape', suggest: fix(user, domain) }
  if (THROWAWAY.has(domain)) return { ok: false, why: 'throwaway' }
  const suggest = fix(user, domain)
  return suggest ? { ok: true, address, suggest } : { ok: true, address }
}

/** The corrected address, when the domain is one or two letters off a common inbox, or its ending is a typo. */
function fix(user: string, domain: string): string | undefined {
  if (!user || !domain || COMMON.includes(domain) || REAL.has(domain)) return
  // A doubled ending: "gmail.com.com", "yahoo.com.vn.vn".
  const doubled = [...COMMON].sort((a, b) => b.length - a.length).find((c) => domain.startsWith(c + '.'))
  if (doubled) return `${user}@${doubled}`
  let best: string | undefined, score = 3
  for (const c of COMMON) {
    const d = distance(domain, c)
    if (d < score && d <= (c.length > 9 ? 2 : 1) + (domain.split('.')[0] === c.split('.')[0] ? 1 : 0)) (best = c), (score = d)
  }
  if (best) return `${user}@${best}`
  // "name@company.con" → .com, "name@school.edu.cn" stays (could be real).
  const dot = domain.lastIndexOf('.')
  const end = domain.slice(dot + 1)
  if (dot > 0 && !ENDINGS.includes(end)) {
    const near = ENDINGS.find((e) => !e.includes('.') && distance(end, e) === 1 && ['con', 'cmo', 'ocm', 'vm', 'nt', 'ner', 'orgg', 'cpm', 'xom'].includes(end))
    if (near) return `${user}@${domain.slice(0, dot + 1)}${near}`
  }
}
