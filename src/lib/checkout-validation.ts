const MAX_ITEMS = 20
const PRICE_ID = /^price_[A-Za-z0-9]{1,100}$/

export function parsePriceIds(body: unknown): string[] | null {
  if (!body || typeof body !== 'object' || !('itemsData' in body)) return null
  const items = (body as { itemsData: unknown }).itemsData
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_ITEMS) return null
  const ids: string[] = []
  for (const item of items) {
    if (!item || typeof item !== 'object' || typeof item.priceId !== 'string' ||
        !PRICE_ID.test(item.priceId)) return null
    ids.push(item.priceId)
  }
  return new Set(ids).size === ids.length ? ids : null
}

export function checkoutOrigin(value: string | undefined, production: boolean): string {
  if (!value && !production) return 'http://localhost:3000'
  if (!value) throw new Error('CHECKOUT_ORIGIN is required')
  const url = new URL(value)
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && !production &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))) {
    throw new Error('Invalid CHECKOUT_ORIGIN')
  }
  return url.origin
}
