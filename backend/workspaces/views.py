
from rest_framework import viewsets, permissions
from rest_framework.exceptions import PermissionDenied

from .models import Workspace, WorkspaceMember
from .serializers import WorkspaceSerializer, WorkspaceMemberSerializer


class WorkspaceViewSet(viewsets.ModelViewSet):
    serializer_class = WorkspaceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Workspace.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class WorkspaceMemberViewSet(viewsets.ModelViewSet):
    serializer_class = WorkspaceMemberSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return WorkspaceMember.objects.filter(
            workspace__owner=self.request.user
        )

    def perform_create(self, serializer):
        workspace = serializer.validated_data['workspace']

        if workspace.owner != self.request.user:
            raise PermissionDenied(
                "You can only add members to your own workspace."
            )

        serializer.save()
