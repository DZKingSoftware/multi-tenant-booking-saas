
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('✅ Prisma connected to PostgreSQL');
    } catch (error) {
      this.logger.error('❌ Failed to connect to PostgreSQL', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('🔌 Prisma disconnected');
  }

  /**
   * Transaction with SERIALIZABLE isolation level
   * CRITICAL for overlap prevention algorithm
   */
  async transaction<T>(
    callback: (prisma: Omit<PrismaService, '$transaction' | 'onModuleInit' | 'onModuleDestroy'>) => Promise<T>,
  ): Promise<T> {
    return this.$transaction(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      callback as any,
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 10000, // 10 second timeout
      },
    );
  }
}
