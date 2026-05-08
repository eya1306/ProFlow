from rest_framework import permissions


class IsProjectOwner(permissions.BasePermission):
    """Only project owner can delete the project."""
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.method == 'DELETE':
            return obj.owner == request.user
        # Allow members to update
        return obj.memberships.filter(user=request.user).exists()


class IsProjectMember(permissions.BasePermission):
    """Only project members can access."""
    def has_object_permission(self, request, view, obj):
        project = obj if hasattr(obj, 'memberships') else getattr(obj, 'project', None)
        if project is None:
            return False
        return project.memberships.filter(user=request.user).exists()
