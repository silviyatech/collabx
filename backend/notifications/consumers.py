
from channels.generic.websocket import AsyncJsonWebsocketConsumer


class NotificationConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):

        user = self.scope.get('user')

        # Reject unauthenticated users
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return

        self.user_group_name = f'user_{user.id}'

        # Add this connection to the user's private group
        await self.channel_layer.group_add(
            self.user_group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):

        if hasattr(self, 'user_group_name'):

            await self.channel_layer.group_discard(
                self.user_group_name,
                self.channel_name
            )

    async def notification_message(self, event):

        await self.send_json(event['data'])
