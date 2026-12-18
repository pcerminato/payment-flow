import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  PreconditionFailedException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  constructWebhookEvent,
  createOneTimeCheckoutSession,
  retrieveCheckoutSession,
} from './lib/payments';
import { DatabaseService } from './providers/database';
import { TemporalService, QUEUES } from './providers/temporal';
import { purchaseCompletedWorkflow } from './providers/temporal/workflows/purchased.workflow';

@Injectable()
export class AppService {
  constructor(
    private readonly db: DatabaseService,
    private readonly temporal: TemporalService,
  ) {}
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

  async claimPurchase({ sessionId }) {
    /* check whether the session was already claimed */
    const claimed = await this.db.purchase.findUnique({
      where: {
        stripeCheckoutSessionId: sessionId,
      },
      select: {
        tier: true,
      },
    });

    /* fast-returned clean message if already claimed */
    if (claimed) {
      return {
        success: true,
        alreadyClaimed: true,
        tier: claimed.tier,
      };
    }

    /* Retrieve the Stripe checkout session to verify payment */
    const stripeSession = await retrieveCheckoutSession(sessionId);

    if (stripeSession.payment_status !== 'paid') {
      return new PreconditionFailedException('Payment not completed');
    }

    const tier = /* stripeSession.metadata?.tier ?? */ 'pro';

    if (!stripeSession.customer_details?.email) {
      return new NotFoundException('Missing email for the session');
    }

    /* Find the user by email, both to validate the user email in the transaction 
    and to get its id */
    const user = await this.db.user.findUnique({
      where: {
        email: stripeSession.customer_details?.email,
      },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user) {
      return new NotFoundException('User not found for the transaction');
    }

    /* Record the purchase as completed */
    await this.db.purchase.create({
      data: {
        userId: user.id,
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

    /* Fire-and-forget the workflow for a completed purchase */
    await this.temporal.sendWorkflow<typeof purchaseCompletedWorkflow>(
      'purchaseCompletedWorkflow',
      {
        workflowId: `purchase-${sessionId}` /* workflowId is the idempotency key */,
        taskQueue: QUEUES.MAIN,
        args: [
          {
            userId: user.id,
            tier,
            email: user.email,
            sessionId,
          },
        ],
      },
    );

    return {
      success: true,
      tier,
    };
  }
  /* 
    "Thin webhook pattern" which just receives the events  
    and maps each one to the corresponding workflow to have the task
    processed durably in the background.
    It allows low latency response (preventing upstream timeout).
  */
  async webhooksHandler({ body, signature }) {
    if (!signature) {
      return new UnauthorizedException('Missing signature');
    }
    try {
      const event = await constructWebhookEvent(body, signature);
      console.log(`[Webhook] Received ${event.type}`);

      if (event.type === 'charge.refunded') {
        /*const charge = event.data.object as {
          id: string;
          payment_intent: string;
          amount: number;
          amount_refunded: number;
          currency: string;
        };
        await this.temporal.sendWorkflow<typeof refundPaymentWorkflow>(
          'refundPaymentWorkflow', 
          {
            workflowId: `charge-${charge.id}`,
            taskQueue: 'stripe/charge.refunded',
            args: [
              {
                chargeId: charge.id,
                paymentIntentId: charge.payment_intent,
                amountRefunded: charge.amount_refunded,
                originalAmount: charge.amount,
                currency: charge.currency,
              },
            ],
          },
        ); */
      }

      if (event.type === 'checkout.session.expired') {
        /* const session = event.data.object as {
          id: string;
          customer_email: string | null;
        };

        await this.temporal.sendWorkflow<typeof cancelPaymentWorkflow>(
          'cancelPaymentWorkflow', 
          {
            workflowId: `session-${session.id}`, 
            taskQueue: 'stripe/checkout.session.expired',
            args: [
              {
                sessionId: session.id,
                customerEmail: session.customer_email,
              },
            ],
          },
        ); */
      }

      return { received: true };
    } catch (error) {
      console.error('[Webhook] Stripe verification failed:', error);
      return new UnauthorizedException('Webhook verification failed');
    }
  }
}
