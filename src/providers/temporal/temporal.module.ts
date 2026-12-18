import { Module } from '@nestjs/common';
import { TemporalService } from './temporal.service';
import { TemporalWorkerService } from './temporal-worker.service';
import {
  PurchasedActivities,
  RefundActivities,
  CancelActivities,
} from './activities';

@Module({
  providers: [
    TemporalService,
    TemporalWorkerService,
    PurchasedActivities,
    RefundActivities,
    CancelActivities,
  ],
  exports: [TemporalService],
})
export class TemporalModule {}
