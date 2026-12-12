
from rest_framework import serializers
from .models import Workspace, WorkspaceMember


class WorkspaceSerializer(serializers.ModelSerializer):

    class Meta:
        model = Workspace
        fields = [
            'id',
            'name',
            'description',
            'owner',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'owner',
            'created_at',
            'updated_at'
        ]


class WorkspaceMemberSerializer(serializers.ModelSerializer):

    user_first_name = serializers.CharField(
        source='user.first_name',
        read_only=True
    )

    user_last_name = serializers.CharField(
        source='user.last_name',
        read_only=True
    )

    user_email = serializers.EmailField(
        source='user.email',
        read_only=True
    )

    class Meta:
        model = WorkspaceMember

        fields = [
            'id',
            'workspace',
            'user',
            'user_first_name',
            'user_last_name',
            'user_email',
            'role',
            'joined_at'
        ]

        read_only_fields = [
            'id',
            'user_first_name',
            'user_last_name',
            'user_email',
            'role',
            'joined_at'
        ]
