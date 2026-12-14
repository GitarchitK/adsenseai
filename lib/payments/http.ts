import { NextResponse } from 'next/server'

export const fail = (message: string, status: number, code?: string) =>
  NextResponse.json({ error: { message, ...(code ? { code } : {}) } }, { status, headers: { 'Cache-Control': 'no-store' } })

export const ok = (body: unknown) => NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } })

export const NOT_READY = 'Payments aren’t available on this site yet.'
