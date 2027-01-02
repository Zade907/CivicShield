from django.contrib.auth import login, logout
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.core.exceptions import PermissionDenied
from django.shortcuts import redirect, render
from django.views.decorators.http import require_http_methods

from .models import CustomUser

class AccountForm(UserCreationForm):
    class Meta(UserCreationForm.Meta):
        model = CustomUser
        fields = ("username",)


@never_cache
@require_http_methods(["GET", "POST"])
def session(request):
    if request.method == "POST":
        action = request.POST.get("action")
        if action == "logout":
            logout(request)
        elif action == "login":
            form = AuthenticationForm(request, data=request.POST)
            if not form.is_valid():
                return JsonResponse({"error": "Incorrect username or password."}, status=400)
            login(request, form.get_user())
        elif action == "signup":
            form = AccountForm(request.POST)
            if not form.is_valid():
                errors = [message for messages in form.errors.values() for message in messages]
                return JsonResponse({"error": " ".join(errors)}, status=400)
            account = form.save(commit=False)
            account.role = CustomUser.Role.REPORTER
            account.save()
            login(request, account)
        else:
            return JsonResponse({"error": "Unknown account action."}, status=400)
    return JsonResponse({
        "username": request.user.get_username() if request.user.is_authenticated else None,
        "csrf": get_token(request),
    })

@require_http_methods(["GET", "POST"])
def create_account(request, *, official=False):
    if official:
        user = request.user
        if not user.is_authenticated or not user.is_active:
            raise PermissionDenied
        
        if not (user.is_superuser or user.role == CustomUser.Role.ADMINISTRATOR):
            raise PermissionDenied

    form = AccountForm(request.POST if request.method == "POST" else None)

    if request.method == "POST" and form.is_valid():
        account = form.save(commit=False)
        if official:
            account.role = CustomUser.Role.OFFICIAL
        else:
            account.role = CustomUser.Role.REPORTER
        account.save()
        return redirect(f"{request.path}?created=1")
        
    return render(request, "base/account_form.html",{
            "form": form,
            "official": official,
            "created": request.GET.get("created") == "1",
        })
