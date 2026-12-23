import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from 'src/providers/database';

@Injectable()
export class PurchasedActivities {
  private readonly logger = new Logger(PurchasedActivities.name);
  async trackAnalytics(data: {
    userId: string;
    tier: string;
    sessionId: string;
    email: string;
  }): Promise<void> {
    /* fake analytics tracking */
    this.logger.log(
      `Track analytics for a purchase by userId=${data.userId} with session=${data.sessionId}`,
    );
  }
  async sendPurchaseConfirmationEmail(email: string, session: string) {
    /* fake email sending */
    this.logger.log(
      `Send purchase confirmation email to ${email} for order ${session}`,
    );
  }
  async sendFollowUpEmail(email: string) {
    /* fake email sending */
    this.logger.log(`Send follow up email to ${email}`);
  }
}
