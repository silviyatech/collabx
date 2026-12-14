
import os

from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

django_asgi_app = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import OriginValidator

from config.routing import websocket_urlpatterns
from config.jwt_middleware import JWTAuthMiddlewareStack


application = ProtocolTypeRouter({
    "http": django_asgi_app,

    "websocket": OriginValidator(
        JWTAuthMiddlewareStack(
            URLRouter(websocket_urlpatterns)
        ),
        [
            "https://collabx-5gtb4b7hz-collab-x3.vercel.app",
        ]
    ),
})
