
export interface TaskWebSocketMessage {
    action: string;
    board_id: number;
    task: Record<string, unknown>;
}

export const connectToBoardTasks = (
    boardId: number,
    onMessage: (data: TaskWebSocketMessage) => void,
    onError?: (event: Event) => void
): WebSocket => {

    const token = localStorage.getItem('access_token');

    if (!token) {
        throw new Error('Authentication token not found. Please log in.');
    }

    const socket = new WebSocket(
        `ws://127.0.0.1:8000/ws/boards/${boardId}/tasks/?token=${encodeURIComponent(token)}`
    );

    // Successful connection
    socket.onopen = () => {
        console.log(`WebSocket connected successfully to board ${boardId}`);
    };

    // Receive real-time task updates
    socket.onmessage = (event: MessageEvent) => {
        try {
            const data: TaskWebSocketMessage = JSON.parse(event.data);

            console.log('Real-time task update received:', data);

            onMessage(data);

        } catch (error) {
            console.error('Error processing WebSocket message:', error);
        }
    };

    // Connection error
    socket.onerror = (event: Event) => {
        console.error('WebSocket connection error:', event);
        onError?.(event);
    };

    // Connection closed
    socket.onclose = (event: CloseEvent) => {
        console.log('WebSocket connection closed. Code:', event.code);
    };

    return socket;
};
