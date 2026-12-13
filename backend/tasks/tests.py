
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from workspaces.models import Workspace, WorkspaceMember
from boards.models import Board
from boardlists.models import BoardList
from tasks.models import Task


User = get_user_model()


class TaskAPITestCase(TestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            email="testuser@example.com",
            password="TestPassword123"
        )

        self.workspace = Workspace.objects.create(
            name="Test Workspace",
            description="Workspace for automated testing",
            owner=self.user
        )

        WorkspaceMember.objects.create(
            workspace=self.workspace,
            user=self.user,
            role="OWNER"
        )

        self.board = Board.objects.create(
            name="Test Board",
            description="Board for testing",
            workspace=self.workspace,
            created_by=self.user
        )

        self.board_list = BoardList.objects.create(
            name="To Do",
            board=self.board,
            position=0
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_create_task(self):
        response = self.client.post(
            "/api/tasks/tasks/",
            {
                "title": "Test Task",
                "description": "Testing task creation",
                "board_list": self.board_list.id,
                "priority": "HIGH",
                "assigned_to": self.user.id
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            Task.objects.filter(title="Test Task").exists()
        )

    def test_get_tasks(self):
        Task.objects.create(
            title="Existing Task",
            description="Testing task retrieval",
            board_list=self.board_list,
            created_by=self.user,
            priority="MEDIUM"
        )

        response = self.client.get("/api/tasks/tasks/")

        self.assertEqual(response.status_code, 200)

    def test_analytics_endpoint(self):
        Task.objects.create(
            title="Analytics Task",
            description="Testing analytics",
            board_list=self.board_list,
            created_by=self.user,
            priority="HIGH"
        )

        response = self.client.get(
            "/api/tasks/tasks/analytics/"
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_tasks"], 1)
        self.assertEqual(response.data["priority_breakdown"]["HIGH"], 1)

    def test_unauthenticated_user_cannot_access_tasks(self):
        self.client.force_authenticate(user=None)

        response = self.client.get("/api/tasks/tasks/")

        self.assertEqual(response.status_code, 401)
