from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import BoardListViewSet


router = DefaultRouter()

router.register(
    'lists',
    BoardListViewSet,
    basename='board-list'
)


urlpatterns = [
    path('', include(router.urls))
]