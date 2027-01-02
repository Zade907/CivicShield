from django.urls import path, reverse_lazy
from django.contrib.auth.views import LoginView

from .accounts import create_account, session
from .views import create_grievances

urlpatterns = [
    path("session/", session),
    path("grievances/", create_grievances),
    path(
        "login/",
        LoginView.as_view(
            template_name="base/account_form.html",
            extra_context={"login_mode": True},
            next_page=reverse_lazy("login"),
        ),
        name = "login",
    ),
    path("signup/", create_account, name="reporter-signup"),
    path(
        "officials/create/",
        create_account,
        {"official": True},
        name="create-official",
    ),
]

