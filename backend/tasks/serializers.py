
from rest_framework import serializers
from .models import Task, TaskComment, TaskActivity


class TaskSerializer(serializers.ModelSerializer):

    class Meta:
        model = Task

        fields = [
            'id',
            'title',
            'description',
            'board_list',
            'assigned_to',
            'created_by',
            'priority',
            'due_date',
            'position',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'created_by',
            'created_at',
            'updated_at'
        ]


class TaskCommentSerializer(serializers.ModelSerializer):

    class Meta:
        model = TaskComment

        fields = [
            'id',
            'task',
            'user',
            'content',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'user',
            'created_at',
            'updated_at'
        ]


class TaskActivitySerializer(serializers.ModelSerializer):

    class Meta:
        model = TaskActivity

        fields = [
            'id',
            'task',
            'workspace',
            'task_title',
            'user',
            'action',
            'details',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'task',
            'workspace',
            'task_title',
            'user',
            'action',
            'details',
            'created_at'
        ]
