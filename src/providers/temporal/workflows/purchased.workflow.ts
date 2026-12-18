import { proxyActivities } from '@temporalio/workflow';
import type { PurchasedActivities } from '../activities/purchased.activities';

const { trackAnalytics, sendPurchaseConfirmationEmail } =
  proxyActivities<PurchasedActivities>({
    startToCloseTimeout: '1 minute',
  });

export async function purchaseCompletedWorkflow({
  userId,
  tier,
  sessionId,
  email,
}: {
  userId: string;
  tier: string;
  sessionId: string;
  email: string;
}): Promise<void> {
  await trackAnalytics({
    userId,
    tier,
    sessionId,
    email,
  });
  await sendPurchaseConfirmationEmail(email, sessionId);
}
