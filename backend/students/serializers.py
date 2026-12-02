
from django.utils import timezone
from rest_framework import serializers

from .models import MIN_ADMISSION_AGE_YEARS, Student, calculate_age, phone_number_validator


class StudentSerializer(serializers.ModelSerializer):
    """
    department stays a plain writable PK field (what the client POSTs/PATCHes);
    department_name/department_code/full_name are read-only conveniences so
    list/profile screens don't need a second API call just to show them.
    """

    department_name = serializers.CharField(source="department.department_name", read_only=True)
    department_code = serializers.CharField(source="department.department_code", read_only=True)

    class Meta:
        model = Student
        fields = [
            "id", "roll_number", "first_name", "last_name", "full_name", "email",
            "phone_number", "date_of_birth", "gender", "address", "admission_date",
            "course_name", "percentage", "student_status", "department",
            "department_name", "department_code", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_roll_number(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Roll number cannot be blank.")
        return value

    def validate_first_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("First name cannot be blank.")
        return value

    def validate_last_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Last name cannot be blank.")
        return value

    def validate_email(self, value):
        return value.strip().lower()

    def validate_phone_number(self, value):
        phone_number_validator(value)  # DRF converts Django's ValidationError to field JSON
        return value

    def validate_address(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Address cannot be blank.")
        return value

    def validate_course_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Course name cannot be blank.")
        return value

    def validate_date_of_birth(self, value):
        today = timezone.now().date()
        if value > today:
            raise serializers.ValidationError("Date of birth cannot be in the future.")
        if calculate_age(value, today) < MIN_ADMISSION_AGE_YEARS:
            raise serializers.ValidationError(f"Student must be at least {MIN_ADMISSION_AGE_YEARS} years old.")
        return value

    def validate_admission_date(self, value):
        if value > timezone.now().date():
            raise serializers.ValidationError("Admission date cannot be in the future.")
        return value

    def validate_percentage(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("Percentage must be between 0 and 100.")
        return value

    def validate_department(self, value):
        """
        "Existing" department comes free — DRF's PrimaryKeyRelatedField
        already 404s/400s an id that doesn't exist. On top of that: a *new*
        assignment — either a brand-new student (self.instance is None) or
        an existing student being pointed at a different department (a
        transfer) — must target an active department. Leaving an existing
        student's department untouched is always allowed, even if that
        department has since been deactivated (see the model's docstring).
        """
        is_new_assignment = self.instance is None or self.instance.department_id != value.id
        if is_new_assignment and not value.is_active:
            raise serializers.ValidationError(
                f"'{value.department_name}' is not active. Choose an active department for admission/transfer."
            )
        return value