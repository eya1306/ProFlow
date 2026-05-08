from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Project, Membership, Invitation, Column
from accounts.serializers import UserSerializer


class ColumnSerializer(serializers.ModelSerializer):
    class Meta:
        model = Column
        fields = ['id', 'project', 'name', 'color', 'position', 'is_default']
        read_only_fields = ['is_default']


class MembershipSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    user_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), source='user', write_only=True
    )

    class Meta:
        model = Membership
        fields = ['id', 'user', 'user_id', 'role', 'joined_at']
        read_only_fields = ['joined_at']


class ProjectSerializer(serializers.ModelSerializer):
    owner = UserSerializer(read_only=True)
    memberships = MembershipSerializer(many=True, read_only=True)
    columns = ColumnSerializer(many=True, read_only=True)
    member_count = serializers.SerializerMethodField()
    task_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ['id', 'name', 'description', 'owner', 'memberships', 'columns',
                  'background_type', 'background_color', 'background_image',
                  'member_count', 'task_count', 'created_at', 'updated_at']
        read_only_fields = ['owner', 'created_at', 'updated_at']

    def get_member_count(self, obj):
        return obj.memberships.count()

    def get_task_count(self, obj):
        return obj.tasks.count() if hasattr(obj, 'tasks') else 0


class ProjectCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = ['id', 'name', 'description']

    def create(self, validated_data):
        user = self.context['request'].user
        project = Project.objects.create(owner=user, **validated_data)
        Membership.objects.create(project=project, user=user, role='owner')

        # Create default Kanban columns
        default_columns = [
            {'name': 'To Do', 'color': '#6366f1', 'position': 0, 'is_default': True},
            {'name': 'In Progress', 'color': '#f59e0b', 'position': 1, 'is_default': False},
            {'name': 'Done', 'color': '#10b981', 'position': 2, 'is_default': False},
        ]
        for col in default_columns:
            Column.objects.create(project=project, **col)

        return project


class InvitationSerializer(serializers.ModelSerializer):
    inviter = UserSerializer(read_only=True)
    invited_user = UserSerializer(read_only=True)
    project_name = serializers.CharField(source='project.name', read_only=True)

    class Meta:
        model = Invitation
        fields = [
            'id', 'project', 'project_name', 'inviter', 'email',
            'invited_user', 'token', 'role', 'status',
            'created_at', 'responded_at',
        ]
        read_only_fields = [
            'project', 'inviter', 'invited_user', 'token',
            'status', 'created_at', 'responded_at',
        ]

