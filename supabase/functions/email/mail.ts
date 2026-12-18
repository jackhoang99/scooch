// The two emails Scooch sends: a code to prove an address, and a welcome once it's proved.
//
// Built the way mail apps need: tables for layout, inline styles, a 600px column,
// system fonts, and a plain-text copy. The logo is a GIF that hops on its stool, because
// Gmail and Outlook drop CSS animation; Apple Mail also gets a gentle CSS pop-in on top.
// Like Slack's and Notion's code emails, the code is in the subject (so it shows in the
// notification) and big in the body, with when it runs out and what to do if it wasn't you.

type Lang = 'vi' | 'en'
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)
const INK = '#101A3A', SOFT = '#51597A', PAPER = '#EEF3FF', YELLOW = '#FFC928', RED = '#F2402F'

const frame = (lang: Lang, preview: string, body: string) => `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light">
<title>Scooch</title>
<style>
  @keyframes pop { 0% { transform: scale(.6); opacity: 0 } 70% { transform: scale(1.06); opacity: 1 } 100% { transform: scale(1) } }
  @keyframes rise { from { transform: translateY(12px); opacity: 0 } to { transform: none; opacity: 1 } }
  .pop { animation: pop .7s cubic-bezier(.2,.9,.3,1.3) both }
  .rise { animation: rise .6s .25s ease-out both }
  .digit { animation: pop .5s cubic-bezier(.2,.9,.3,1.3) both }
  @media (max-width: 620px) { .col { width: 100% !important } .pad { padding: 24px 20px !important } .digit { width: 38px !important; font-size: 28px !important } }
  @media (prefers-reduced-motion: reduce) { .pop, .rise, .digit { animation: none !important } }
</style></head>
<body style="margin:0;padding:0;background:${PAPER};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preview)}&#8203;&zwnj;&nbsp;&#8203;&zwnj;&nbsp;&#8203;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" class="col" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#FFFFFF;border-radius:28px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${INK}">
  <tr><td align="center" style="background:${YELLOW};padding:26px 20px 18px">
    <img class="pop" src="cid:logo" width="120" height="120" alt="Scooch" style="display:block;width:120px;height:120px;border:0;border-radius:24px">
    <div style="font-size:30px;font-weight:900;letter-spacing:-1px;color:${INK};margin-top:6px">scooch</div>
  </td></tr>
  ${body}
  <tr><td class="pad" style="padding:22px 40px 30px;border-top:1px solid #E3E9FA;font-size:12.5px;line-height:19px;color:${SOFT}" align="center">
    ${lang === 'vi' ? 'Thư từ đội Scooch · Ăn chung với người lạ, ở Việt Nam' : 'From the Scooch team · Eat with strangers, all over Vietnam'}<br>
    ${lang === 'vi' ? 'Bạn nhận thư này vì đã nhập địa chỉ email trong ứng dụng Scooch.' : 'You got this because this address was entered in the Scooch app.'}
  </td></tr>
</table>
</td></tr></table>
</body></html>`

export function codeEmail(code: string, name: string, lang: Lang) {
  const digits = code.split('').map((d, i) =>
    `<td class="digit" style="animation-delay:${0.15 + i * 0.07}s;width:46px;height:60px;background:${PAPER};border-radius:14px;font-size:32px;font-weight:800;text-align:center;font-family:'SF Mono',Menlo,Consolas,monospace;color:${INK}">${d}</td>`,
  ).join('<td style="width:8px"></td>')
  const vi = lang === 'vi'
  const subject = vi ? `Mã Scooch của bạn: ${code}` : `Your Scooch code: ${code}`
  const html = frame(lang, vi ? `Mã ${code} hết hạn sau 10 phút.` : `${code} runs out in 10 minutes.`, `
  <tr><td class="pad" style="padding:34px 40px 8px" align="center">
    <div class="rise" style="font-size:26px;line-height:34px;font-weight:800">${vi ? `Chào ${esc(name)}, đây là mã của bạn` : `Hi ${esc(name)}, here’s your code`}</div>
    <div class="rise" style="font-size:16px;line-height:24px;color:${SOFT};margin-top:8px">${vi ? 'Nhập mã này trong Scooch để xác nhận email.' : 'Enter it in Scooch to confirm your email.'}</div>
  </td></tr>
  <tr><td align="center" style="padding:22px 20px 6px">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>${digits}</tr></table>
  </td></tr>
  <tr><td class="pad" style="padding:14px 40px 30px;font-size:14.5px;line-height:22px;color:${SOFT}" align="center">
    ${vi ? 'Mã hết hạn sau <b style="color:#101A3A">10 phút</b>. Đừng đưa mã cho ai, kể cả người nói là từ Scooch.' : 'It runs out in <b style="color:#101A3A">10 minutes</b>. Never share it, even with someone who says they’re from Scooch.'}<br><br>
    ${vi ? 'Không phải bạn? Cứ bỏ qua thư này, sẽ không có gì thay đổi.' : 'Wasn’t you? Just ignore this email and nothing will change.'}
  </td></tr>`)
  const text = vi
    ? `Chào ${name},\n\nMã Scooch của bạn: ${code}\n\nMã hết hạn sau 10 phút. Đừng đưa mã cho ai.\nKhông phải bạn? Cứ bỏ qua thư này.\n\nĐội Scooch`
    : `Hi ${name},\n\nYour Scooch code: ${code}\n\nIt runs out in 10 minutes. Never share it.\nWasn’t you? Just ignore this email.\n\nThe Scooch team`
  return { subject, html, text }
}

