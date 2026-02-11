from django.db import models
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db import models
from django.conf import settings

class LinkRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING"
        APPROVED = "APPROVED"
        REJECTED = "REJECTED"

    business = models.ForeignKey("BusinessProfile", on_delete=models.CASCADE, related_name="link_requests")
    accountant = models.ForeignKey("AccountantProfile", on_delete=models.CASCADE, related_name="incoming_link_requests")
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.PENDING)

    created_at = models.DateTimeField(auto_now_add=True)
    decided_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("business", "accountant", "status")  # מונע ספאם של PENDING כפולים


class User(AbstractUser):
    class Role(models.TextChoices):
        BUSINESS = "BUSINESS", "Business"
        ACCOUNTANT = "ACCOUNTANT", "Accountant"

    role = models.CharField(max_length=20, choices=Role.choices)


class AccountantProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="accountant_profile")
    firm_name = models.CharField(max_length=120, blank=True)

    def __str__(self):
        return f"AccountantProfile({self.user.username})"


class BusinessProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="business_profile")
    business_name = models.CharField(max_length=120)
    accountant = models.ForeignKey(
        AccountantProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name="clients"
    )

    def __str__(self):
        return f"BusinessProfile({self.business_name})"


class BankStatementUpload(models.Model):
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="bank_uploads")
    original_filename = models.CharField(max_length=255)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"BankUpload({self.business.business_name}, {self.original_filename})"


class Transaction(models.Model):
    class MatchStatus(models.TextChoices):
        UNMATCHED = "UNMATCHED", "Unmatched"
        MATCHED = "MATCHED", "Matched"
        FLAGGED = "FLAGGED", "Flagged"

    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="transactions")
    upload = models.ForeignKey(
        BankStatementUpload,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="transactions"
    )

    date = models.DateField()
    description = models.CharField(max_length=500)
    amount = models.DecimalField(max_digits=12, decimal_places=2)

    match_status = models.CharField(
        max_length=20,
        choices=MatchStatus.choices,
        default=MatchStatus.UNMATCHED
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Txn({self.business.business_name}, {self.date}, {self.amount}, {self.match_status})"

# Create your models here.
