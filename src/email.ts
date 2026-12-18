import { Nope, isProblem } from '../shared/core'
import { supabase } from './supabase'

/**
 * Proving an email address. For real accounts the email edge function makes a code
 * and Resend mails it; the demo has no mail, so its rules hand the code back to show on screen.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Call = (action: any, args: any) => Promise<unknown>

async function ask<T>(body: object): Promise<T> {
  const { data, error } = await supabase!.functions.invoke('email', { body })
  if (error) throw new Error('offline')
  if (data && typeof data === 'object' && 'problem' in data) throw isProblem(data.problem) ? new Nope(data.problem) : new Error('offline')
  return data as T
}

export const sendCode = (email: string, lang: 'vi' | 'en', call: Call): Promise<{ email: string; demo?: string }> =>
  supabase ? ask({ kind: 'send', email, lang }) : (call('emailCode', { email }) as Promise<{ email: string; demo: string }>)

export const checkCode = (code: string, lang: 'vi' | 'en', call: Call): Promise<{ email: string }> =>
  supabase ? ask({ kind: 'verify', code, lang }) : (call('emailVerify', { code }) as Promise<{ email: string }>)

/** After someone who signed in with their email makes a profile: the welcome email, once. Never in the way. */
export const sendWelcome = (lang: 'vi' | 'en') => {
  if (supabase) void ask({ kind: 'welcome', lang }).catch(() => {})
}