export function welcomeEmail(name: string, username: string, city: string, lang: Lang) {
  const vi = lang === 'vi'
  const steps: [string, string, string][] = vi
    ? [['🔎', 'Tìm một bàn', `Xem các bàn ở ${esc(city)}: món gì, khi nào, ai đang ngồi.`], ['🪑', 'Xin ngồi ké', 'Trả lời câu hỏi của chủ bàn. Được nhận là có ghế.'], ['🍜', 'Tới ăn và dán sticker', 'Điểm danh ở bàn, ăn ngon, rồi cảm ơn mọi người bằng sticker.']]
    : [['🔎', 'Find a table', `Browse tables in ${esc(city)}: what, when, and who’s already sitting.`], ['🪑', 'Scooch in', 'Answer the host’s question. Once they say yes, the stool is yours.'], ['🍜', 'Show up, hand out stickers', 'Check in at the table, eat well, then thank everyone with a sticker.']]
  const rules = vi
    ? ['Nói là tới thì tới. Huỷ dưới 4 tiếng trước giờ ăn sẽ bị tạm nghỉ.', 'Tối đa 2 bữa mỗi ngày, cách nhau ít nhất 4 tiếng.', 'Gặp ở chỗ đông người, và luôn tôn trọng nhau.']
    : ['Say you’ll come, then come. Quitting under 4 hours before pauses you.', 'Up to two meals a day, at least four hours apart.', 'Meet in busy places, and be kind to each other.']
  const subject = vi ? `Chào mừng tới Scooch, ${name}! 🐸` : `Welcome to Scooch, ${name}! 🐸`
  const html = frame(lang, vi ? 'Bàn đầu tiên của bạn đang chờ. Xích vô đi!' : 'Your first table is waiting. Scooch over!', `
  <tr><td class="pad" style="padding:34px 40px 6px" align="center">
    <div class="rise" style="font-size:30px;line-height:38px;font-weight:900;letter-spacing:-.5px">${vi ? `Chào mừng, ${esc(name)}!` : `Welcome, ${esc(name)}!`}</div>
    <div class="rise" style="display:inline-block;margin-top:12px;background:${INK};color:#FFFFFF;border-radius:999px;padding:6px 14px;font-size:15px;font-weight:700">@${esc(username)}</div>
    <div class="rise" style="font-size:16.5px;line-height:25px;color:${SOFT};margin-top:14px">${vi ? 'Email của bạn đã được xác nhận. Ở Scooch, người lạ ngồi chung một bàn và ra về thành bạn ăn.' : 'Your email is confirmed. On Scooch, strangers share a table and leave as food friends.'}</div>
  </td></tr>
  <tr><td class="pad" style="padding:22px 40px 4px">
    ${steps.map(([icon, head, line], i) => `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px"><tr>
      <td width="56" valign="top"><div style="width:48px;height:48px;border-radius:16px;background:${[YELLOW, '#B9A5FF', '#FF8067'][i]};font-size:24px;line-height:48px;text-align:center">${icon}</div></td>
      <td valign="top" style="padding-left:8px"><div style="font-size:17px;font-weight:800;line-height:24px">${i + 1}. ${head}</div><div style="font-size:15px;line-height:22px;color:${SOFT}">${line}</div></td>
    </tr></table>`).join('')}
  </td></tr>
  <tr><td align="center" style="padding:14px 40px 8px">
    <a href="scooch://" style="display:inline-block;background:${RED};color:#FFFFFF;text-decoration:none;font-weight:800;font-size:17px;border-radius:18px;padding:16px 30px;box-shadow:0 5px 0 #A8261A">${vi ? 'Tìm bàn đầu tiên' : 'Find your first table'}</a>
  </td></tr>
  <tr><td class="pad" style="padding:22px 40px 30px">
    <div style="background:${PAPER};border-radius:20px;padding:18px 20px">
      <div style="font-size:15px;font-weight:800;margin-bottom:6px">${vi ? 'Luật nhỏ của bàn ăn' : 'Table manners'}</div>
      ${rules.map((r) => `<div style="font-size:14.5px;line-height:22px;color:${SOFT}">• ${r}</div>`).join('')}
    </div>
  </td></tr>`)
  const text = (vi ? `Chào mừng tới Scooch, ${name} (@${username})!\n\n` : `Welcome to Scooch, ${name} (@${username})!\n\n`)
    + steps.map(([, h, l], i) => `${i + 1}. ${h}: ${l.replace(/<[^>]+>/g, '')}`).join('\n') + '\n\n' + rules.map((r) => `• ${r}`).join('\n')
    + (vi ? '\n\nĐội Scooch' : '\n\nThe Scooch team')
  return { subject, html, text }
}
