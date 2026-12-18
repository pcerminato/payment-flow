import Stripe from 'stripe';

let stripeClient: Stripe | null = null;

/* 
  If STRIPE_SECRET_KEY is not set, initializing Stripe
  fails silently. Using getStripe() fn to throw an error
  when the secret key is not set.
*/
function getStripe(): Stripe {
  if (!stripeClient) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw Error('STRIPE_SECRET_KEY is missing.');
    }
    stripeClient = new Stripe(secretKey);
  }
  return stripeClient;
}

export const stripe = new Proxy({} as Stripe, {
  get(_, prop) {
    /* 
      binding getStripe() to every operation call,
      so Stripe is initialized when used, not when imported.
    */
    return Reflect.get(getStripe(), prop);
  },
});

export async function createOneTimeCheckoutSession(params: {
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
  customerEmail?: string;
  couponId?: string;
}) {
  const client = getStripe();

  const session = await client.checkout.sessions.create({
    mode: 'payment', // one time payment != from subscription
    line_items: [{ price: params.priceId, quantity: 1 }],
    /* 
      success_url is the endpoint in my api to use a a callback to stripe's webhook.
      It is meant to resume the flow in my app after a successful payment.
    */
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    metadata: params.metadata,
    ...(params.customerEmail && {
      customer_email: params.customerEmail,
    }),
    ...(params.couponId
      ? { discounts: [{ coupon: params.couponId }] }
      : { allow_promotion_codes: true }),
  });

  return session;
}

export async function retrieveCheckoutSession(sessionId: string) {
  const client = getStripe();
  const stripeSession = await client.checkout.sessions.retrieve(sessionId);
  return stripeSession;
}

export async function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not set');
  }
  const client = getStripe();
  return client.webhooks.constructEventAsync(payload, signature, webhookSecret);
}
