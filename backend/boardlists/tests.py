
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from workspaces.models import Workspace, WorkspaceMember
from boards.models import Board
from boardlists.models import BoardList
from tasks.models import Task

User = get_user_model()


class BoardListAPITestCase(TestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            email="listuser@example.com",
            password="TestPassword123"
        )

        self.workspace = Workspace.objects.create(
            name="Test Workspace",
            description="Testing workspace",
            owner=self.user
        )

        self.board = Board.objects.create(
            name="Test Board",
            description="Testing board",
            workspace=self.workspace,
            created_by=self.user
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_create_boardlist(self):
        response = self.client.post(
            "/api/boardlists/lists/",
            {
                "name": "In Progress",
                "board": self.board.id,
                "position": 1
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            BoardList.objects.filter(
                name="In Progress",
                board=self.board
            ).exists()
        )

    def test_get_boardlists(self):
        BoardList.objects.create(
            name="To Do",
            board=self.board,
            position=0
        )

        response = self.client.get("/api/boardlists/lists/")

        self.assertEqual(response.status_code, 200)

    def test_member_cannot_create_boardlist(self):
        other_user = User.objects.create_user(
            email="otheruser@example.com",
            password="TestPassword123"
        )

        workspace = Workspace.objects.create(
            name="Member Workspace",
            description="Testing permissions",
            owner=other_user
        )

        board = Board.objects.create(
            name="Member Board",
            description="Testing board permissions",
            workspace=workspace,
            created_by=other_user
        )

        WorkspaceMember.objects.create(
            workspace=workspace,
            user=self.user,
            role=WorkspaceMember.Role.MEMBER
        )

        response = self.client.post(
            "/api/boardlists/lists/",
            {
                "name": "Unauthorized Column",
                "board": board.id,
                "position": 1
            },
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    def test_cannot_delete_boardlist_with_tasks(self):
        boardlist = BoardList.objects.create(
            name="To Do",
            board=self.board,
            position=0
        )

        Task.objects.create(
            title="Existing Task",
            description="Testing column deletion",
            board_list=boardlist,
            created_by=self.user,
            priority="MEDIUM"
        )

        response = self.client.delete(
            f"/api/boardlists/lists/{boardlist.id}/"
        )

        self.assertEqual(response.status_code, 400)
        self.assertTrue(
            BoardList.objects.filter(id=boardlist.id).exists()
        )

    def test_unauthenticated_user_cannot_access_boardlists(self):
        self.client.force_authenticate(user=None)

        response = self.client.get("/api/boardlists/lists/")

        self.assertEqual(response.status_code, 401)
