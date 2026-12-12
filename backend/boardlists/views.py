
from django.db.models import Q

from rest_framework import viewsets, permissions
from rest_framework.exceptions import PermissionDenied, ValidationError

from .models import BoardList
from .serializers import BoardListSerializer

from boards.permissions import (
    IsBoardWorkspaceMember,
    IsBoardWorkspaceOwnerOrAdmin
)

from workspaces.models import WorkspaceMember


class BoardListViewSet(viewsets.ModelViewSet):

    serializer_class = BoardListSerializer

    def get_permissions(self):

        if self.action in ['list', 'retrieve']:
            permission_classes = [
                permissions.IsAuthenticated,
                IsBoardWorkspaceMember
            ]

        elif self.action in [
            'update',
            'partial_update',
            'destroy'
        ]:
            permission_classes = [
                permissions.IsAuthenticated,
                IsBoardWorkspaceOwnerOrAdmin
            ]

        else:
            permission_classes = [
                permissions.IsAuthenticated
            ]

        return [permission() for permission in permission_classes]

    def get_queryset(self):

        return BoardList.objects.filter(
            Q(board__workspace__owner=self.request.user) |
            Q(board__workspace__members__user=self.request.user)
        ).distinct()

    def perform_create(self, serializer):

        board = serializer.validated_data['board']
        workspace = board.workspace

        is_owner = workspace.owner == self.request.user

        is_admin = WorkspaceMember.objects.filter(
            workspace=workspace,
            user=self.request.user,
            role=WorkspaceMember.Role.ADMIN
        ).exists()

        if not is_owner and not is_admin:
            raise PermissionDenied(
                "Only workspace owners and admins can create lists."
            )

        serializer.save()

    def perform_destroy(self, instance):

        if instance.tasks.exists():
            raise ValidationError(
                {
                    "error": (
                        f'Cannot delete "{instance.name}" because it '
                        f'contains {instance.tasks.count()} task(s). '
                        'Move or remove the tasks before deleting this column.'
                    )
                }
            )

        instance.delete()
