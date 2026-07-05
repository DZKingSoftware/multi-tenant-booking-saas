
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    @InjectQueue('notifications') private notificationQueue: Queue,
  ) {}

  /**
   * Queue booking confirmation notification
   */
  async sendBookingConfirmation(appointment: any) {
    await this.notificationQueue.add('booking-confirmation', {
      appointmentId: appointment.id,
      type: 'CONFIRMATION',
    });

    this.logger.log(`Queued confirmation for appointment ${appointment.id}`);
  }

  /**
   * Queue reminder notification (1 hour before)
   */
  async scheduleReminder(appointmentId: string, reminderTime: Date) {
    const delay = reminderTime.getTime() - Date.now();

    if (delay > 0) {
      await this.notificationQueue.add(
        'reminder',
        { appointmentId, type: 'REMINDER' },
        { delay, jobId: `reminder-${appointmentId}` },
      );

      this.logger.log(`Scheduled reminder for appointment ${appointmentId} at ${reminderTime}`);
    }
  }

  /**
   * Send Telegram notification
   */
  async sendTelegram(chatId: string, message: string, botToken: string) {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML',
        }),
      });

      if (!response.ok) {
        throw new Error(`Telegram API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.result?.message_id;
    } catch (error) {
      this.logger.error(`Failed to send Telegram message: ${error.message}`);
      throw error;
    }
  }

  /**
   * Send SMS via Twilio
   */
  async sendSMS(to: string, body: string, twilioConfig: {
    accountSid: string;
    authToken: string;
    phoneNumber: string;
  }) {
    const { accountSid, authToken, phoneNumber } = twilioConfig;
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

    const formData = new URLSearchParams();
    formData.append('To', to);
    formData.append('From', phoneNumber);
    formData.append('Body', body);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Twilio API error: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      this.logger.error(`Failed to send SMS: ${error.message}`);
      throw error;
    }
  }

  /**
   * Build confirmation message
   */
  buildConfirmationMessage(appointment: any): string {
    const dateStr = new Date(appointment.startTime).toLocaleDateString('uz-UZ', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const timeStr = new Date(appointment.startTime).toLocaleTimeString('uz-UZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    return `
✅ <b>Navbat tasdiqlandi!</b>

📅 Sana: ${dateStr}
🕐 Vaqt: ${timeStr}
👤 Xizmat: ${appointment.service.name}
👨‍💼 Xodim: ${appointment.staff.name}

📍 Manzil: ${appointment.tenant.name}

Iltimos, belgilangan vaqtda yetib keling.
    `.trim();
  }

  /**
   * Build reminder message
   */
  buildReminderMessage(appointment: any): string {
    const timeStr = new Date(appointment.startTime).toLocaleTimeString('uz-UZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    return `
⏰ <b>Eslatma!</b>

Hurmatli ${appointment.customerName},

Sizning navbatingiz ${timeStr} da.

👨‍💼 Xodim: ${appointment.staff.name}
👤 Xizmat: ${appointment.service.name}

Iltimos, vaqtida yetib keling!
    `.trim();
  }
}
