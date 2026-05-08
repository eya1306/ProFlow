from django.contrib import admin
from .models import Task, Label, Comment

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ['title', 'project', 'column', 'priority', 'assignee', 'due_date']
    list_filter = ['column', 'priority', 'project']
    search_fields = ['title', 'description']

@admin.register(Label)
class LabelAdmin(admin.ModelAdmin):
    list_display = ['name', 'color', 'project']

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ['task', 'author', 'created_at']
