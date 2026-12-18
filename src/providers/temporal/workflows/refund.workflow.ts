import { proxyActivities } from '@temporalio/workflow';
import type { PurchasedActivities } from '../activities/purchased.activities';

// Create typed proxies for your NestJS activity methods
const { trackAnalytics } = proxyActivities<PurchasedActivities>({
  startToCloseTimeout: '1 minute',
});

export async function refundPaymentWorkflow({
  userId,
  tier,
  sessionId,
}: {
  userId: string;
  tier: string;
  sessionId: string;
}): Promise<string> {
  return 'TODO';
}
