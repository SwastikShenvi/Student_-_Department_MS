from django.shortcuts import render


from django.db.models import ProtectedError
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.response import Response

from .models import Department
from .serializers import DepartmentSerializer


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    filter_backends = [SearchFilter]
    search_fields = ["department_name", "department_code"]  # GET ?search=...

    def get_queryset(self):
        
        queryset = super().get_queryset()
        is_active_param = self.request.query_params.get("is_active")
        if is_active_param is not None:
            truthy = is_active_param.strip().lower() in ("true", "1", "yes")
            queryset = queryset.filter(is_active=truthy)
        return queryset

    def destroy(self, request, *args, **kwargs):
       
        department = self.get_object()
        linked_students = getattr(department, "students", None)
        if linked_students is not None and linked_students.exists():
            return Response(
                {
                    "detail": (
                        f"Cannot delete '{department.department_name}': "
                        f"{linked_students.count()} student(s) are still linked to it."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "Cannot delete this department because students are linked to it."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=True, methods=["get"], url_path="students")
    def students(self, request, pk=None):
       
        department = self.get_object()
        try:
            from students.serializers import StudentSerializer
        except ImportError:
            return Response(
                {"detail": "Students app is not installed yet."},
                status=status.HTTP_501_NOT_IMPLEMENTED,
            )
        serializer = StudentSerializer(department.students.all(), many=True)
        return Response(serializer.data)