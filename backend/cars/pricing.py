"""Единая логика расчёта цены — используется и API, и админкой."""
from decimal import Decimal

from rest_framework.exceptions import ValidationError

from .models import Car, Color, Interior, Option, Wheel


def resolve_selection(car_slug_or_id, color_id=None, wheel_id=None, interior_id=None, option_ids=None):
    """Проверяет, что все выбранные элементы принадлежат машине, и возвращает объекты.

    Не указанные цвет/диски/салон заменяются значениями по умолчанию.
    """
    try:
        if str(car_slug_or_id).isdigit():
            car = Car.objects.get(pk=int(car_slug_or_id), is_active=True)
        else:
            car = Car.objects.get(slug=car_slug_or_id, is_active=True)
    except Car.DoesNotExist:
        raise ValidationError({"car": "Автомобиль не найден."})

    def pick(model, pk, field):
        qs = model.objects.filter(car=car)
        if pk is None:
            obj = qs.filter(is_default=True).first() or qs.first()
            if obj is None:
                raise ValidationError({field: "Для автомобиля нет доступных вариантов."})
            return obj
        obj = qs.filter(pk=pk).first()
        if obj is None:
            raise ValidationError({field: "Вариант не относится к выбранному автомобилю."})
        return obj

    color = pick(Color, color_id, "color")
    wheel = pick(Wheel, wheel_id, "wheel")
    interior = pick(Interior, interior_id, "interior")

    option_ids = list(dict.fromkeys(option_ids or []))
    options = list(Option.objects.filter(car=car, pk__in=option_ids))
    if len(options) != len(option_ids):
        raise ValidationError({"options": "Одна или несколько опций не относятся к автомобилю."})

    return car, color, wheel, interior, options


def calculate(car, color, wheel, interior, options):
    lines = [
        {"label": f"{car.name} — базовая комплектация", "kind": "base", "price": car.base_price},
        {"label": f"Цвет: {color.name}", "kind": "color", "price": color.price},
        {"label": f"Диски: {wheel.name}", "kind": "wheel", "price": wheel.price},
        {"label": f"Салон: {interior.name}", "kind": "interior", "price": interior.price},
    ]
    for opt in options:
        lines.append({"label": opt.name, "kind": "option", "price": opt.price})
    total = sum((line["price"] for line in lines), Decimal("0"))
    return {"lines": lines, "total": total}
