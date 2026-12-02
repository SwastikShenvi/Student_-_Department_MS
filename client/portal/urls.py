
from django.urls import path
from . import views

app_name = "portal"

urlpatterns = [
    path("", views.dashboard, name="dashboard"),
    path("departments/", views.department_list, name="department_list"),
    path("departments/add/", views.department_form, name="department_add"),
    path("departments/<int:pk>/edit/", views.department_form, name="department_edit"),
    path("students/", views.student_list, name="student_list"),
    path("students/add/", views.student_form, name="student_add"),
    path("students/<int:pk>/edit/", views.student_form, name="student_edit"),
]