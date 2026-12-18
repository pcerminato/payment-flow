import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class CancelActivities {
  private readonly logger = new Logger(CancelActivities.name);

  constructor(
    // Inject any NestJS service here
  ) {}

  /* async chargeCustomer(orderId: string, amount: number): Promise<string> {
    this.logger.log(`Charging $${amount} for order ${orderId}`);
    return `txn_${Date.now()}`;
  }

  async sendReceiptEmail(orderId: string, txId: string): Promise<void> {
    this.logger.log(`Sending receipt for order ${orderId} (Tx: ${txId})`);
  } */
}
