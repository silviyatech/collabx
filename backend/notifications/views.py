
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Notification
from .serializers import NotificationSerializer


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(
            recipient=self.request.user
        ).select_related(
            'recipient',
            'sender',
            'task',
            'workspace'
        )

    @action(detail=True, methods=['patch'])
    def mark_read(self, request, pk=None):

        notification = self.get_object()

        notification.is_read = True
        notification.save(update_fields=['is_read'])

        serializer = self.get_serializer(notification)

        return Response(serializer.data)

    @action(detail=False, methods=['patch'])
    def mark_all_read(self, request):

        self.get_queryset().filter(
            is_read=False
        ).update(is_read=True)

        return Response({
            'message': 'All notifications marked as read.'
        })
