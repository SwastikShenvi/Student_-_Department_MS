
from django.utils import timezone
from rest_framework import serializers

from .models import Department, contact_number_validator


class DepartmentSerializer(serializers.ModelSerializer):


    student_count = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Department
        fields = [
            "id", "department_name", "department_code", "description",
            "hod_name", "email", "contact_number", "established_date",
            "is_active", "student_count", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_student_count(self, obj):
        related = getattr(obj, "students", None)
        return related.count() if related is not None else 0

    def validate_department_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Department name cannot be blank.")
        return value

    def validate_department_code(self, value):
        
        value = value.strip().upper()
        if not value:
            raise serializers.ValidationError("Department code cannot be blank.")
        return value

    def validate_hod_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("HOD name cannot be blank.")
        return value

    def validate_email(self, value):
        return value.strip().lower()

    def validate_contact_number(self, value):
        contact_number_validator(value)  # DRF converts Django's ValidationError to field JSON
        return value

    def validate_established_date(self, value):
        if value > timezone.now().date():
            raise serializers.ValidationError("Established date cannot be in the future.")
        return value