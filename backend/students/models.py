
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.utils import timezone

#: Exactly 10 digits. Kept as its own copy (rather than importing
#: departments.models.contact_number_validator) so the two apps stay fully
#: decoupled — neither needs the other to import, only the FK below does.
phone_number_validator = RegexValidator(
    regex=r"^\d{10}$",
    message="Phone number must be exactly 10 digits.",
)

MIN_ADMISSION_AGE_YEARS = 16


def calculate_age(born, as_of=None):
    """
    Whole years between `born` and `as_of` (defaults to today) — the
    standard birthday-aware trick, no extra date-math package needed.
    """
    as_of = as_of or timezone.now().date()
    return as_of.year - born.year - ((as_of.month, as_of.day) < (born.month, born.day))


class Student(models.Model):
    class Gender(models.TextChoices):
        MALE = "Male", "Male"
        FEMALE = "Female", "Female"
        OTHER = "Other", "Other"

    class Status(models.TextChoices):
        ACTIVE = "Active", "Active"
        INACTIVE = "Inactive", "Inactive"
        GRADUATED = "Graduated", "Graduated"

    roll_number = models.CharField(max_length=20, unique=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=10, validators=[phone_number_validator])
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=10, choices=Gender.choices)
    address = models.TextField()
    admission_date = models.DateField()
    course_name = models.CharField(max_length=100)
    percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0")), MaxValueValidator(Decimal("100"))],
    )
    # Spec marks every other choice field "Required:" explicitly but doesn't
    # for this one — read as intentional, so a new admission defaults to
    # Active unless told otherwise (still overridable on create).
    student_status = models.CharField(max_length=10, choices=Status.choices, default=Status.ACTIVE)
    # String reference "departments.Department" instead of importing the
    # class — avoids a hard import between the two apps, Django resolves it
    # lazily once both apps are loaded.
    department = models.ForeignKey(
        "departments.Department",
        on_delete=models.PROTECT,
        related_name="students",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["roll_number"]
        verbose_name = "Student"
        verbose_name_plural = "Students"
        constraints = [
            # Belt-and-suspenders: MySQL (8.0.16+) enforces this at the
            # column level too, on top of the serializer/model checks below.
            models.CheckConstraint(
                check=models.Q(percentage__gte=0) & models.Q(percentage__lte=100),
                name="%(app_label)s_%(class)s_percentage_range",
            ),
        ]

    def __str__(self):
        return f"{self.roll_number} - {self.first_name} {self.last_name}"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip()

    def clean(self):
        """
        Same pattern as Department.clean(): trims whitespace and rejects
        future/too-young dates. This runs automatically from Django
        admin/full_clean(); the DRF serializer re-does the same checks so
        every API call gets them too, as proper field-specific 400 JSON.
        """
        super().clean()
        if self.first_name:
            self.first_name = self.first_name.strip()
        if self.last_name:
            self.last_name = self.last_name.strip()
        if self.roll_number:
            self.roll_number = self.roll_number.strip()

        today = timezone.now().date()
        if self.date_of_birth:
            if self.date_of_birth > today:
                raise ValidationError({"date_of_birth": "Date of birth cannot be in the future."})
            if calculate_age(self.date_of_birth, today) < MIN_ADMISSION_AGE_YEARS:
                raise ValidationError(
                    {"date_of_birth": f"Student must be at least {MIN_ADMISSION_AGE_YEARS} years old."}
                )
        if self.admission_date and self.admission_date > today:
            raise ValidationError({"admission_date": "Admission date cannot be in the future."})
