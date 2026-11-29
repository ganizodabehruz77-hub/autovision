from django.contrib import admin

from .models import Car, Color, Configuration, Interior, Option, Order, Wheel


class ColorInline(admin.TabularInline):
    model = Color
    extra = 0


class WheelInline(admin.TabularInline):
    model = Wheel
    extra = 0


class InteriorInline(admin.TabularInline):
    model = Interior
    extra = 0


class OptionInline(admin.TabularInline):
    model = Option
    extra = 0
    prepopulated_fields = {"code": ("name",)}


@admin.register(Car)
class CarAdmin(admin.ModelAdmin):
    list_display = ["name", "body_type", "base_price", "power_hp", "acceleration", "is_active", "order"]
    list_editable = ["base_price", "is_active", "order"]
    list_filter = ["body_type", "is_active"]
    search_fields = ["name", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ColorInline, WheelInline, InteriorInline, OptionInline]
    fieldsets = [
        (None, {"fields": ["name", "slug", "tagline", "description", "body_type", "base_price", "is_active", "order"]}),
        (
            "Характеристики",
            {
                "fields": [
                    ("power_hp", "acceleration", "top_speed"),
                    ("range_km", "drivetrain", "seats"),
                    "engine",
                    ("length_mm", "width_mm", "height_mm"),
                ]
            },
        ),
    ]


@admin.register(Option)
class OptionAdmin(admin.ModelAdmin):
    list_display = ["name", "car", "category", "price"]
    list_filter = ["car", "category"]
    search_fields = ["name", "code"]


class OrderInline(admin.TabularInline):
    model = Order
    extra = 0
    fields = ["number", "customer_name", "status", "created_at"]
    readonly_fields = fields
    can_delete = False
    show_change_link = True


@admin.register(Configuration)
class ConfigurationAdmin(admin.ModelAdmin):
    list_display = ["code", "car", "color", "wheel", "interior", "total_price", "created_at"]
    list_filter = ["car"]
    search_fields = ["code"]
    readonly_fields = ["code", "created_at"]
    filter_horizontal = ["options"]
    inlines = [OrderInline]


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["number", "customer_name", "car", "city", "total_price", "test_drive", "status", "created_at"]
    list_editable = ["status"]
    list_filter = ["status", "test_drive", "configuration__car", "created_at"]
    search_fields = ["number", "customer_name", "email", "phone", "configuration__code"]
    readonly_fields = ["number", "total_price", "created_at"]
    date_hierarchy = "created_at"
    actions = ["mark_contacted", "mark_confirmed"]

    @admin.display(description="Автомобиль", ordering="configuration__car__name")
    def car(self, obj):
        return obj.configuration.car.name

    @admin.action(description="Отметить «Связались»")
    def mark_contacted(self, request, queryset):
        queryset.update(status="contacted")

    @admin.action(description="Отметить «Подтверждён»")
    def mark_confirmed(self, request, queryset):
        queryset.update(status="confirmed")
