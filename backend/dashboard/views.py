
from django.db.models import Count
from rest_framework.response import Response
from rest_framework.views import APIView

from departments.models import Department
from students.models import Student


class DashboardSummaryView(APIView):
    """
    GET /api/dashboard/summary/ — read-only. Only `get()` is defined, so
    POST/PUT/PATCH/DELETE here automatically get DRF's standard 405, with
    zero extra code.
    """

    def get(self, request):
        department_breakdown = list(
            Department.objects.annotate(student_count=Count("students"))
            .values("id", "department_name", "department_code", "is_active", "student_count")
            .order_by("department_name")
        )

        data = {
            "total_departments": Department.objects.count(),
            "total_students": Student.objects.count(),
            "active_students": Student.objects.filter(student_status=Student.Status.ACTIVE).count(),
            "inactive_students": Student.objects.filter(student_status=Student.Status.INACTIVE).count(),
            "graduated_students": Student.objects.filter(student_status=Student.Status.GRADUATED).count(),
            "department_wise_student_counts": department_breakdown,
        }
        return Response(data)
