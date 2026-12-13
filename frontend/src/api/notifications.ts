
import api from './axios';

export interface NotificationData {
    id: number;
    recipient: number;
    sender: number | null;
    task: number | null;
    workspace: number | null;
    notification_type: 'TASK_ASSIGNED' | 'COMMENT_ADDED';
    message: string;
    is_read: boolean;
    created_at: string;
}

// Get all notifications for the logged-in user
export const getNotifications = async (): Promise<NotificationData[]> => {
    const response = await api.get('notifications/');
    return response.data;
};

// Mark one notification as read
export const markNotificationRead = async (
    notificationId: number
): Promise<NotificationData> => {
    const response = await api.patch(
        `notifications/${notificationId}/mark_read/`
    );

    return response.data;
};

// Mark all notifications as read
export const markAllNotificationsRead = async (): Promise<void> => {
    await api.patch('notifications/mark_all_read/');
};
