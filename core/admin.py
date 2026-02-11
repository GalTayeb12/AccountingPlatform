from django.contrib import admin
from django.contrib import admin
from .models import Transaction, LinkRequest, AccountantProfile, BusinessProfile

admin.site.register(Transaction)
admin.site.register(LinkRequest)
admin.site.register(AccountantProfile)
admin.site.register(BusinessProfile)

# Register your models here.
