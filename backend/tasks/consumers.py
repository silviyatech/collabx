
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from boards.models import Board
from workspaces.models import WorkspaceMember


@database_sync_to_async
def can_access_board(user, board_id):

    if not user or not user.is_authenticated:
        return False

    try:
        board = Board.objects.select_related('workspace').get(
            id=board_id
        )

        if board.workspace.owner_id == user.id:
            return True

        return WorkspaceMember.objects.filter(
            workspace_id=board.workspace_id,
            user_id=user.id
        ).exists()

    except Board.DoesNotExist:
        return False


class TaskConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):

        self.board_id = self.scope['url_route']['kwargs']['board_id']

        user = self.scope.get('user')

        if not await can_access_board(user, self.board_id):
            await self.close(code=4001)
            return

        self.group_name = f'board_{self.board_id}'

        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):

        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def task_update(self, event):

        await self.send_json(event['data'])
