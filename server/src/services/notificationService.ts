import mongoose from 'mongoose';
import { Notification, INotification } from '../models/Notification';
import { User } from '../models/User';
import { emitToUser } from '../config/socket';
import { sendEmail, EmailPayload } from './emailService';

interface CreateNotificationInput {
  userId: string | mongoose.Types.ObjectId;
  type: INotification['type'];
  title: string;
  message: string;
  data?: Record<string, unknown>;
  emailTemplate?: EmailPayload['template'];
  emailData?: Record<string, string | number>;
}

export async function createNotification(input: CreateNotificationInput): Promise<INotification> {
  const userIdStr = input.userId.toString();
  let emailStatus: 'not_configured' | 'sent' | 'failed' = 'not_configured';

  if (input.emailTemplate) {
    const user = await User.findById(userIdStr).select('email name');
    if (user?.email) {
      emailStatus = await sendEmail({
        to: user.email,
        subject: input.title,
        template: input.emailTemplate,
        data: input.emailData || { message: input.message },
      });
    }
  }

  const notification = await Notification.create({
    userId: input.userId,
    type: input.type,
    title: input.title,
    message: input.message,
    data: input.data,
    emailStatus,
  });

  emitToUser(userIdStr, 'notification:new', { notification });
  return notification;
}
