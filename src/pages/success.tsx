import { SuccessContainer } from '@/styles/pages/success'
import type { GetServerSideProps } from 'next'
import Link from 'next/link'
import stripe from '@/lib/stripe'

export default function Success() {
  return (
    <SuccessContainer>
      <h1>Pagamento confirmado</h1>
      <p>Obrigado pela compra. Consulte a confirmação enviada pelo Stripe.</p>
      <Link href="/">Voltar ao catálogo</Link>
    </SuccessContainer>
  )
}

export const getServerSideProps: GetServerSideProps = async ({ query, res }) => {
  res.setHeader('Cache-Control', 'private, no-store')
  const id = query.session_id
  if (typeof id !== 'string' || !/^cs_(?:test_|live_)?[A-Za-z0-9]{1,250}$/.test(id)) {
    return { notFound: true }
  }
  try {
    const session = await stripe.checkout.sessions.retrieve(id)
    if (session.payment_status !== 'paid' || session.status !== 'complete') return { notFound: true }
    // A session ID is not customer authentication; do not return customer PII.
    return { props: {} }
  } catch {
    return { notFound: true }
  }
}
