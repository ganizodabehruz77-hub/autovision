from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import Car, Color, Configuration, Interior, Option, Order, Wheel
from .pricing import calculate, resolve_selection


class ColorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ["id", "name", "hex", "finish", "price", "is_default"]


class WheelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Wheel
        fields = ["id", "name", "size_inch", "style", "rim_hex", "price", "is_default"]


class InteriorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interior
        fields = ["id", "name", "material", "hex", "accent_hex", "price", "is_default"]


class OptionSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = Option
        fields = ["id", "code", "name", "category", "category_display", "description", "price"]


SPEC_FIELDS = [
    "power_hp",
    "acceleration",
    "top_speed",
    "range_km",
    "drivetrain",
    "engine",
    "seats",
    "length_mm",
    "width_mm",
    "height_mm",
]


class CarListSerializer(serializers.ModelSerializer):
    body_type_display = serializers.CharField(source="get_body_type_display", read_only=True)
    default_color = serializers.SerializerMethodField()

    class Meta:
        model = Car
        fields = ["id", "name", "slug", "tagline", "body_type", "body_type_display", "base_price", "default_color"] + SPEC_FIELDS

    def get_default_color(self, car) -> str:
        colors = list(car.colors.all())
        color = next((c for c in colors if c.is_default), colors[0] if colors else None)
        return color.hex if color else "#888888"


class CarDetailSerializer(CarListSerializer):
    colors = ColorSerializer(many=True, read_only=True)
    wheels = WheelSerializer(many=True, read_only=True)
    interiors = InteriorSerializer(many=True, read_only=True)
    options = OptionSerializer(many=True, read_only=True)

    class Meta(CarListSerializer.Meta):
        fields = CarListSerializer.Meta.fields + ["description", "colors", "wheels", "interiors", "options"]


class SelectionSerializer(serializers.Serializer):
    car = serializers.CharField(help_text="Слаг или id автомобиля")
    color = serializers.IntegerField(required=False, allow_null=True)
    wheel = serializers.IntegerField(required=False, allow_null=True)
    interior = serializers.IntegerField(required=False, allow_null=True)
    options = serializers.ListField(child=serializers.IntegerField(), required=False, default=list)

    def validate(self, attrs):
        car, color, wheel, interior, options = resolve_selection(
            attrs["car"], attrs.get("color"), attrs.get("wheel"), attrs.get("interior"), attrs.get("options")
        )
        attrs["resolved"] = {
            "car": car,
            "color": color,
            "wheel": wheel,
            "interior": interior,
            "options": options,
        }
        return attrs


class PriceLineSerializer(serializers.Serializer):
    label = serializers.CharField()
    kind = serializers.CharField()
    price = serializers.DecimalField(max_digits=12, decimal_places=2)


class PriceSerializer(serializers.Serializer):
    lines = PriceLineSerializer(many=True)
    total = serializers.DecimalField(max_digits=12, decimal_places=2)


class ConfigurationSerializer(serializers.ModelSerializer):
    car = CarListSerializer(read_only=True)
    color = ColorSerializer(read_only=True)
    wheel = WheelSerializer(read_only=True)
    interior = InteriorSerializer(read_only=True)
    options = OptionSerializer(many=True, read_only=True)
    price = serializers.SerializerMethodField()

    class Meta:
        model = Configuration
        fields = ["code", "car", "color", "wheel", "interior", "options", "total_price", "price", "created_at"]

    @extend_schema_field(PriceSerializer)
    def get_price(self, obj):
        data = calculate(obj.car, obj.color, obj.wheel, obj.interior, list(obj.options.all()))
        return PriceSerializer(data).data


class ConfigurationCreateSerializer(SelectionSerializer):
    def create(self, validated_data):
        r = validated_data["resolved"]
        price = calculate(**r)
        config = Configuration.objects.create(
            car=r["car"], color=r["color"], wheel=r["wheel"], interior=r["interior"], total_price=price["total"]
        )
        config.options.set(r["options"])
        return config


class OrderSerializer(serializers.ModelSerializer):
    configuration = serializers.SlugRelatedField(slug_field="code", queryset=Configuration.objects.all())
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    car_name = serializers.CharField(source="configuration.car.name", read_only=True)

    class Meta:
        model = Order
        fields = [
            "number",
            "configuration",
            "car_name",
            "customer_name",
            "email",
            "phone",
            "city",
            "comment",
            "test_drive",
            "status",
            "status_display",
            "total_price",
            "created_at",
        ]
        read_only_fields = ["number", "status", "total_price", "created_at"]

    def validate_customer_name(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError("Укажите имя (минимум 2 символа).")
        return value

    def validate_phone(self, value):
        digits = "".join(ch for ch in value if ch.isdigit())
        if len(digits) < 7 or len(digits) > 15:
            raise serializers.ValidationError("Некорректный номер телефона.")
        return value.strip()
