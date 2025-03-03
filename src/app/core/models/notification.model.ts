export interface Notification {
    id: string;
    notificationType: string;
    title: string;
    message: string;
    createdAt: string;
    isRead: boolean;
    isDismissed: boolean;
  }