import {
  Injectable,
  InternalServerErrorException,
  PreconditionFailedException,
} from '@nestjs/common';
import {
  createOneTimeCheckoutSession,
  retrieveCheckoutSession,
} from './lib/payments';
import { DatabaseService } from './providers/database';

@Injectable()
export class AppService {
  constructor(private readonly db: DatabaseService) {}
  getHello(): string {
    return 'Hello World!';
  }
  async createOneTimeCheckoutSession() {
    const priceId = process.env.STRIPE_PRO_PRICE_ID;

    if (!priceId) {
      return new InternalServerErrorException('Price not configured');
    }

    const baseUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';
    const tier = 'pro';

    const checkoutSession = await createOneTimeCheckoutSession({
      priceId,
      //successUrl: `${baseUrl}/dashboard?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
      successUrl: `${baseUrl}/api/purchases/claim?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${baseUrl}/cancelled`,
      metadata: { tier },
    });

    return { url: checkoutSession.url };
  }

  async claimPurchase({ sessionId, userId }) {
    /* check whether the session was already claimed */
    const claimed = await this.db.purchase.findUnique({
      where: {
        stripeCheckoutSessionId: sessionId,
      },
      select: {
        tier: true,
      },
    });

    // return a clean message if already claimed
    if (claimed) {
      return {
        success: true,
        alreadyClaimed: true,
        tier: claimed.tier,
      };
    }

    // Retrieve the Stripe checkout session to verify payment
    const stripeSession = await retrieveCheckoutSession(sessionId);

    if (stripeSession.payment_status !== 'paid') {
      return new PreconditionFailedException('Payment not completed');
    }

    const tier = /* stripeSession.metadata?.tier ?? */ 'pro';

    /* 
      Step 1. 
      Record a purchase in the DB 
    */
    await this.db.purchase.create({
      data: {
        userId: userId,
        stripeCheckoutSessionId: sessionId,
        stripeCustomerId:
          typeof stripeSession.customer === 'string'
            ? stripeSession.customer
            : (stripeSession.customer?.id ?? null),
        stripePaymentIntentId:
          typeof stripeSession.payment_intent === 'string'
            ? stripeSession.payment_intent
            : (stripeSession.payment_intent?.id ?? null),
        tier,
        status: 'completed',
        amount: stripeSession.amount_total ?? 0,
        currency: stripeSession.currency ?? 'usd',
      },
    });

    /* 
      Step 2. 
      Email notification
      TODO: 
      - either put the message in the email sender service queue
      - fire a PURCHACE_CLAIMED to kafka.
    */

    return {
      success: true,
      tier,
    };
  }
}
