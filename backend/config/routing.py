
from django.urls import path

from tasks.consumers import TaskConsumer


websocket_urlpatterns = [
    path(
        'ws/boards/<int:board_id>/tasks/',
        TaskConsumer.as_asgi()
    ),
]
