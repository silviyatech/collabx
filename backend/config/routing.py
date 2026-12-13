
from django.urls import path

from tasks.consumers import TaskConsumer
from notifications.consumers import NotificationConsumer


websocket_urlpatterns = [

    # Real-time board task updates
    path(
        'ws/boards/<int:board_id>/tasks/',
        TaskConsumer.as_asgi()
    ),

    # Real-time user notifications
    path(
        'ws/notifications/',
        NotificationConsumer.as_asgi()
    ),

]
