from django.contrib import admin
from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from core import views

urlpatterns = [
    path("admin/", admin.site.urls),

    path("api/auth/register/", views.register),
    path("api/auth/login/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    path("api/me/", views.me),

    path("api/business/dashboard/", views.business_dashboard),
    path("api/accountant/dashboard/", views.accountant_dashboard),

    path("api/business/link-accountant/", views.link_business_to_accountant),

    path("api/business/upload-bank-csv/", views.upload_bank_csv),
    path("api/business/transactions/", views.list_transactions),
    path("api/business/transactions/<int:txn_id>/set-status/", views.set_transaction_status),

    path("api/accountant/transactions/", views.list_accountant_transactions),
    path("api/accountant/transactions/<int:txn_id>/set-status/", views.accountant_set_transaction_status),

    path("api/business/accountants/", views.list_accountants),
    path("api/business/link-requests/", views.create_link_request),

    path("api/accountant/link-requests/", views.accountant_link_requests),
    path("api/accountant/link-requests/<int:req_id>/approve/", views.approve_link_request),
    path("api/accountant/link-requests/<int:req_id>/reject/", views.reject_link_request),

]
