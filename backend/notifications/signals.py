
from django.db.models.signals import post_save
from django.dispatch import receiver

from tasks.models import TaskComment
from .models import Notification
from .utils import send_realtime_notification


@receiver(post_save, sender=TaskComment)
def create_comment_notifications(sender, instance, created, **kwargs):

    if not created:
        return

    task = instance.task
    commenter = instance.user
    workspace = task.board_list.board.workspace

    recipients = set()

    if task.assigned_to:
        recipients.add(task.assigned_to)

    if task.created_by:
        recipients.add(task.created_by)

    recipients.discard(commenter)

    for recipient in recipients:

        notification = Notification.objects.create(
            recipient=recipient,
            sender=commenter,
            task=task,
            workspace=workspace,
            notification_type=Notification.NotificationType.COMMENT_ADDED,
            message=(
                f"{commenter.email} commented on your task: "
                f"'{task.title}'."
            )
        )

        send_realtime_notification(notification)
