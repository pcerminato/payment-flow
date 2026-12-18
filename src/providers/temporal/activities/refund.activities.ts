import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class RefundActivities {
  private readonly logger = new Logger(RefundActivities.name);

  constructor(
    // Inject any NestJS service here
  ) {}

  async chargeCustomer(orderId: string, amount: number): Promise<string> {
    this.logger.log(`Charging $${amount} for order ${orderId}`);
    // await this.prisma.order.update(...)
    return `txn_${Date.now()}`;
  }

  async sendReceiptEmail(orderId: string, txId: string): Promise<void> {
    this.logger.log(`Sending receipt for order ${orderId} (Tx: ${txId})`);
  }
}
