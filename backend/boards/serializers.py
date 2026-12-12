from rest_framework import serializers
from .models import Board


class BoardSerializer(serializers.ModelSerializer):

    class Meta:
        model = Board

        fields = [
            'id',
            'name',
            'description',
            'workspace',
            'created_by',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'created_by',
            'created_at',
            'updated_at'
        ]