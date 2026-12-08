import { Controller, Get, Post, Param, Headers } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('hello/world')
  getHello(): string {
    return this.appService.getHello();
  }
  @Get('cancelled')
  cancelled(): string {
    return 'Payment cancelled';
  }
  @Post('api/payments/checkout')
  createOneTimeCheckoutSession() {
    return this.appService.createOneTimeCheckoutSession();
  }
  @Post('api/purchases/claim')
  claimPurchase(
    @Param('session_id') sessionId: string,
    @Headers('x-user-id') userId: string,
  ) {
    /* For simplicity, I skip auth verification */
    return this.appService.claimPurchase({ sessionId, userId });
  }
}
