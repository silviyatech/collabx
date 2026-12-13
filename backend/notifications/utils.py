
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def send_realtime_notification(notification):

    channel_layer = get_channel_layer()

    if channel_layer is None:
        return

    notification_data = {
        'id': notification.id,
        'recipient': notification.recipient_id,
        'sender': notification.sender_id,
        'task': notification.task_id,
        'workspace': notification.workspace_id,
        'notification_type': notification.notification_type,
        'message': notification.message,
        'is_read': notification.is_read,
        'created_at': notification.created_at.isoformat(),
    }

    async_to_sync(channel_layer.group_send)(
        f'user_{notification.recipient_id}',
        {
            'type': 'notification.message',
            'data': notification_data
        }
    )
