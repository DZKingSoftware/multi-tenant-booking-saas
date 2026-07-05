
import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';

@Processor('notifications')
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(private prisma: PrismaService) {
    super();
  }

  async process(job: Job<{ appointmentId: string; type: string }>) {
    this.logger.log(`Processing notification job ${job.id}: ${job.name}`);

    const { appointmentId, type } = job.data;

    // Get appointment with relations
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        staff: true,
        service: true,
        tenant: true,
      },
    });

    if (!appointment) {
      this.logger.error(`Appointment ${appointmentId} not found`);
      return;
    }

    if (type === 'CONFIRMATION') {
      await this.handleConfirmation(appointment);
    } else if (type === 'REMINDER') {
      await this.handleReminder(appointment);
    }
  }

  private async handleConfirmation(appointment: any) {
    // Mark as confirmation sent
    await this.prisma.appointment.update({
      where: { id: appointment.id },
      data: { confirmationSentAt: new Date() },
    });

    // TODO: Send actual Telegram/SMS based on tenant settings
    this.logger.log(`Confirmation sent for appointment ${appointment.id}`);

    // Schedule reminder for 1 hour before
    const reminderTime = new Date(appointment.startTime.getTime() - 60 * 60 * 1000);
    if (reminderTime > new Date()) {
      // Queue reminder job (handled by NotificationService)
      this.logger.log(`Reminder scheduled for ${reminderTime}`);
    }
  }

  private async handleReminder(appointment: any) {
    // Mark as reminder sent
    await this.prisma.appointment.update({
      where: { id: appointment.id },
      data: { reminderSentAt: new Date() },
    });

    // TODO: Send actual reminder via Telegram/SMS
    this.logger.log(`Reminder sent for appointment ${appointment.id}`);
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    this.logger.log(`Job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    this.logger.error(`Job ${job.id} failed: ${error.message}`);
  }
}
