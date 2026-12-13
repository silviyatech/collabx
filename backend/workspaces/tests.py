
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from workspaces.models import Workspace, WorkspaceMember


User = get_user_model()


class WorkspaceAPITestCase(TestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            email="workspaceuser@example.com",
            password="TestPassword123"
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_create_workspace(self):
        response = self.client.post(
            "/api/workspaces/workspaces/",
            {
                "name": "Development Team",
                "description": "Workspace for development"
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            Workspace.objects.filter(
                name="Development Team",
                owner=self.user
            ).exists()
        )

    def test_get_workspaces(self):
        Workspace.objects.create(
            name="My Workspace",
            description="Testing workspace retrieval",
            owner=self.user
        )

        response = self.client.get(
            "/api/workspaces/workspaces/"
        )

        self.assertEqual(response.status_code, 200)

    def test_unauthenticated_user_cannot_access_workspaces(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(
            "/api/workspaces/workspaces/"
        )

        self.assertEqual(response.status_code, 401)
