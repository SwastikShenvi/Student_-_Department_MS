from django.db import models

# Create your models here.

from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone


contact_number_validator = RegexValidator(
    regex=r"^\d{10}$",
    message="Contact number must be exactly 10 digits.",
)


class Department(models.Model):
    department_name = models.CharField(max_length=100, unique=True)
    department_code = models.CharField(max_length=10, unique=True)
    description = models.TextField(blank=True, default="")
    hod_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    contact_number = models.CharField(max_length=10, validators=[contact_number_validator])
    established_date = models.DateField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["department_name"]
        verbose_name = "Department"
        verbose_name_plural = "Departments"

    def __str__(self):
        return f"{self.department_code} — {self.department_name}"

    def clean(self):
       
        super().clean()
        if self.department_name:
            self.department_name = self.department_name.strip()
        if self.department_code:
            self.department_code = self.department_code.strip().upper()
        if self.hod_name:
            self.hod_name = self.hod_name.strip()
        if self.established_date and self.established_date > timezone.now().date():
            raise ValidationError({"established_date": "Established date cannot be in the future."})