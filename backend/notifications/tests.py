
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from notifications.models import Notification

User = get_user_model()


class NotificationAPITestCase(TestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            email="notificationuser@example.com",
            password="TestPassword123"
        )

        self.other_user = User.objects.create_user(
            email="othernotification@example.com",
            password="TestPassword123"
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

        self.notification = Notification.objects.create(
            recipient=self.user,
            sender=self.other_user,
            notification_type=Notification.NotificationType.TASK_ASSIGNED,
            message="You have been assigned a task."
        )

    def test_get_notifications(self):
        response = self.client.get("/api/notifications/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_mark_notification_as_read(self):
        response = self.client.patch(
            f"/api/notifications/{self.notification.id}/mark_read/"
        )

        self.assertEqual(response.status_code, 200)

        self.notification.refresh_from_db()
        self.assertTrue(self.notification.is_read)

    def test_mark_all_notifications_as_read(self):
        Notification.objects.create(
            recipient=self.user,
            notification_type=Notification.NotificationType.COMMENT_ADDED,
            message="A new comment was added."
        )

        response = self.client.patch(
            "/api/notifications/mark_all_read/"
        )

        self.assertEqual(response.status_code, 200)

        unread_notifications = Notification.objects.filter(
            recipient=self.user,
            is_read=False
        )

        self.assertEqual(unread_notifications.count(), 0)

    def test_user_cannot_access_another_users_notification(self):
        other_notification = Notification.objects.create(
            recipient=self.other_user,
            notification_type=Notification.NotificationType.TASK_ASSIGNED,
            message="Private notification."
        )

        response = self.client.patch(
            f"/api/notifications/{other_notification.id}/mark_read/"
        )

        self.assertEqual(response.status_code, 404)

    def test_unauthenticated_user_cannot_access_notifications(self):
        self.client.force_authenticate(user=None)

        response = self.client.get("/api/notifications/")

        self.assertEqual(response.status_code, 401)
