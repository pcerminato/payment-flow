import { proxyActivities, sleep } from '@temporalio/workflow';
import type { PurchasedActivities } from '../activities/purchased.activities';

const { trackAnalytics, sendPurchaseConfirmationEmail, sendFollowUpEmail } =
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
  /* sleep() pauses the workflow and resumes after the period of time defined by it. */
  await sleep('1 minute'); // using 1 minute just for a quick test.
  await sendFollowUpEmail(email);
}
