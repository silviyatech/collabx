
from django.contrib import admin
from django.urls import path, include


urlpatterns = [
    path('admin/', admin.site.urls),

    # User Authentication APIs
    path('api/users/', include('users.urls')),

    # Workspace and Team APIs
    path('api/workspaces/', include('workspaces.urls')),

    # Board Management APIs
    path('api/boards/', include('boards.urls')),

    # Kanban List Management APIs
    path('api/boardlists/', include('boardlists.urls')),

    # Task Management APIs
    path('api/tasks/', include('tasks.urls')),

    # Notification APIs
    path('api/notifications/', include('notifications.urls')),
]
