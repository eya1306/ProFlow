from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone
import uuid
from .models import Project, Membership, Invitation, Column
from .serializers import (
    ProjectSerializer, ProjectCreateSerializer,
    MembershipSerializer, InvitationSerializer, ColumnSerializer
)
from .permissions import IsProjectOwner
from notifications.models import Notification


class ProjectViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsProjectOwner]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_at', 'updated_at']

    def get_serializer_class(self):
        if self.action == 'create':
            return ProjectCreateSerializer
        return ProjectSerializer

    def get_queryset(self):
        user = self.request.user
        return Project.objects.filter(
            Q(owner=user) | Q(memberships__user=user)
        ).distinct().prefetch_related('memberships__user', 'tasks')

    # ── Members ──────────────────────────────────────────────
    @action(detail=True, methods=['get', 'post'], url_path='members')
    def members(self, request, pk=None):
        project = self.get_object()
        if request.method == 'GET':
            memberships = project.memberships.all()
            serializer = MembershipSerializer(memberships, many=True)
            return Response(serializer.data)
        elif request.method == 'POST':
            if project.owner != request.user:
                return Response(
                    {'detail': 'Only project owner can add members.'},
                    status=status.HTTP_403_FORBIDDEN
                )
            serializer = MembershipSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save(project=project)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['delete'], url_path='members/(?P<member_id>[^/.]+)')
    def remove_member(self, request, pk=None, member_id=None):
        project = self.get_object()
        if project.owner != request.user:
            return Response(
                {'detail': 'Only project owner can remove members.'},
                status=status.HTTP_403_FORBIDDEN
            )
        try:
            membership = project.memberships.get(id=member_id)
            if membership.role == 'owner':
                return Response(
                    {'detail': 'Cannot remove the project owner.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            membership.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Membership.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

    # ── Invitations ──────────────────────────────────────────
    @action(detail=True, methods=['get', 'post'], url_path='invitations')
    def invitations(self, request, pk=None):
        project = self.get_object()

        if request.method == 'GET':
            invites = project.invitations.all()
            serializer = InvitationSerializer(invites, many=True)
            return Response(serializer.data)

        elif request.method == 'POST':
            if project.owner != request.user:
                return Response(
                    {'detail': 'Only project owner can invite members.'},
                    status=status.HTTP_403_FORBIDDEN,
                )

            serializer = InvitationSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            email = serializer.validated_data['email'].strip().lower()
            role = serializer.validated_data.get('role', 'member')

            # Check if already a member
            if Membership.objects.filter(project=project, user__email__iexact=email).exists():
                return Response(
                    {'detail': 'This user is already a member of the project.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Check if the email belongs to a registered user
            invited_user = User.objects.filter(email__iexact=email).first()

            try:
                with transaction.atomic():
                    existing = Invitation.objects.select_for_update().filter(
                        project=project,
                        email__iexact=email,
                    ).first()

                    if existing and existing.status == 'pending':
                        return Response(
                            {'detail': 'An invitation is already pending for this email.'},
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                    if existing:
                        existing.inviter = request.user
                        existing.email = email
                        existing.invited_user = invited_user
                        existing.role = role
                        existing.status = 'pending'
                        existing.responded_at = None
                        existing.token = uuid.uuid4()
                        existing.created_at = timezone.now()
                        existing.save(update_fields=[
                            'inviter',
                            'email',
                            'invited_user',
                            'role',
                            'status',
                            'responded_at',
                            'token',
                            'created_at',
                        ])
                        invitation = existing
                        response_status = status.HTTP_200_OK
                    else:
                        invitation = Invitation.objects.create(
                            project=project,
                            inviter=request.user,
                            email=email,
                            invited_user=invited_user,
                            role=role,
                        )
                        response_status = status.HTTP_201_CREATED
            except IntegrityError:
                return Response(
                    {'detail': 'An invitation is already pending for this email.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Send in-app notification to the invited user if they exist
            if invited_user:
                Notification.objects.create(
                    user=invited_user,
                    message=f"{request.user.get_full_name() or request.user.username} invited you to join '{project.name}'",
                    notification_type='project_invite',
                    link=f"/invite/{invitation.token}",
                )

            # Send Email
            from django.core.mail import send_mail
            from django.conf import settings
            import os

            frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
            # fallback to explicit localhost if not configured, since vite might run on 5174
            invite_link = f"{frontend_url}/invite/{invitation.token}"
            
            try:
                send_mail(
                    subject=f"Invitation to join project '{project.name}'",
                    message=f"You have been invited to join the project '{project.name}'.\n\nPlease visit the following link to accept or decline the invitation:\n{invite_link}",
                    from_email='noreply@projectmanager.local',
                    recipient_list=[email],
                    fail_silently=False,
                )
            except Exception as e:
                print(f"Failed to send email: {e}")

            return Response(
                InvitationSerializer(invitation).data,
                status=response_status,
            )

    @action(detail=True, methods=['delete'], url_path='invitations/(?P<invite_id>[^/.]+)')
    def cancel_invitation(self, request, pk=None, invite_id=None):
        project = self.get_object()
        if project.owner != request.user:
            return Response(
                {'detail': 'Only project owner can cancel invitations.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        try:
            invitation = project.invitations.get(id=invite_id, status='pending')
            invitation.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Invitation.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)


class InvitationResponseView(viewsets.ViewSet):
    """Handle accepting/rejecting invitations via token."""
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'], url_path='(?P<token>[^/.]+)')
    def get_invitation(self, request, token=None):
        try:
            invitation = Invitation.objects.select_related(
                'project', 'inviter'
            ).get(token=token)
            return Response(InvitationSerializer(invitation).data)
        except Invitation.DoesNotExist:
            return Response(
                {'detail': 'Invitation not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

    @action(detail=False, methods=['post'], url_path='(?P<token>[^/.]+)/accept')
    def accept(self, request, token=None):
        try:
            invitation = Invitation.objects.select_related(
                'project', 'inviter'
            ).get(token=token, status='pending')
        except Invitation.DoesNotExist:
            return Response(
                {'detail': 'Invitation not found or already responded.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Verify the current user's email matches (or allow any authenticated user)
        user = request.user

        # Create membership
        membership, created = Membership.objects.get_or_create(
            project=invitation.project,
            user=user,
            defaults={'role': invitation.role},
        )

        # Update invitation
        invitation.status = 'accepted'
        invitation.invited_user = user
        invitation.responded_at = timezone.now()
        invitation.save()

        # Notify inviter
        Notification.objects.create(
            user=invitation.inviter,
            message=f"{user.get_full_name() or user.username} accepted your invitation to '{invitation.project.name}'",
            notification_type='project_invite',
            link=f"/project/{invitation.project.id}",
        )

        return Response({'detail': 'Invitation accepted.', 'project_id': invitation.project.id})

    @action(detail=False, methods=['post'], url_path='(?P<token>[^/.]+)/reject')
    def reject(self, request, token=None):
        try:
            invitation = Invitation.objects.select_related(
                'project', 'inviter'
            ).get(token=token, status='pending')
        except Invitation.DoesNotExist:
            return Response(
                {'detail': 'Invitation not found or already responded.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        user = request.user
        invitation.status = 'rejected'
        invitation.invited_user = user
        invitation.responded_at = timezone.now()
        invitation.save()

        # Notify inviter
        Notification.objects.create(
            user=invitation.inviter,
            message=f"{user.get_full_name() or user.username} declined your invitation to '{invitation.project.name}'",
            notification_type='project_invite',
            link=f"/project/{invitation.project.id}",
        )

        return Response({'detail': 'Invitation rejected.'})


class MyInvitationsView(viewsets.ViewSet):
    """List pending invitations for the currently authenticated user."""
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        invitations = Invitation.objects.filter(
            email=request.user.email,
            status='pending',
        ).select_related('project', 'inviter')
        serializer = InvitationSerializer(invitations, many=True)
        return Response(serializer.data)


class ColumnViewSet(viewsets.ModelViewSet):
    serializer_class = ColumnSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Column.objects.filter(
            Q(project__owner=user) | Q(project__memberships__user=user)
        ).distinct()

    def perform_create(self, serializer):
        project = serializer.validated_data['project']
        if project.owner != self.request.user and not project.memberships.filter(user=self.request.user).exists():
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You do not have access to this project.")
        serializer.save()
