
import { useEffect, useState } from 'react';

import {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    type NotificationData
} from '../api/notifications';

import { connectToNotifications } from '../api/notificationWebSocket';

function NotificationBell() {

    const [notifications, setNotifications] = useState<NotificationData[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    const unreadCount = notifications.filter(
        notification => !notification.is_read
    ).length;

    // Fetch existing notifications and connect WebSocket
    useEffect(() => {

        let socket: WebSocket | null = null;
        let isActive = true;

        const loadNotifications = async () => {

            try {
                const data = await getNotifications();

                if (isActive) {
                    setNotifications(data);
                }

            } catch (error) {
                console.error('Failed to load notifications:', error);

            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        };

        loadNotifications();

        try {
            socket = connectToNotifications((newNotification) => {

                if (!isActive) return;

                setNotifications(previous => {

                    const alreadyExists = previous.some(
                        item => item.id === newNotification.id
                    );

                    if (alreadyExists) {
                        return previous;
                    }

                    return [newNotification, ...previous];
                });

            });

        } catch (error) {
            console.error('Could not connect to notification WebSocket:', error);
        }

        return () => {
            isActive = false;
            socket?.close();
        };

    }, []);

    // Mark one notification as read
    const handleMarkRead = async (id: number) => {

        try {

            const updatedNotification = await markNotificationRead(id);

            setNotifications(previous =>
                previous.map(notification =>
                    notification.id === id
                        ? updatedNotification
                        : notification
                )
            );

        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    };

    // Mark all notifications as read
    const handleMarkAllRead = async () => {

        try {

            await markAllNotificationsRead();

            setNotifications(previous =>
                previous.map(notification => ({
                    ...notification,
                    is_read: true
                }))
            );

        } catch (error) {
            console.error('Failed to mark all notifications as read:', error);
        }
    };

    const formatDate = (date: string) => {
        return new Date(date).toLocaleString();
    };

    return (

        <div style={styles.container}>

            {/* Notification Bell */}
            <button
                onClick={() => setIsOpen(previous => !previous)}
                style={styles.bellButton}
                title="Notifications"
                aria-label={`Notifications. ${unreadCount} unread`}
            >

                <span style={styles.bellIcon}>🔔</span>

                {unreadCount > 0 && (
                    <span style={styles.badge}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}

            </button>

            {/* Notification Dropdown */}
            {isOpen && (

                <div style={styles.dropdown}>

                    <div style={styles.header}>

                        <h3 style={styles.heading}>
                            Notifications
                        </h3>

                        {unreadCount > 0 && (
                            <button
                                onClick={handleMarkAllRead}
                                style={styles.markAllButton}
                            >
                                Mark all as read
                            </button>
                        )}

                    </div>

                    {loading ? (

                        <p style={styles.emptyMessage}>
                            Loading notifications...
                        </p>

                    ) : notifications.length === 0 ? (

                        <p style={styles.emptyMessage}>
                            You're all caught up! No notifications.
                        </p>

                    ) : (

                        <div style={styles.notificationList}>

                            {notifications.map(notification => (

                                <div
                                    key={notification.id}
                                    style={{
                                        ...styles.notificationItem,
                                        background: notification.is_read
                                            ? '#FFFCF8'
                                            : '#F1E5D7'
                                    }}
                                >

                                    <div style={styles.notificationContent}>

                                        <div style={styles.notificationTitle}>

                                            {notification.notification_type === 'TASK_ASSIGNED'
                                                ? '📌 Task Assigned'
                                                : '💬 New Comment'}

                                            {!notification.is_read && (
                                                <span style={styles.unreadDot} />
                                            )}

                                        </div>

                                        <p style={styles.message}>
                                            {notification.message}
                                        </p>

                                        <span style={styles.date}>
                                            {formatDate(notification.created_at)}
                                        </span>

                                        {!notification.is_read && (

                                            <button
                                                onClick={() =>
                                                    handleMarkRead(notification.id)
                                                }
                                                style={styles.markReadButton}
                                            >
                                                Mark as read
                                            </button>

                                        )}

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </div>

            )}

        </div>

    );
}

const styles: Record<string, React.CSSProperties> = {

    container: {
        position: 'relative',
        display: 'inline-block'
    },

    bellButton: {
        position: 'relative',
        border: 'none',
        background: '#F1E5D7',
        borderRadius: '50%',
        width: '44px',
        height: '44px',
        cursor: 'pointer',
        fontSize: '20px'
    },

    bellIcon: {
        display: 'inline-block'
    },

    badge: {
        position: 'absolute',
        top: '-5px',
        right: '-5px',
        background: '#A65A3A',
        color: '#FFFCF8',
        borderRadius: '50%',
        minWidth: '19px',
        height: '19px',
        fontSize: '11px',
        fontWeight: 'bold',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 3px'
    },

    dropdown: {
        position: 'absolute',
        top: '55px',
        right: '0',
        width: '350px',
        maxWidth: 'calc(100vw - 30px)',
        background: '#FFFCF8',
        border: '1px solid #D9C5B5',
        borderRadius: '12px',
        boxShadow: '0 8px 25px rgba(73, 53, 45, 0.18)',
        zIndex: 1000,
        overflow: 'hidden'
    },

    header: {
        padding: '15px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid #D9C5B5'
    },

    heading: {
        margin: 0,
        color: '#49352D',
        fontSize: '17px'
    },

    markAllButton: {
        border: 'none',
        background: 'transparent',
        color: '#A65A3A',
        fontSize: '12px',
        fontWeight: 'bold',
        cursor: 'pointer'
    },

    notificationList: {
        maxHeight: '380px',
        overflowY: 'auto'
    },

    notificationItem: {
        padding: '14px',
        borderBottom: '1px solid #D9C5B5'
    },

    notificationContent: {
        display: 'flex',
        flexDirection: 'column',
        gap: '7px'
    },

    notificationTitle: {
        color: '#593528',
        fontWeight: 'bold',
        fontSize: '14px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    },

    unreadDot: {
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: '#A65A3A',
        display: 'inline-block'
    },

    message: {
        margin: 0,
        color: '#49352D',
        fontSize: '13px',
        lineHeight: '1.5'
    },

    date: {
        color: '#806B5F',
        fontSize: '11px'
    },

    markReadButton: {
        alignSelf: 'flex-start',
        border: 'none',
        background: 'transparent',
        color: '#A65A3A',
        fontWeight: 'bold',
        fontSize: '12px',
        cursor: 'pointer',
        padding: '3px 0'
    },

    emptyMessage: {
        padding: '25px 15px',
        textAlign: 'center',
        color: '#806B5F',
        fontSize: '13px'
    }

};

export default NotificationBell;
