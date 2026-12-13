
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()


class UserAuthenticationTests(TestCase):

    def setUp(self):
        self.client = APIClient()

    def test_user_registration(self):
        response = self.client.post(
            "/api/users/register/",
            {
                "email": "newuser@example.com",
                "password": "TestPassword123",
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            User.objects.filter(email="newuser@example.com").exists()
        )

    def test_user_login(self):
        User.objects.create_user(
            email="loginuser@example.com",
            password="TestPassword123"
        )

        response = self.client.post(
            "/api/users/login/",
            {
                "email": "loginuser@example.com",
                "password": "TestPassword123",
            },
            format="json"
        )

        self.assertEqual(response.status_code, 200)

    def test_user_cannot_login_with_wrong_password(self):
        User.objects.create_user(
            email="wrongpass@example.com",
            password="TestPassword123"
        )

        response = self.client.post(
            "/api/users/login/",
            {
                "email": "wrongpass@example.com",
                "password": "WrongPassword123",
            },
            format="json"
        )

        self.assertIn(response.status_code, [400, 401])
