import {
  Controller,
  Get,
  Post,
  Param,
  Headers,
  Body,
  Query,
} from '@nestjs/common';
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
  @Get('api/purchases/claim')
  claimPurchase(@Query('session_id') sessionId: string) {
    /* For simplicity, I skip auth */
    return this.appService.claimPurchase({ sessionId });
  }
  @Post('/api/payments/webhook')
  webhooksHandler(
    @Body() body,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.appService.webhooksHandler({ body, signature });
  }
}
