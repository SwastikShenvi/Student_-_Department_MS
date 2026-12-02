
from django.contrib import admin

from .models import Student


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = (
        "roll_number", "first_name", "last_name", "department",
        "student_status", "course_name", "percentage",
    )
    list_filter = ("student_status", "gender", "department")
    search_fields = ("roll_number", "first_name", "last_name", "email")
    autocomplete_fields = ("department",)  # works because DepartmentAdmin defines search_fields
