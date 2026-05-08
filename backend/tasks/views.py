from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.core.mail import send_mail
from django.conf import settings
from .models import Task, Label, Comment
from .serializers import TaskSerializer, LabelSerializer, CommentSerializer, TaskReorderSerializer
from projects.permissions import IsProjectMember
from notifications.models import Notification


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['project', 'column', 'priority', 'assignee', 'due_date']
    search_fields = ['title', 'description']
    ordering_fields = ['position', 'created_at', 'due_date', 'priority']

    def get_queryset(self):
        user = self.request.user
        return Task.objects.filter(
            project__memberships__user=user
        ).distinct().select_related('assignee', 'project', 'column').prefetch_related('labels', 'comments')

    def _notify_assignee(self, task):
        if not task.assignee:
            return

        project_name = task.project.name
        # 1. Create In-App Notification
        Notification.objects.create(
            user=task.assignee,
            notification_type='task_assigned',
            message=f'You have been assigned to task "{task.title}" in project {project_name}.',
            link=f'/project/{task.project.id}'
        )

        # 2. Send Email
        if task.assignee.email:
            try:
                send_mail(
                    subject=f'Task Assigned: {task.title}',
                    message=f'Hello {task.assignee.first_name or task.assignee.username},\n\nYou have been assigned to a new task.\n\nProject: {project_name}\nTask: {task.title}\n\nLog in to view details.',
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[task.assignee.email],
                    fail_silently=True,
                )
            except Exception as e:
                print(f"Failed to send assignment email: {e}")

    def perform_create(self, serializer):
        task = serializer.save()
        if task.assignee:
            self._notify_assignee(task)

    def perform_update(self, serializer):
        original_task = self.get_object()
        original_assignee_id = original_task.assignee_id
        
        updated_task = serializer.save()
        
        if updated_task.assignee and updated_task.assignee_id != original_assignee_id:
            self._notify_assignee(updated_task)

    @action(detail=True, methods=['post'], url_path='reorder')
    def reorder(self, request, pk=None):
        task = self.get_object()
        serializer = TaskReorderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        new_column_id = serializer.validated_data['column_id']
        new_position = serializer.validated_data['position']

        from projects.models import Column
        try:
            new_column = Column.objects.get(id=new_column_id)
        except Column.DoesNotExist:
            return Response({'detail': 'Column not found.'}, status=status.HTTP_400_BAD_REQUEST)

        # Update positions of other tasks in the same column
        tasks_in_column = Task.objects.filter(
            project=task.project, column=new_column
        ).exclude(pk=task.pk).order_by('position')

        task.column = new_column
        task.position = new_position
        task.save()

        # Reorder remaining tasks
        for i, t in enumerate(tasks_in_column):
            pos = i if i < new_position else i + 1
            if t.position != pos:
                t.position = pos
                t.save(update_fields=['position'])

        return Response(TaskSerializer(task).data)

    @action(detail=True, methods=['get', 'post'], url_path='comments')
    def comments(self, request, pk=None):
        task = self.get_object()
        if request.method == 'GET':
            comments = task.comments.all()
            serializer = CommentSerializer(comments, many=True)
            return Response(serializer.data)
        elif request.method == 'POST':
            serializer = CommentSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save(task=task, author=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)


class LabelViewSet(viewsets.ModelViewSet):
    serializer_class = LabelSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['project']

    def get_queryset(self):
        user = self.request.user
        return Label.objects.filter(
            project__memberships__user=user
        ).distinct()

    def perform_create(self, serializer):
        serializer.save(project_id=self.request.data.get('project'))


class CommentViewSet(viewsets.ModelViewSet):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Comment.objects.filter(
            task__project__memberships__user=user
        ).distinct()

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
