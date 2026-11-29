from django.db.models import Prefetch
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Car, Configuration, Order
from .pricing import calculate
from .serializers import (
    CarDetailSerializer,
    CarListSerializer,
    ConfigurationCreateSerializer,
    ConfigurationSerializer,
    OrderSerializer,
    PriceSerializer,
    SelectionSerializer,
)


class HealthView(APIView):
    @extend_schema(responses={200: dict})
    def get(self, request):
        return Response({"status": "ok"})


class CarListView(generics.ListAPIView):
    serializer_class = CarListSerializer
    pagination_class = None

    def get_queryset(self):
        return Car.objects.filter(is_active=True).prefetch_related("colors")


class CarDetailView(generics.RetrieveAPIView):
    serializer_class = CarDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return Car.objects.filter(is_active=True).prefetch_related("colors", "wheels", "interiors", "options")


class CompareView(APIView):
    @extend_schema(
        parameters=[OpenApiParameter("cars", str, description="Слаги через запятую (2–3 шт.)")],
        responses=CarDetailSerializer(many=True),
    )
    def get(self, request):
        slugs = [s.strip() for s in request.query_params.get("cars", "").split(",") if s.strip()]
        slugs = list(dict.fromkeys(slugs))
        if not 2 <= len(slugs) <= 3:
            raise ValidationError({"cars": "Выберите от 2 до 3 автомобилей."})
        cars = {
            c.slug: c
            for c in Car.objects.filter(slug__in=slugs, is_active=True).prefetch_related(
                "colors", "wheels", "interiors", "options"
            )
        }
        missing = [s for s in slugs if s not in cars]
        if missing:
            raise ValidationError({"cars": f"Не найдены: {', '.join(missing)}"})
        return Response(CarDetailSerializer([cars[s] for s in slugs], many=True).data)


class PriceView(APIView):
    @extend_schema(request=SelectionSerializer, responses=PriceSerializer)
    def post(self, request):
        ser = SelectionSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        return Response(PriceSerializer(calculate(**ser.validated_data["resolved"])).data)


class ConfigurationCreateView(APIView):
    @extend_schema(request=ConfigurationCreateSerializer, responses={201: ConfigurationSerializer})
    def post(self, request):
        ser = ConfigurationCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        config = ser.save()
        return Response(ConfigurationSerializer(config).data, status=status.HTTP_201_CREATED)


class ConfigurationDetailView(generics.RetrieveAPIView):
    serializer_class = ConfigurationSerializer
    lookup_field = "code"
    queryset = Configuration.objects.select_related("car", "color", "wheel", "interior").prefetch_related(
        Prefetch("options")
    )


class OrderCreateView(generics.CreateAPIView):
    serializer_class = OrderSerializer
    queryset = Order.objects.all()


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    lookup_field = "number"
    queryset = Order.objects.select_related("configuration__car")
