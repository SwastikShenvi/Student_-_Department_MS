from django.shortcuts import render

# Create your views here.

from django_filters.rest_framework import DjangoFilterBackend, FilterSet, ChoiceFilter
from rest_framework import viewsets
from rest_framework.filters import SearchFilter

from .models import Student
from .serializers import StudentSerializer


class StudentFilter(FilterSet):
    # The spec's query param is "?status=", but the model field is
    # student_status — map the public name to the real column here.
    status = ChoiceFilter(field_name="student_status", choices=Student.Status.choices)

    class Meta:
        model = Student
        fields = ["department"]  # auto-generates the exact-match ?department=1 filter


class StudentViewSet(viewsets.ModelViewSet):
    queryset = Student.objects.select_related("department").all()
    serializer_class = StudentSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_class = StudentFilter
    search_fields = ["first_name", "last_name", "roll_number"]  # ?search=...
