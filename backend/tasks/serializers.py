from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Task, Label, Comment
from accounts.serializers import UserSerializer


class LabelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Label
        fields = ['id', 'name', 'color', 'project']
        read_only_fields = ['project']


class CommentSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'task', 'author', 'content', 'created_at', 'updated_at']
        read_only_fields = ['author', 'task', 'created_at', 'updated_at']


from projects.models import Column

class TaskSerializer(serializers.ModelSerializer):
    assignee = UserSerializer(read_only=True)
    assignee_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), source='assignee',
        write_only=True, required=False, allow_null=True
    )
    labels = LabelSerializer(many=True, read_only=True)
    label_ids = serializers.PrimaryKeyRelatedField(
        queryset=Label.objects.all(), source='labels',
        write_only=True, many=True, required=False
    )
    column_id = serializers.PrimaryKeyRelatedField(
        queryset=Column.objects.all(), source='column',
        write_only=True, required=False
    )
    column_name = serializers.CharField(source='column.name', read_only=True, default=None)
    comment_count = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            'id', 'title', 'description', 'column', 'column_id', 'column_name', 'priority', 'position',
            'project', 'assignee', 'assignee_id', 'labels', 'label_ids',
            'due_date', 'comment_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at', 'column', 'column_name']

    def get_comment_count(self, obj):
        return obj.comments.count()


class TaskReorderSerializer(serializers.Serializer):
    column_id = serializers.IntegerField()
    position = serializers.IntegerField(min_value=0)
