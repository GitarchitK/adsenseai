'use client'

/** Recent scans, kept in this browser only. Shared by every tool and the workspace hub. */
export interface HistoryItem {
  tool: string
  input: string
  score: number | null
  at: string
}

const KEY = 'seo-tools:history'
const MAX = 30

export function readHistory(): HistoryItem[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function addHistory(item: Omit<HistoryItem, 'at'>): HistoryItem[] {
  const next = [{ ...item, at: new Date().toISOString() }, ...readHistory().filter((h) => !(h.tool === item.tool && h.input === item.input))].slice(0, MAX)
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {}
  return next
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY)
  } catch {}
}

export function displayInput(input: string): string {
  try {
    const u = new URL(input)
    return (u.hostname.replace(/^www\./, '') + (u.pathname === '/' ? '' : u.pathname) + u.search).slice(0, 60)
  } catch {
    return input.slice(0, 60)
  }
}
