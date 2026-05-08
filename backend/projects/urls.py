from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'projects', views.ProjectViewSet, basename='project')
router.register(r'invitations', views.InvitationResponseView, basename='invitation')
router.register(r'my-invitations', views.MyInvitationsView, basename='my-invitations')
router.register(r'columns', views.ColumnViewSet, basename='column')

urlpatterns = [
    path('', include(router.urls)),
]
