
from django.db.models import Q

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from rest_framework import viewsets, permissions
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Task, TaskComment, TaskActivity

from .serializers import (
    TaskSerializer,
    TaskCommentSerializer,
    TaskActivitySerializer
)

from boards.permissions import (
    IsBoardWorkspaceMember,
    IsBoardWorkspaceOwnerOrAdmin
)

from workspaces.models import WorkspaceMember


# ==========================================
# TASK MANAGEMENT
# ==========================================

class TaskViewSet(viewsets.ModelViewSet):

    serializer_class = TaskSerializer

    filter_backends = [SearchFilter, OrderingFilter]

    search_fields = ['title', 'description']

    ordering_fields = [
        'title',
        'due_date',
        'position',
        'created_at'
    ]

    ordering = ['position', 'created_at']

    def broadcast_task_event(self, board_id, action, task_data):

        channel_layer = get_channel_layer()

        if channel_layer is None:
            return

        async_to_sync(channel_layer.group_send)(
            f'board_{board_id}',
            {
                'type': 'task.update',
                'data': {
                    'action': action,
                    'board_id': board_id,
                    'task': task_data
                }
            }
        )

    def get_permissions(self):

        if self.action in ['list', 'retrieve']:
            permission_classes = [
                permissions.IsAuthenticated,
                IsBoardWorkspaceMember
            ]

        elif self.action in ['update', 'partial_update', 'destroy']:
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

        queryset = Task.objects.filter(
            Q(board_list__board__workspace__owner=self.request.user) |
            Q(board_list__board__workspace__members__user=self.request.user)
        ).distinct()

        priority = self.request.query_params.get('priority')

        if priority:
            queryset = queryset.filter(
                priority__iexact=priority
            )

        assigned_to = self.request.query_params.get('assigned_to')

        if assigned_to:
            queryset = queryset.filter(
                assigned_to_id=assigned_to
            )

        board_list = self.request.query_params.get('board_list')

        if board_list:
            queryset = queryset.filter(
                board_list_id=board_list
            )

        return queryset

    def is_workspace_member(self, user, workspace):

        return (
            workspace.owner == user or
            WorkspaceMember.objects.filter(
                workspace=workspace,
                user=user
            ).exists()
        )

    def validate_assigned_user(self, assigned_to, workspace):

        if assigned_to and not self.is_workspace_member(
            assigned_to,
            workspace
        ):
            raise ValidationError(
                "You can only assign tasks to workspace members."
            )

    def perform_create(self, serializer):

        board_list = serializer.validated_data['board_list']
        workspace = board_list.board.workspace

        is_owner = workspace.owner == self.request.user

        is_admin = WorkspaceMember.objects.filter(
            workspace=workspace,
            user=self.request.user,
            role=WorkspaceMember.Role.ADMIN
        ).exists()

        if not is_owner and not is_admin:
            raise PermissionDenied(
                "Only workspace owners and admins can create tasks."
            )

        assigned_to = serializer.validated_data.get('assigned_to')

        self.validate_assigned_user(assigned_to, workspace)

        task = serializer.save(created_by=self.request.user)

        TaskActivity.objects.create(
            task=task,
            workspace=workspace,
            task_title=task.title,
            user=self.request.user,
            action="CREATED",
            details=f"Task '{task.title}' was created."
        )

        self.broadcast_task_event(
            task.board_list.board_id,
            'CREATED',
            self.get_serializer(task).data
        )

    def perform_update(self, serializer):

        instance = self.get_object()

        old_list = instance.board_list

        new_list = serializer.validated_data.get(
            'board_list',
            old_list
        )

        old_workspace = old_list.board.workspace
        new_workspace = new_list.board.workspace

        if old_workspace.id != new_workspace.id:
            raise ValidationError(
                "Tasks can only be moved between columns in the same workspace."
            )

        assigned_to = serializer.validated_data.get(
            'assigned_to',
            instance.assigned_to
        )

        self.validate_assigned_user(
            assigned_to,
            new_workspace
        )

        old_board_id = old_list.board_id

        task = serializer.save()

        new_board_id = task.board_list.board_id

        if old_list.id != new_list.id:

            action = 'MOVED'

            TaskActivity.objects.create(
                task=task,
                workspace=new_workspace,
                task_title=task.title,
                user=self.request.user,
                action="MOVED",
                details=(
                    f"Task '{task.title}' was moved "
                    f"from '{old_list.name}' to '{new_list.name}'."
                )
            )

        else:

            action = 'UPDATED'

            TaskActivity.objects.create(
                task=task,
                workspace=new_workspace,
                task_title=task.title,
                user=self.request.user,
                action="UPDATED",
                details=f"Task '{task.title}' was updated."
            )

        task_data = self.get_serializer(task).data

        self.broadcast_task_event(
            old_board_id,
            action,
            task_data
        )

        if new_board_id != old_board_id:

            self.broadcast_task_event(
                new_board_id,
                action,
                task_data
            )

    def perform_destroy(self, instance):

        task_title = instance.title
        workspace = instance.board_list.board.workspace
        board_id = instance.board_list.board_id
        task_id = instance.id

        TaskActivity.objects.create(
            task=instance,
            workspace=workspace,
            task_title=task_title,
            user=self.request.user,
            action="DELETED",
            details=f"Task '{task_title}' was deleted."
        )

        self.broadcast_task_event(
            board_id,
            'DELETED',
            {
                'id': task_id,
                'title': task_title
            }
        )

        instance.delete()


