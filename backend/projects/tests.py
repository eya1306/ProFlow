from django.contrib.auth.models import User
from django.core import mail
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Invitation, Membership, Project


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class InvitationApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username='owner',
            email='owner@example.com',
            password='password123',
        )
        self.project = Project.objects.create(
            name='Alpha',
            description='',
            owner=self.owner,
        )
        Membership.objects.create(project=self.project, user=self.owner, role='owner')
        self.client.force_authenticate(self.owner)

    def test_cannot_create_duplicate_pending_invitation(self):
        Invitation.objects.create(
            project=self.project,
            inviter=self.owner,
            email='invitee@example.com',
            role='member',
        )

        response = self.client.post(
            f'/api/projects/{self.project.id}/invitations/',
            {'email': 'invitee@example.com', 'role': 'member'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data['detail'], 'An invitation is already pending for this email.')
        self.assertEqual(Invitation.objects.count(), 1)

    def test_reinviting_responded_email_reuses_existing_invitation(self):
        invitation = Invitation.objects.create(
            project=self.project,
            inviter=self.owner,
            email='invitee@example.com',
            role='member',
            status='rejected',
        )
        old_token = invitation.token
        invitation.responded_at = invitation.created_at
        invitation.save(update_fields=['responded_at'])

        response = self.client.post(
            f'/api/projects/{self.project.id}/invitations/',
            {'email': 'INVITEE@example.com', 'role': 'admin'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        invitation.refresh_from_db()
        self.assertEqual(Invitation.objects.count(), 1)
        self.assertEqual(invitation.status, 'pending')
        self.assertEqual(invitation.role, 'admin')
        self.assertEqual(invitation.email, 'invitee@example.com')
        self.assertIsNone(invitation.responded_at)
        self.assertNotEqual(invitation.token, old_token)
        self.assertEqual(len(mail.outbox), 1)
