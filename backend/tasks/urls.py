
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    TaskViewSet,
    TaskCommentViewSet,
    TaskActivityViewSet
)

from .ai_views import GenerateAITasksView


router = DefaultRouter()

router.register('tasks', TaskViewSet, basename='task')
router.register('comments', TaskCommentViewSet, basename='task-comment')
router.register('activities', TaskActivityViewSet, basename='task-activity')


urlpatterns = [
    path('generate/', GenerateAITasksView.as_view(), name='generate-ai-tasks'),
    path('', include(router.urls)),
]
