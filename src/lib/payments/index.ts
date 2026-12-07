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
