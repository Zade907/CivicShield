from django.contrib.auth.models import AbstractUser
from django.db import models


class CustomUser(AbstractUser):
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    role = models.CharField(max_length=20)
    class Role(models.TextChoices):
        REPORTER = "reporter", "Anonymous reporter"
        OFFICIAL = "official", "Government official"
        ADMINISTRATOR = "administrator", "Administrator"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.REPORTER, editable=False)
    class Meta:
        db_table = "users"