import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { NativeConnection, Worker } from '@temporalio/worker';
import { PurchasedActivities, RefundActivities } from './activities';
import { QUEUES } from './constants';

@Injectable()
export class TemporalWorkerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TemporalWorkerService.name);
  private worker?: Worker;
  private connection?: NativeConnection;

  constructor(
    private readonly purchasedActivities: PurchasedActivities,
    private readonly refundActivities: RefundActivities,
  ) {}

  async onModuleInit() {
    // 1. Connect to the Temporal Docker Extension server
    this.connection = await NativeConnection.connect({
      address: 'localhost:7233',
    });

    // 2. Bind your NestJS service methods so `this` remains intact
    // Merge activities from multiple NestJS services
    const activities = {
      ...this.bindActivities(this.purchasedActivities),
      ...this.bindActivities(this.refundActivities),
    };

    // 3. Create the Worker
    this.worker = await Worker.create({
      connection: this.connection,
      namespace: 'default',
      taskQueue: QUEUES.MAIN,
      // Point to your workflows file (Webpack bundles this automatically)
      workflowsPath: require.resolve('./workflows'),
      activities,
    });

    // 4. Start polling in the background (DO NOT await worker.run() here,
    // or it will block NestJS from finishing startup!)
    this.worker.run().catch((err) => {
      this.logger.error('Temporal Worker failed', err);
    });

    this.logger.log('Temporal Worker started on queue: orders-queue');
  }

  async onModuleDestroy() {
    // Gracefully stop polling and drain in-flight tasks when NestJS shuts down
    this.worker?.shutdown();
    await this.connection?.close();
  }

  // Helper to automatically bind all methods on an @Injectable() activity class
  private bindActivities(
    instance: object,
  ): Record<string, (...args: any[]) => any> {
    const prototype = Object.getPrototypeOf(instance);
    const bound: Record<string, (...args: any[]) => any> = {};

    for (const key of Object.getOwnPropertyNames(prototype)) {
      if (
        key !== 'constructor' &&
        typeof (instance as any)[key] === 'function'
      ) {
        bound[key] = (instance as any)[key].bind(instance);
      }
    }
    return bound;
  }
}
