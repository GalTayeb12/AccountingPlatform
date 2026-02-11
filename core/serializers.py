from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import AccountantProfile, BusinessProfile

User = get_user_model()


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)
    role = serializers.ChoiceField(choices=User.Role.choices)

    # Business fields
    business_name = serializers.CharField(required=False, allow_blank=True)

    # Accountant fields
    firm_name = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        role = attrs.get("role")
        if role == User.Role.BUSINESS and not attrs.get("business_name"):
            raise serializers.ValidationError({"business_name": "business_name is required for BUSINESS role"})
        return attrs

    def create(self, validated_data):
        username = validated_data["username"]
        password = validated_data["password"]
        role = validated_data["role"]

        user = User.objects.create_user(username=username, password=password, role=role)

        if role == User.Role.ACCOUNTANT:
            AccountantProfile.objects.create(user=user, firm_name=validated_data.get("firm_name", ""))
        else:
            BusinessProfile.objects.create(user=user, business_name=validated_data["business_name"])

        return user


class MeSerializer(serializers.ModelSerializer):
    business_name = serializers.SerializerMethodField()
    firm_name = serializers.SerializerMethodField()
    accountant_id = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "role", "business_name", "firm_name", "accountant_id"]

    def get_business_name(self, obj):
        if hasattr(obj, "business_profile"):
            return obj.business_profile.business_name
        return None

    def get_firm_name(self, obj):
        if hasattr(obj, "accountant_profile"):
            return obj.accountant_profile.firm_name
        return None

    def get_accountant_id(self, obj):
        if hasattr(obj, "business_profile") and obj.business_profile.accountant:
            return obj.business_profile.accountant.id
        return None


class AccountantClientSerializer(serializers.Serializer):
    business_id = serializers.IntegerField()
    business_name = serializers.CharField()
    status = serializers.CharField()
    unmatched_transactions = serializers.IntegerField()
    missing_documents = serializers.IntegerField()

class TransactionSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    date = serializers.DateField()
    description = serializers.CharField()
    amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    match_status = serializers.CharField()   # ✅ להוסיף את זה
