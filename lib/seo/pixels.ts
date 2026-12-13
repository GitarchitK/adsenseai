/**
 * Approximate rendered width of text in Google's results, which use Arial: titles at 20px,
 * descriptions at 14px. Google truncates titles around 600px and descriptions around 920px
 * on desktop. Widths are Arial advance widths in 1/1000 em; close enough to predict truncation.
 */

const WIDTHS: Record<string, number> = {
  ' ': 278, '!': 278, '"': 355, '#': 556, $: 556, '%': 889, '&': 667, "'": 191, '(': 333, ')': 333, '*': 389, '+': 584,
  ',': 278, '-': 333, '.': 278, '/': 278, ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556, '@': 1015,
  '[': 278, '\\': 278, ']': 278, '^': 469, _: 556, '`': 333, '{': 334, '|': 260, '}': 334, '~': 584,
  '–': 556, '—': 1000, '’': 222, '‘': 222, '“': 333, '”': 333, '…': 1000, '·': 278, '•': 350,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722,
  O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
  a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556,
  o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500,
}

function charWidth(ch: string): number {
  if (ch in WIDTHS) return WIDTHS[ch]
  if (/[0-9]/.test(ch)) return 556
  // CJK and other full-width characters.
  if (/[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(ch)) return 1000
  return 556
}

export function textWidth(text: string, fontPx: number): number {
  let units = 0
  for (const ch of text) units += charWidth(ch)
  return Math.round((units / 1000) * fontPx)
}

export const TITLE_FONT_PX = 20
export const DESC_FONT_PX = 14
export const TITLE_MAX_PX = 600
export const DESC_MAX_PX = 920

export const titleWidth = (t: string) => textWidth(t, TITLE_FONT_PX)
export const descWidth = (d: string) => textWidth(d, DESC_FONT_PX)

/** Cuts text to fit `maxPx`, adding an ellipsis like Google does. */
export function fitToWidth(text: string, fontPx: number, maxPx: number): string {
  if (textWidth(text, fontPx) <= maxPx) return text
  const ell = textWidth(' …', fontPx)
  let out = ''
  let w = 0
  for (const ch of text) {
    const cw = (charWidth(ch) / 1000) * fontPx
    if (w + cw + ell > maxPx) break
    out += ch
    w += cw
  }
  // Prefer breaking at a word boundary.
  const lastSpace = out.lastIndexOf(' ')
  if (lastSpace > out.length * 0.6) out = out.slice(0, lastSpace)
  return `${out.trimEnd()} …`
}
