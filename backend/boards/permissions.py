
from rest_framework.permissions import BasePermission
from workspaces.models import WorkspaceMember


def get_workspace(obj):

    # For Task objects
    if hasattr(obj, 'board_list'):
        return obj.board_list.board.workspace

    # For BoardList objects
    if hasattr(obj, 'board'):
        return obj.board.workspace

    # For Board objects
    return obj.workspace


class IsBoardWorkspaceMember(BasePermission):

    def has_object_permission(self, request, view, obj):

        workspace = get_workspace(obj)

        if workspace.owner == request.user:
            return True

        return WorkspaceMember.objects.filter(
            workspace=workspace,
            user=request.user
        ).exists()


class IsBoardWorkspaceOwnerOrAdmin(BasePermission):

    def has_object_permission(self, request, view, obj):

        workspace = get_workspace(obj)

        if workspace.owner == request.user:
            return True

        return WorkspaceMember.objects.filter(
            workspace=workspace,
            user=request.user,
            role=WorkspaceMember.Role.ADMIN
        ).exists()
