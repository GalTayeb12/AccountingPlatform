import csv
import io
from datetime import datetime
from .models import BankStatementUpload, Transaction
from .serializers import TransactionSerializer
from .models import AccountantProfile
from django.utils import timezone
from .models import LinkRequest
from django.db.models import Count, Q


from django.shortcuts import render
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import AccountantProfile, BusinessProfile
from .serializers import RegisterSerializer, MeSerializer, AccountantClientSerializer

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status as http_status

User = get_user_model()


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    return Response({"message": "registered", "user_id": user.id}, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(MeSerializer(request.user).data)


def _require_role(user, role: str):
    if user.role != role:
        return Response({"detail": "forbidden: wrong role"}, status=status.HTTP_403_FORBIDDEN)
    return None


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def business_dashboard(request):
    forbidden = _require_role(request.user, User.Role.BUSINESS)
    if forbidden:
        return forbidden

    # Dummy numbers for MVP UI skeleton
    data = {
        "month": "2026-02",
        "status": "YELLOW",  # GREEN / YELLOW / RED
        "missing_documents": 5,
        "unmatched_transactions": 2,
        "flagged": 1,
    }
    return Response(data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def accountant_dashboard(request):
    forbidden = _require_role(request.user, User.Role.ACCOUNTANT)
    if forbidden:
        return forbidden

    acc = request.user.accountant_profile

    # כל העסקים המקושרים לרו"ח
    businesses = acc.clients.select_related("user").all()

    # ספירה מרוכזת של טרנזקציות לפי סטטוס לכל עסק
    agg = (
        Transaction.objects
        .filter(business__in=businesses)
        .values("business_id")
        .annotate(
            unmatched=Count("id", filter=Q(match_status="UNMATCHED")),
            flagged=Count("id", filter=Q(match_status="FLAGGED")),
            matched=Count("id", filter=Q(match_status="MATCHED")),
        )
    )

    by_business = {row["business_id"]: row for row in agg}

    clients = []
    for bp in businesses:
        row = by_business.get(bp.id, {"unmatched": 0, "flagged": 0, "matched": 0})

        unmatched = int(row.get("unmatched", 0) or 0)
        flagged = int(row.get("flagged", 0) or 0)

        # כרגע אין מודל מסמכים → נשאיר 0 (או תשאיר placeholder אם חייב)
        missing_docs = 0

        # סטטוס אמיתי לפי כללים פשוטים
        if missing_docs > 0 or flagged > 0 or unmatched >= 4:
            status = "RED"
        elif unmatched > 0:
            status = "YELLOW"
        else:
            status = "GREEN"

        clients.append({
            "business_id": bp.id,
            "business_name": bp.business_name,
            "status": status,
            "unmatched_transactions": unmatched,
            "missing_documents": missing_docs,
            "flagged": flagged,
        })

    return Response({
        "firm_name": acc.firm_name,
        "clients": clients
    })



@api_view(["POST"])
@permission_classes([IsAuthenticated])
def link_business_to_accountant(request):
    """
    Business sends accountant_user_id to link itself to that accountant.
    Later we can replace it with invite code flow.
    """
    forbidden = _require_role(request.user, User.Role.BUSINESS)
    if forbidden:
        return forbidden

    accountant_user_id = request.data.get("accountant_user_id")
    if not accountant_user_id:
        return Response({"detail": "accountant_user_id is required"}, status=400)

    try:
        accountant_user = User.objects.get(id=accountant_user_id, role=User.Role.ACCOUNTANT)
        acc_profile = accountant_user.accountant_profile
    except User.DoesNotExist:
        return Response({"detail": "accountant not found"}, status=404)
    except AccountantProfile.DoesNotExist:
        return Response({"detail": "accountant profile missing"}, status=400)

    bp = request.user.business_profile
    bp.accountant = acc_profile
    bp.save(update_fields=["accountant"])

    return Response({"message": "linked", "accountant_user_id": accountant_user_id})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def upload_bank_csv(request):
    forbidden = _require_role(request.user, User.Role.BUSINESS)
    if forbidden:
        return forbidden

    if "file" not in request.FILES:
        return Response({"detail": "file is required (multipart/form-data)"}, status=400)

    f = request.FILES["file"]
    content = f.read().decode("utf-8", errors="ignore")

    bp = request.user.business_profile
    upload = BankStatementUpload.objects.create(
        business=bp,
        original_filename=f.name,
    )

    # Expected CSV columns (MVP):
    # date,description,amount
    # Example date format: 2026-02-01
    reader = csv.DictReader(io.StringIO(content))
    print("CSV headers:", reader.fieldnames)

    created = 0
    errors = 0

    for row in reader:
        try:
            date_str = (row.get("date") or "").strip()
            desc = (row.get("description") or "").strip()
            amount_str = (row.get("amount") or "").strip()

            if not date_str or not desc or not amount_str:
                errors += 1
                continue

            # parse date
            # accept YYYY-MM-DD or DD/MM/YYYY
            if "-" in date_str:
                d = datetime.strptime(date_str, "%Y-%m-%d").date()
            else:
                d = datetime.strptime(date_str, "%d/%m/%Y").date()

            amt = float(amount_str.replace(",", ""))

            Transaction.objects.create(
                business=bp,
                upload=upload,
                date=d,
                description=desc[:500],
                amount=amt,
            )
            created += 1
        except Exception:
            errors += 1

    return Response({
        "message": "uploaded",
        "upload_id": upload.id,
        "created": created,
        "errors": errors
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_transactions(request):
    forbidden = _require_role(request.user, User.Role.BUSINESS)
    if forbidden:
        return forbidden

    bp = request.user.business_profile
    qs = Transaction.objects.filter(business=bp).order_by("-date", "-id")[:200]
    data = [
        {
            "id": t.id,
            "date": t.date,
            "description": t.description,
            "amount": t.amount,
            "match_status": t.match_status,
        }
        for t in qs
    ]

    return Response(TransactionSerializer(data, many=True).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def set_transaction_status(request, txn_id):
    forbidden = _require_role(request.user, User.Role.BUSINESS)
    if forbidden:
        return forbidden

    bp = request.user.business_profile
    try:
        t = Transaction.objects.get(id=txn_id, business=bp)
    except Transaction.DoesNotExist:
        return Response({"detail": "Not found"}, status=http_status.HTTP_404_NOT_FOUND)

    new_status = request.data.get("match_status")
    allowed = {c[0] for c in Transaction.MatchStatus.choices}
    if new_status not in allowed:
        return Response({"detail": "Invalid status"}, status=http_status.HTTP_400_BAD_REQUEST)

    t.match_status = new_status
    t.save(update_fields=["match_status"])
    return Response({"id": t.id, "match_status": t.match_status})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_accountant_transactions(request):
    forbidden = _require_role(request.user, User.Role.ACCOUNTANT)
    if forbidden:
        return forbidden

    acc = request.user.accountant_profile

    # optional filters
    status_filter = request.query_params.get("status")  # UNMATCHED / FLAGGED / MATCHED / ALL
    q = (request.query_params.get("q") or "").strip().lower()
    business_id = request.query_params.get("business_id")

    qs = Transaction.objects.filter(business__accountant=acc).select_related("business").order_by("-date", "-id")

    if business_id:
        qs = qs.filter(business_id=business_id)

    if status_filter and status_filter != "ALL":
        qs = qs.filter(match_status=status_filter)

    if q:
        qs = qs.filter(description__icontains=q)

    qs = qs[:300]  # MVP limit

    data = []
    for t in qs:
        data.append({
            "id": t.id,
            "business_id": t.business_id,
            "business_name": t.business.business_name,
            "date": t.date,
            "description": t.description,
            "amount": t.amount,
            "match_status": t.match_status,
        })

    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def accountant_set_transaction_status(request, txn_id):
    forbidden = _require_role(request.user, User.Role.ACCOUNTANT)
    if forbidden:
        return forbidden

    acc = request.user.accountant_profile

    try:
        t = Transaction.objects.select_related("business").get(id=txn_id, business__accountant=acc)
    except Transaction.DoesNotExist:
        return Response({"detail": "Not found"}, status=http_status.HTTP_404_NOT_FOUND)

    new_status = request.data.get("match_status")
    allowed = {c[0] for c in Transaction.MatchStatus.choices}
    if new_status not in allowed:
        return Response({"detail": "Invalid status"}, status=http_status.HTTP_400_BAD_REQUEST)

    t.match_status = new_status
    t.save(update_fields=["match_status"])

    return Response({
        "id": t.id,
        "match_status": t.match_status,
        "business_id": t.business_id,
        "business_name": t.business.business_name
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_accountants(request):
    forbidden = _require_role(request.user, User.Role.BUSINESS)
    if forbidden:
        return forbidden

    qs = AccountantProfile.objects.select_related("user").all().order_by("firm_name")[:200]
    data = []
    for a in qs:
        data.append({
            "accountant_user_id": a.user.id,
            "firm_name": a.firm_name,
            "username": a.user.username,
        })
    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_link_request(request):
    forbidden = _require_role(request.user, User.Role.BUSINESS)
    if forbidden:
        return forbidden

    accountant_user_id = request.data.get("accountant_user_id")
    if not accountant_user_id:
        return Response({"detail": "accountant_user_id is required"}, status=400)

    bp = request.user.business_profile

    try:
        accountant_user = User.objects.get(id=accountant_user_id, role=User.Role.ACCOUNTANT)
        acc_profile = accountant_user.accountant_profile
    except User.DoesNotExist:
        return Response({"detail": "accountant not found"}, status=404)
    except AccountantProfile.DoesNotExist:
        return Response({"detail": "accountant profile missing"}, status=400)

    # אם כבר מחובר לרו"ח הזה – אין צורך
    if bp.accountant_id == acc_profile.id:
        return Response({"detail": "already linked"}, status=400)

    # אם יש בקשה פתוחה – נחזיר אותה במקום ליצור עוד אחת
    existing = LinkRequest.objects.filter(business=bp, accountant=acc_profile, status=LinkRequest.Status.PENDING).first()
    if existing:
        return Response({"message": "already pending", "request_id": existing.id})

    req = LinkRequest.objects.create(business=bp, accountant=acc_profile, status=LinkRequest.Status.PENDING)
    return Response({"message": "request sent", "request_id": req.id}, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def accountant_link_requests(request):
    forbidden = _require_role(request.user, User.Role.ACCOUNTANT)
    if forbidden:
        return forbidden

    acc = request.user.accountant_profile
    qs = LinkRequest.objects.filter(accountant=acc, status=LinkRequest.Status.PENDING).select_related("business").order_by("-created_at")

    data = []
    for r in qs:
        data.append({
            "request_id": r.id,
            "business_id": r.business_id,
            "business_name": r.business.business_name,
            "created_at": r.created_at,
        })
    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def approve_link_request(request, req_id):
    forbidden = _require_role(request.user, User.Role.ACCOUNTANT)
    if forbidden:
        return forbidden

    acc = request.user.accountant_profile

    try:
        r = LinkRequest.objects.select_related("business").get(id=req_id, accountant=acc, status=LinkRequest.Status.PENDING)
    except LinkRequest.DoesNotExist:
        return Response({"detail": "Not found"}, status=404)

    bp = r.business
    bp.accountant = acc
    bp.save(update_fields=["accountant"])

    r.status = LinkRequest.Status.APPROVED
    r.decided_at = timezone.now()
    r.save(update_fields=["status", "decided_at"])

    return Response({"message": "approved", "business_id": bp.id})

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reject_link_request(request, req_id):
    forbidden = _require_role(request.user, User.Role.ACCOUNTANT)
    if forbidden:
        return forbidden

    acc = request.user.accountant_profile

    try:
        r = LinkRequest.objects.get(id=req_id, accountant=acc, status=LinkRequest.Status.PENDING)
    except LinkRequest.DoesNotExist:
        return Response({"detail": "Not found"}, status=404)

    r.status = LinkRequest.Status.REJECTED
    r.decided_at = timezone.now()
    r.save(update_fields=["status", "decided_at"])

    return Response({"message": "rejected"})

# Create your views here.
