
from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import Workspace, WorkspaceMember
from .serializers import WorkspaceSerializer, WorkspaceMemberSerializer

from .permissions import (
    IsWorkspaceOwner,
    IsWorkspaceOwnerOrAdmin,
    IsWorkspaceMember
)


class WorkspaceViewSet(viewsets.ModelViewSet):

    serializer_class = WorkspaceSerializer

    def get_permissions(self):

        if self.action == 'retrieve':
            permission_classes = [
                permissions.IsAuthenticated,
                IsWorkspaceMember
            ]

        elif self.action in ['update', 'partial_update']:
            permission_classes = [
                permissions.IsAuthenticated,
                IsWorkspaceOwnerOrAdmin
            ]

        elif self.action in ['destroy', 'promote_to_admin']:
            permission_classes = [
                permissions.IsAuthenticated,
                IsWorkspaceOwner
            ]

        else:
            permission_classes = [
                permissions.IsAuthenticated
            ]

        return [permission() for permission in permission_classes]

    def get_queryset(self):

        return Workspace.objects.filter(
            Q(owner=self.request.user) |
            Q(members__user=self.request.user)
        ).distinct()

    def perform_create(self, serializer):

        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['post'])
    def promote_to_admin(self, request, pk=None):

        workspace = self.get_object()

        user_id = request.data.get('user_id')

        if not user_id:
            return Response(
                {"error": "Please provide a user_id."},
                status=status.HTTP_400_BAD_REQUEST
            )

        member = get_object_or_404(
            WorkspaceMember,
            workspace=workspace,
            user_id=user_id
        )

        member.role = WorkspaceMember.Role.ADMIN
        member.save()

        return Response({
            "message": "Member successfully promoted to Admin.",
            "member": WorkspaceMemberSerializer(member).data
        })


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

        serializer.save(role=WorkspaceMember.Role.MEMBER)
