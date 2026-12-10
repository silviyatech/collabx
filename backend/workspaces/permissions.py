from rest_framework.permissions import BasePermission
from .models import WorkspaceMember


class IsWorkspaceOwner(BasePermission):

    def has_object_permission(self, request, view, obj):
        return obj.owner == request.user


class IsWorkspaceOwnerOrAdmin(BasePermission):

    def has_object_permission(self, request, view, obj):

        if obj.owner == request.user:
            return True

        return WorkspaceMember.objects.filter(
            workspace=obj,
            user=request.user,
            role=WorkspaceMember.Role.ADMIN
        ).exists()

class IsWorkspaceMember(BasePermission):

    def has_object_permission(self, request, view, obj):

        if obj.owner == request.user:
            return True

        return WorkspaceMember.objects.filter(
            workspace=obj,
            user=request.user
        ).exists()