import type { NextApiRequest, NextApiResponse } from 'next'
import stripe from '@/lib/stripe'
import { checkoutOrigin, parsePriceIds } from '@/lib/checkout-validation'

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } }

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).end()
  }

  const ids = parsePriceIds(req.body)
  if (!ids) return res.status(400).json({ error: 'Invalid cart' })

  let origin: string
  try {
    origin = checkoutOrigin(process.env.CHECKOUT_ORIGIN, process.env.NODE_ENV === 'production')
  } catch {
    console.error('Checkout origin is not configured correctly')
    return res.status(503).json({ error: 'Checkout unavailable' })
  }

  try {
    // Accept only active one-time default prices of active Stripe catalog products.
    for (const id of ids) {
      const price = await stripe.prices.retrieve(id, { expand: ['product'] })
      const product = price.product
      if (typeof product === 'string' || !('active' in product) || !product.active ||
          !price.active || price.type !== 'one_time' || price.unit_amount === null ||
          (typeof product.default_price === 'string' ? product.default_price :
            product.default_price?.id) !== id) {
        return res.status(400).json({ error: 'Invalid cart' })
      }
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: ids.map((price) => ({ price, quantity: 1 })),
      success_url: origin + '/success?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: origin + '/',
    })

    if (!session.url) return res.status(502).json({ error: 'Checkout unavailable' })
    return res.status(200).json({ sessionId: session.url })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'type' in error &&
        error.type === 'StripeInvalidRequestError') {
      return res.status(400).json({ error: 'Invalid cart' })
    }
    console.error('Checkout provider request failed')
    return res.status(502).json({ error: 'Checkout unavailable' })
  }
}
