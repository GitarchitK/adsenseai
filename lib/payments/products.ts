/**
 * What can be bought. Prices are fixed here, on the server: the browser only ever says which product,
 * never how much.
 */
export const PASS_DAYS = 30
export const PASS_AUDITS = 30
export const PASS_MAX_PAGES = 5000

export const PRODUCTS = {
  report: {
    id: 'report',
    name: 'Full audit report',
    description: 'Unlocks one full site audit report',
    amount: 2900, // paise
  },
  pass: {
    id: 'pass',
    name: '30-day pass',
    description: `${PASS_DAYS} days of full audit reports, no auto-renewal`,
    amount: 29900,
  },
} as const

export type ProductId = keyof typeof PRODUCTS
export const PRODUCT_IDS = Object.keys(PRODUCTS) as ProductId[]

export const CURRENCY = 'INR'

/** "₹29" or "₹29.50" */
export function formatInr(paise: number): string {
  const rupees = paise / 100
  return `₹${Number.isInteger(rupees) ? rupees.toLocaleString('en-IN') : rupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
