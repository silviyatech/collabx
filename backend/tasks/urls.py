
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    TaskViewSet,
    TaskCommentViewSet,
    TaskActivityViewSet
)

router = DefaultRouter()

router.register('tasks', TaskViewSet, basename='task')
router.register('comments', TaskCommentViewSet, basename='task-comment')
router.register('activities', TaskActivityViewSet, basename='task-activity')

urlpatterns = [
    path('', include(router.urls)),
]