# ==========================================
# TASK COMMENT PERMISSIONS
# ==========================================

class TaskCommentPermission(BasePermission):

    def has_object_permission(self, request, view, obj):

        workspace = obj.task.board_list.board.workspace

        is_member = (
            workspace.owner == request.user or
            WorkspaceMember.objects.filter(
                workspace=workspace,
                user=request.user
            ).exists()
        )

        if not is_member:
            return False

        if request.method in permissions.SAFE_METHODS:
            return True

        is_admin = WorkspaceMember.objects.filter(
            workspace=workspace,
            user=request.user,
            role=WorkspaceMember.Role.ADMIN
        ).exists()

        return (
            obj.user == request.user or
            workspace.owner == request.user or
            is_admin
        )


# ==========================================
# TASK COMMENT MANAGEMENT
# ==========================================

class TaskCommentViewSet(viewsets.ModelViewSet):

    serializer_class = TaskCommentSerializer

    permission_classes = [
        permissions.IsAuthenticated,
        TaskCommentPermission
    ]

    def get_queryset(self):

        return TaskComment.objects.filter(
            Q(task__board_list__board__workspace__owner=self.request.user) |
            Q(task__board_list__board__workspace__members__user=self.request.user)
        ).distinct()

    def broadcast_comment_event(self, task, action, comment_data):

        channel_layer = get_channel_layer()

        if channel_layer is None:
            return

        board_id = task.board_list.board_id

        async_to_sync(channel_layer.group_send)(
            f'board_{board_id}',
            {
                'type': 'task.update',
                'data': {
                    'action': action,
                    'board_id': board_id,
                    'task': {
                        'id': task.id,
                        'comment': comment_data
                    }
                }
            }
        )

    def perform_create(self, serializer):

        task = serializer.validated_data['task']
        workspace = task.board_list.board.workspace

        is_member = (
            workspace.owner == self.request.user or
            WorkspaceMember.objects.filter(
                workspace=workspace,
                user=self.request.user
            ).exists()
        )

        if not is_member:
            raise PermissionDenied(
                "Only workspace members can comment on tasks."
            )

        comment = serializer.save(user=self.request.user)

        TaskActivity.objects.create(
            task=task,
            workspace=workspace,
            task_title=task.title,
            user=self.request.user,
            action="COMMENTED",
            details=f"A comment was added to task '{task.title}'."
        )

        self.broadcast_comment_event(
            task,
            'COMMENT_CREATED',
            self.get_serializer(comment).data
        )

    def perform_update(self, serializer):

        comment = self.get_object()
        task = comment.task
        workspace = task.board_list.board.workspace

        updated_comment = serializer.save()

        TaskActivity.objects.create(
            task=task,
            workspace=workspace,
            task_title=task.title,
            user=self.request.user,
            action="COMMENT_UPDATED",
            details=f"A comment on task '{task.title}' was updated."
        )

        self.broadcast_comment_event(
            task,
            'COMMENT_UPDATED',
            self.get_serializer(updated_comment).data
        )

    def perform_destroy(self, instance):

        task = instance.task
        workspace = task.board_list.board.workspace

        comment_data = self.get_serializer(instance).data

        TaskActivity.objects.create(
            task=task,
            workspace=workspace,
            task_title=task.title,
            user=self.request.user,
            action="COMMENT_DELETED",
            details=f"A comment on task '{task.title}' was deleted."
        )

        self.broadcast_comment_event(
            task,
            'COMMENT_DELETED',
            comment_data
        )

        instance.delete()


# ==========================================
# TASK ACTIVITY MANAGEMENT
# ==========================================

class TaskActivityViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = TaskActivitySerializer

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_queryset(self):

        return TaskActivity.objects.filter(
            Q(workspace__owner=self.request.user) |
            Q(workspace__members__user=self.request.user)
        ).distinct()
