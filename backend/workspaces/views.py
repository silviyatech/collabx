
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.db import transaction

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

    @transaction.atomic
    def perform_create(self, serializer):
        workspace = serializer.save(owner=self.request.user)

        WorkspaceMember.objects.create(
            workspace=workspace,
            user=self.request.user,
            role=WorkspaceMember.Role.OWNER
        )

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

    http_method_names = ['get', 'post', 'delete', 'head', 'options']

    def get_queryset(self):
        queryset = WorkspaceMember.objects.filter(
            Q(workspace__owner=self.request.user) |
            Q(workspace__members__user=self.request.user)
        ).distinct()

        workspace_id = self.request.query_params.get('workspace')

        if workspace_id:
            queryset = queryset.filter(workspace_id=workspace_id)

        return queryset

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
                "Only workspace owners and admins can add members."
            )

        serializer.save(role=WorkspaceMember.Role.MEMBER)

    def perform_destroy(self, instance):
        workspace = instance.workspace

        is_owner = workspace.owner == self.request.user

        is_admin = WorkspaceMember.objects.filter(
            workspace=workspace,
            user=self.request.user,
            role=WorkspaceMember.Role.ADMIN
        ).exists()

        if not is_owner and not is_admin:
            raise PermissionDenied(
                "Only workspace owners and admins can remove members."
            )

        # Only the workspace owner can remove an Admin.
        if instance.role == WorkspaceMember.Role.ADMIN and not is_owner:
            raise PermissionDenied(
                "Only the workspace owner can remove an Admin."
            )

        instance.delete()
