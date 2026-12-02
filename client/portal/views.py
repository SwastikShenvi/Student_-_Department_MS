
# Create your views here.

from django.shortcuts import render


def dashboard(request):
    return render(request, "portal/dashboard.html", {"active_page": "dashboard"})


def department_list(request):
    return render(request, "portal/department_list.html", {"active_page": "departments"})


def department_form(request, pk=None):
    """
    pk is None on /departments/add/ (create mode) and an integer on
    /departments/<pk>/edit/ (edit mode) — department_form.js branches on
    its presence to decide POST vs PATCH.
    """
    return render(
        request, "portal/department_form.html",
        {"active_page": "departments", "department_id": pk},
    )


def student_list(request):
    return render(request, "portal/student_list.html", {"active_page": "students"})


def student_form(request, pk=None):
    """
    Same add/edit split as department_form — this one template covers both
    Screen 5 (Student registration) and Screen 6 (Student profile/edit).
    """
    return render(
        request, "portal/student_form.html",
        {"active_page": "students", "student_id": pk},
    )