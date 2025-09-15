import nodemailer from 'nodemailer';
import twilio from 'twilio';
import { prisma } from './prisma';
import { NotificationType } from './types';

export type NotificationTyp =
  | 'APPOINTMENT_CONFIRMATION'
  | 'APPOINTMENT_REMINDER'
  | 'SESSION_CANCELLED'
  | 'SESSION_RESCHEDULED'
  | 'GENERAL'
  | 'POST_TREATMENT'
  | 'PRE_TREATMENT'

interface NotificationData {
  userId: string;
  type: NotificationTyp;
  title: string;
  message: string;
  data?: any;
  scheduledFor?: Date;
  channels?: ('email' | 'sms' | 'in_app')[];
}

export class NotificationService {
  private static emailTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  private static twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );

  static async create(data: NotificationData) {
    // Create in-app notification
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        data: data.data,
        scheduledFor: data.scheduledFor,
      },
    });

    // Get user details for external notifications
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
    });

    if (!user) return notification;

    const channels = data.channels || ['in_app'];

    // Send email notification
    if (channels.includes('email') && user.email) {
      try {
        await this.sendEmail({
          to: user.email,
          subject: data.title,
          html: this.generateEmailTemplate(data.title, data.message, user.name),
        });
      } catch (error) {
        console.error('Email notification failed:', error);
      }
    }

    // Send SMS notification
    if (channels.includes('sms') && user.phone) {
      try {
        await this.sendSMS({
          to: user.phone,
          message: `${data.title}\n\n${data.message}`,
        });
      } catch (error) {
        console.error('SMS notification failed:', error);
      }
    }

    return notification;
  }

  private static async sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
    await this.emailTransporter.sendMail({
      from: process.env.SMTP_USER,
      to,
      subject,
      html,
    });
  }

  private static async sendSMS({ to, message }: { to: string; message: string }) {
    await this.twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
    });
  }

  private static generateEmailTemplate(title: string, message: string, userName: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🌿 AyurSutra</h1>
              <h2>${title}</h2>
            </div>
            <div class="content">
              <p>Hello ${userName},</p>
              <p>${message}</p>
              <p>Thank you for choosing AyurSutra for your wellness journey.</p>
            </div>
            <div class="footer">
              <p>This is an automated message from AyurSutra. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  // Schedule appointment reminders
  static async scheduleAppointmentReminders(sessionId: string) {
    const session = await prisma.therapySession.findUnique({
      where: { id: sessionId },
      include: {
        patient: { include: { user: true } },
        therapist: { include: { user: true } },
        treatment: true,
      },
    });

    if (!session) return;

    const scheduledAt = new Date(session.scheduledAt);
    const now = new Date();

    // 24 hours before
    const dayBefore = new Date(scheduledAt.getTime() - 24 * 60 * 60 * 1000);
    if (dayBefore > now) {
      await this.create({
        userId: session.patient.userId,
        type: 'APPOINTMENT_REMINDER',
        title: 'Appointment Reminder - 24 Hours',
        message: `You have a ${session.treatment?.name} session tomorrow at ${scheduledAt.toLocaleTimeString()} with ${session.therapist.user.name}.`,
        scheduledFor: dayBefore,
        channels: ['email', 'sms', 'in_app'],
        data: { sessionId: session.id },
      });
    }

    // 2 hours before
    const twoHoursBefore = new Date(scheduledAt.getTime() - 2 * 60 * 60 * 1000);
    if (twoHoursBefore > now) {
      await this.create({
        userId: session.patient.userId,
        type: 'APPOINTMENT_REMINDER',
        title: 'Appointment Reminder - 2 Hours',
        message: `Your ${session.treatment?.name} session is in 2 hours. Please arrive 15 minutes early.`,
        scheduledFor: twoHoursBefore,
        channels: ['sms', 'in_app'],
        data: { sessionId: session.id },
      });
    }

    // Pre-treatment instructions (if available)
    if (session.preInstructions) {
      const preInstructionTime = new Date(scheduledAt.getTime() - 4 * 60 * 60 * 1000);
      if (preInstructionTime > now) {
        await this.create({
          userId: session.patient.userId,
          type: 'PRE_TREATMENT',
          title: 'Pre-Treatment Instructions',
          message: session.preInstructions,
          scheduledFor: preInstructionTime,
          channels: ['email', 'in_app'],
          data: { sessionId: session.id },
        });
      }
    }

    // Post-treatment instructions (scheduled after the session)
    if (session.postInstructions) {
      const postInstructionTime = new Date(scheduledAt.getTime() + (session.duration + 30) * 60 * 1000);
      await this.create({
        userId: session.patient.userId,
        type: 'POST_TREATMENT',
        title: 'Post-Treatment Care Instructions',
        message: session.postInstructions,
        scheduledFor: postInstructionTime,
        channels: ['email', 'in_app'],
        data: { sessionId: session.id },
      });
    }
  }
}