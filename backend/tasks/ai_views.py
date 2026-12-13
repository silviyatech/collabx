
import logging

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .ai_service import generate_tasks_from_description

logger = logging.getLogger(__name__)


class GenerateAITasksView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        project_description = request.data.get(
            'project_description', ''
        )

        if not isinstance(project_description, str):
            return Response(
                {'error': 'Project description must be text.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        project_description = project_description.strip()

        if not project_description:
            return Response(
                {'error': 'Project description is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(project_description) < 20:
            return Response(
                {'error': 'Description must contain at least 20 characters.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(project_description) > 5000:
            return Response(
                {'error': 'Description cannot exceed 5000 characters.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            generated_tasks = generate_tasks_from_description(
                project_description
            )

            return Response(
                {
                    'message': 'AI tasks generated successfully.',
                    'tasks': generated_tasks
                },
                status=status.HTTP_200_OK
            )

        except ValueError as error:
            logger.exception("AI task generation validation error")

            return Response(
                {'error': str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception:
            logger.exception("Gemini AI task generation failed")

            return Response(
                {
                    'error': 'Unable to generate AI tasks right now. Please try again later.'
                },
                status=status.HTTP_502_BAD_GATEWAY
            )
