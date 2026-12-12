from rest_framework import serializers
from .models import BoardList


class BoardListSerializer(serializers.ModelSerializer):

    class Meta:
        model = BoardList

        fields = [
            'id',
            'name',
            'board',
            'position',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'created_at',
            'updated_at'
        ]