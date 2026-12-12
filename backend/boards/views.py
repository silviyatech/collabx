from django.db.models import Q

from rest_framework import viewsets, permissions
from rest_framework.exceptions import PermissionDenied

from .models import Board
from .serializers import BoardSerializer
from .permissions import (
    IsBoardWorkspaceMember,
    IsBoardWorkspaceOwnerOrAdmin
)

from workspaces.models import WorkspaceMember


class BoardViewSet(viewsets.ModelViewSet):

    serializer_class = BoardSerializer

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

        return Board.objects.filter(
            Q(workspace__owner=self.request.user) |
            Q(workspace__members__user=self.request.user)
        ).distinct()

    def perform_create(self, serializer):

        workspace = serializer.validated_data['workspace']

        is_owner = workspace.owner == self.request.user

        is_admin = WorkspaceMember.objects.filter(
            workspace=workspace,
            user=self.request.user,
            role=WorkspaceMember.Role.ADMIN
        ).exists()

        if not is_owner and not is_admin:
            raise PermissionDenied(
                "Only workspace owners and admins can create boards."
            )

        serializer.save(created_by=self.request.user)