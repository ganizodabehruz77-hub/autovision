from django.urls import path

from . import views

urlpatterns = [
    path("health/", views.HealthView.as_view(), name="health"),
    path("cars/", views.CarListView.as_view(), name="car-list"),
    path("cars/<slug:slug>/", views.CarDetailView.as_view(), name="car-detail"),
    path("compare/", views.CompareView.as_view(), name="compare"),
    path("price/", views.PriceView.as_view(), name="price"),
    path("configurations/", views.ConfigurationCreateView.as_view(), name="configuration-create"),
    path("configurations/<str:code>/", views.ConfigurationDetailView.as_view(), name="configuration-detail"),
    path("orders/", views.OrderCreateView.as_view(), name="order-create"),
    path("orders/<str:number>/", views.OrderDetailView.as_view(), name="order-detail"),
]
