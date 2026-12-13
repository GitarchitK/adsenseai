/**
 * 64-bit SimHash of a text's word 3-shingles, as two 32-bit halves. Similar texts get hashes with few
 * differing bits, so near-duplicate pages can be found by comparing hashes instead of full texts.
 */
function fnv1a(str: string, seed: number): number {
  let h = 0x811c9dc5 ^ seed
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function simhash(text: string): string {
  const words = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1)
  const v = new Array<number>(64).fill(0)
  const shingles = words.length >= 3 ? words.length - 2 : words.length
  for (let i = 0; i < shingles; i++) {
    const s = words.length >= 3 ? `${words[i]} ${words[i + 1]} ${words[i + 2]}` : words[i]
    const lo = fnv1a(s, 0)
    const hi = fnv1a(s, 0x9e3779b9)
    for (let b = 0; b < 32; b++) {
      v[b] += (lo >>> b) & 1 ? 1 : -1
      v[b + 32] += (hi >>> b) & 1 ? 1 : -1
    }
  }
  let lo = 0
  let hi = 0
  for (let b = 0; b < 32; b++) {
    if (v[b] > 0) lo |= 1 << b
    if (v[b + 32] > 0) hi |= 1 << b
  }
  return (hi >>> 0).toString(16).padStart(8, '0') + (lo >>> 0).toString(16).padStart(8, '0')
}

const popcount = (n: number) => {
  n = n - ((n >>> 1) & 0x55555555)
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333)
  return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24
}

export function hamming(a: string, b: string): number {
  return popcount(parseInt(a.slice(0, 8), 16) ^ parseInt(b.slice(0, 8), 16)) + popcount(parseInt(a.slice(8), 16) ^ parseInt(b.slice(8), 16))
}
