
import type { NotificationData } from './notifications';

export const connectToNotifications = (
    onMessage: (data: NotificationData) => void,
    onError?: (event: Event) => void
): WebSocket => {

    const token = localStorage.getItem('access_token');

    if (!token) {
        throw new Error('Authentication token not found. Please log in.');
    }

    // Read the API URL from the Vite environment variable.
    const apiBaseUrl =
        import.meta.env.VITE_API_BASE_URL ||
        'http://127.0.0.1:8000/api/';

    // Convert HTTP URL into the corresponding WebSocket URL.
    const backendUrl = new URL(apiBaseUrl);

    const wsProtocol =
        backendUrl.protocol === 'https:' ? 'wss:' : 'ws:';

    const socketUrl =
        `${wsProtocol}//${backendUrl.host}/ws/notifications/?token=${encodeURIComponent(token)}`;

    const socket = new WebSocket(socketUrl);

    socket.onopen = () => {
        console.log('Real-time notification WebSocket connected successfully.');
    };

    socket.onmessage = (event: MessageEvent) => {
        try {
            const data: NotificationData = JSON.parse(event.data);

            console.log('Real-time notification received:', data);

            onMessage(data);

        } catch (error) {
            console.error('Error processing notification:', error);
        }
    };

    socket.onerror = (event: Event) => {
        console.error('Notification WebSocket connection error:', event);
        onError?.(event);
    };

    socket.onclose = (event: CloseEvent) => {
        console.log(
            'Notification WebSocket connection closed. Code:',
            event.code
        );
    };

    return socket;
};
