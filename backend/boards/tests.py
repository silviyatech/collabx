
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from workspaces.models import Workspace, WorkspaceMember
from boards.models import Board


User = get_user_model()


class BoardAPITestCase(TestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            email="boarduser@example.com",
            password="TestPassword123"
        )

        self.workspace = Workspace.objects.create(
            name="Test Workspace",
            description="Workspace for board testing",
            owner=self.user
        )

        self.WorkspaceMember = WorkspaceMember

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_create_board(self):
        response = self.client.post(
            "/api/boards/boards/",
            {
                "name": "Development Board",
                "description": "Board for development",
                "workspace": self.workspace.id
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            Board.objects.filter(
                name="Development Board",
                workspace=self.workspace,
                created_by=self.user
            ).exists()
        )

    def test_get_boards(self):
        Board.objects.create(
            name="Existing Board",
            description="Testing board retrieval",
            workspace=self.workspace,
            created_by=self.user
        )

        response = self.client.get(
            "/api/boards/boards/"
        )

        self.assertEqual(response.status_code, 200)

    def test_member_cannot_create_board(self):
        other_user = User.objects.create_user(
            email="member@example.com",
            password="TestPassword123"
        )

        workspace = Workspace.objects.create(
            name="Member Workspace",
            description="Testing member permissions",
            owner=other_user
        )

        WorkspaceMember.objects.create(
            workspace=workspace,
            user=self.user,
            role=WorkspaceMember.Role.MEMBER
        )

        response = self.client.post(
            "/api/boards/boards/",
            {
                "name": "Unauthorized Board",
                "description": "Member should not create this",
                "workspace": workspace.id
            },
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_user_cannot_access_boards(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(
            "/api/boards/boards/"
        )

        self.assertEqual(response.status_code, 401)
