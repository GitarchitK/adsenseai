/**
 * Renders a FixDoc as a text-based PDF (real, selectable text, so AI assistants can read it).
 * Loaded on demand in the browser; pdf-lib's standard fonts keep the file small.
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import type { Block, FixDoc } from './fix-report'

const PAGE_W = 595.28
const PAGE_H = 841.89
const M = 54
const WIDTH = PAGE_W - M * 2
const FOOTER_SPACE = 36

const INK = rgb(0.12, 0.13, 0.15)
const MUTED = rgb(0.4, 0.42, 0.46)
const LINE = rgb(0.86, 0.87, 0.89)
const CODE_BG = rgb(0.955, 0.958, 0.965)
const ACCENT = rgb(0.75, 0.09, 0.12)

// Characters the standard PDF fonts (WinAnsi) can show besides ASCII and Latin-1.
const WIN_ANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ')
const REPLACE: Record<string, string> = { '₹': 'Rs ', '→': '->', '←': '<-', '≥': '>=', '≤': '<=', '×': 'x', '✓': 'OK', '✗': 'x', ' ': ' ', '​': '', '\t': '  ' }

/** Standard fonts can't draw every character; swap the common ones and mark the rest. */
export function pdfSafe(text: string): string {
  let out = ''
  for (const ch of text.normalize('NFC')) {
    if (ch in REPLACE) out += REPLACE[ch]
    else {
      const c = ch.codePointAt(0)!
      out += (c >= 32 && c <= 126) || (c >= 160 && c <= 255) || WIN_ANSI_EXTRA.has(ch) ? ch : '?'
    }
  }
  return out
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/(\s+)/)) {
      if (!word) continue
      const next = line + word
      if (font.widthOfTextAtSize(next, size) <= width) {
        line = next
        continue
      }
      if (line.trim()) lines.push(line.trimEnd())
      line = word.trimStart()
      // A single word wider than the line (long URLs, code): break it by characters.
      while (font.widthOfTextAtSize(line, size) > width) {
        let i = line.length
        while (i > 1 && font.widthOfTextAtSize(line.slice(0, i), size) > width) i--
        lines.push(line.slice(0, i))
        line = line.slice(i)
      }
    }
    lines.push(line.trimEnd())
  }
  return lines
}

export async function fixDocToPdf(doc: FixDoc): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle(pdfSafe(doc.title))
  pdf.setSubject('SEO issues and fixes, written for AI coding assistants')
  pdf.setCreator('AdSense Checker AI SEO tools')
  pdf.setProducer('AdSense Checker AI')
  pdf.setCreationDate(new Date())

  const f = {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    italic: await pdf.embedFont(StandardFonts.HelveticaOblique),
    mono: await pdf.embedFont(StandardFonts.Courier),
  }

  let page: PDFPage = pdf.addPage([PAGE_W, PAGE_H])
  let y = PAGE_H - M

  const newPage = () => {
    page = pdf.addPage([PAGE_W, PAGE_H])
    y = PAGE_H - M
  }
  const need = (h: number) => {
    if (y - h < M + FOOTER_SPACE) newPage()
  }
  const text = (s: string, x: number, size: number, font: PDFFont, color = INK) => page.drawText(s, { x, y: y - size, size, font, color })

  /** Draws wrapped text, moving to a new page between lines when needed. */
  const para = (s: string, opts: { x?: number; width?: number; size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; gap?: number; lead?: number } = {}) => {
    const { x = M, width = WIDTH, size = 10, font = f.regular, color = INK, gap = 6, lead = 1.45 } = opts
    for (const line of wrap(pdfSafe(s), font, size, width)) {
      need(size * lead)
      text(line, x, size, font, color)
      y -= size * lead
    }
    y -= gap
  }

  const draw = (b: Block, nextIsHeading: boolean) => {
    switch (b.type) {
      case 'h1':
        para(b.text, { size: 18, font: f.bold, gap: 10, lead: 1.25 })
        break
      case 'h2':
        y -= 10
        need(70) // keep a heading with the start of its section
        page.drawRectangle({ x: M, y: y - 15, width: 3, height: 15, color: ACCENT })
        para(b.text, { x: M + 10, width: WIDTH - 10, size: 13, font: f.bold, gap: 8, lead: 1.25 })
        break
      case 'h3':
        y -= 6
        need(60)
        para(b.text, { size: 11, font: f.bold, gap: 5, lead: 1.3 })
        break
      case 'p':
        para(b.text, b.muted ? { font: f.italic, color: MUTED, size: 9.5 } : {})
        break
      case 'list': {
        b.items.forEach((item, i) => {
          const marker = b.ordered ? `${i + 1}.` : '•'
          const size = b.code ? 8.5 : 10
          const font = b.code ? f.mono : f.regular
          const lines = wrap(pdfSafe(item), font, size, WIDTH - 16)
          lines.forEach((line, li) => {
            need(size * 1.45)
            if (li === 0) text(marker, M + 2, 10, f.regular, MUTED)
            text(line, M + 16, size, font)
            y -= size * 1.45
          })
          y -= 2
        })
        y -= 4
        break
      }
      case 'fields': {
        const labelW = 112
        for (const [label, value, code] of b.rows) {
          const size = code ? 8.5 : 9.5
          const font = code ? f.mono : f.regular
          const lines = wrap(pdfSafe(value), font, size, WIDTH - labelW)
          lines.forEach((line, li) => {
            need(13)
            if (li === 0) text(pdfSafe(label), M, 9, f.bold, MUTED)
            text(line, M + labelW, size, font)
            y -= 13
          })
          y -= 2
        }
        y -= 6
        break
      }
      case 'code': {
        const size = 8
        const lines = wrap(pdfSafe(b.text), f.mono, size, WIDTH - 16)
        y -= 2
        for (const line of lines) {
          const h = size * 1.5
          need(h)
          page.drawRectangle({ x: M, y: y - h, width: WIDTH, height: h, color: CODE_BG })
          page.drawText(line, { x: M + 8, y: y - h + 3.5, size, font: f.mono, color: INK })
          y -= h
        }
        y -= 10
        break
      }
      case 'rule':
        // Rules come right before an issue heading; move both to the next page together.
        if (y - 90 < M + FOOTER_SPACE) {
          newPage()
          break
        }
        y -= 4
        page.drawLine({ start: { x: M, y }, end: { x: M + WIDTH, y }, thickness: 0.6, color: LINE })
        y -= 10
        break
    }
    if (nextIsHeading) y -= 2
  }

  doc.blocks.forEach((b, i) => draw(b, doc.blocks[i + 1]?.type.startsWith('h') ?? false))

  const pages = pdf.getPages()
  const footer = pdfSafe(doc.footer)
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: M - 6 }, end: { x: PAGE_W - M, y: M - 6 }, thickness: 0.5, color: LINE })
    p.drawText(footer, { x: M, y: M - 20, size: 8, font: f.regular, color: MUTED })
    const label = `Page ${i + 1} of ${pages.length}`
    p.drawText(label, { x: PAGE_W - M - f.regular.widthOfTextAtSize(label, 8), y: M - 20, size: 8, font: f.regular, color: MUTED })
  })

  return pdf.save()
}
