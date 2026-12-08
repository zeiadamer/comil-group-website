from django.urls import path

from . import views

app_name = "store"

urlpatterns = [
    path("catalog/", views.catalog, name="catalog"),
    path("quotes/", views.create_quote, name="create_quote"),
    path("contact/", views.create_contact, name="create_contact"),
]
