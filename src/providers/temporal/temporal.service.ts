// src/temporal/temporal.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Connection, Client, WorkflowStartOptions } from '@temporalio/client';

@Injectable()
export class TemporalService implements OnModuleInit, OnModuleDestroy {
  private connection!: Connection;
  public client!: Client;

  async onModuleInit() {
    // Connects to the Temporal Docker Extension gRPC port
    this.connection = await Connection.connect({
      address: process.env.TEMPORAL_SERVER ?? 'localhost:7233',
    });
    this.client = new Client({
      connection: this.connection,
      namespace: 'default',
    });
  }

  async onModuleDestroy() {
    await this.connection?.close();
  }

  /**
   * Triggers a workflow asynchronously
   */
  async sendWorkflow<T extends (...args: any[]) => Promise<any>>(
    workflowType: string | T,
    options: WorkflowStartOptions<T>,
  ) {
    return this.client.workflow.start(workflowType, options);
  }
}
