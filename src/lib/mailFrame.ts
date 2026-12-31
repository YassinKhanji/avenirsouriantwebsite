import { MAIL_PICTURE } from './mailPicture';

// How every email of the centre looks: the front page's sunrise, its greens, and the name in the reader's language.
// The words stay where they are written; this file only dresses them.
const INK = '#0b3a31', BODY = '#2f4f48', PINE = '#0b4a3e', FONT = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif";
const NAME = { ltr: 'Avenir Souriant', rtl: 'المستقبل الباسم' };

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const line = (s: string) => escape(s).replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" dir="ltr" style="color:${PINE};font-weight:600;word-break:break-word">${url}</a>`);

/** `inner` and `foot` are HTML, `title` is text. */
export function frame(title: string, inner: string, foot = '', dir: 'ltr' | 'rtl' = 'ltr'): string {
  const start = dir === 'rtl' ? 'right' : 'left';
  return `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(title)}</title></head>
<body style="margin:0;padding:0;background:#eef5ee;-webkit-text-size-adjust:100%">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef5ee"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="max-width:600px;background:#fffdf6;border-radius:18px;overflow:hidden">
<tr><td align="center" bgcolor="#ffdd94" style="background:#ffdd94;padding:22px 24px 0;font-family:Georgia,'Times New Roman',serif;font-size:25px;line-height:32px;font-weight:700;color:${INK}">${NAME[dir]}</td></tr>
<tr><td bgcolor="#ffdd94" style="background:#ffdd94;font-size:0;line-height:0"><img src="cid:as-head" width="600" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td align="${start}" style="padding:30px 28px 32px;${FONT};font-size:16px;line-height:26px;color:${BODY};text-align:${start}">
<h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:34px;font-weight:700;color:${INK}">${escape(title)}</h1>
${inner}
</td></tr>
${foot ? `<tr><td align="center" bgcolor="${PINE}" style="background:${PINE};padding:22px 28px;${FONT};font-size:14px;line-height:22px;color:#ffffff">${foot}</td></tr>` : ''}
</table></td></tr></table></body></html>`;
}

/** A plain text in the same look. Its last line, the centre's name, becomes the foot; a six-digit code stands alone and large. */
export function fromText(subject: string, text: string): string {
  const dir = /[\u0600-\u06ff]/.test(subject) ? 'rtl' : 'ltr', name = NAME[dir];
  const title = subject.replace(` — ${name}`, '');
  const parts = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (parts.at(-1) === name) parts.pop();
  if (parts[0]?.split('\n')[0] === subject) parts[0] = parts[0].split('\n').slice(1).join('\n');
  const inner = parts.filter(Boolean).map((p) => {
    const code = /^(.*\D)(\d{6})$/.exec(p);
    return code
      ? `<p style="margin:0">${line(code[1].trim())}</p><p dir="ltr" style="margin:12px 0 22px;padding:16px 8px;border-radius:14px;background:#fff0cf;text-align:center;font-size:34px;line-height:42px;font-weight:700;letter-spacing:8px;color:${INK}">${code[2]}</p>`
      : `<p style="margin:0 0 16px">${p.split('\n').map(line).join('<br>')}</p>`;
  }).join('\n');
  return frame(title, inner, escape(name), dir);
}

export const MAIL_HEAD = { filename: 'avenir-souriant.jpg', content: MAIL_PICTURE, encoding: 'base64', contentType: 'image/jpeg', cid: 'as-head', contentDisposition: 'inline' as const };
