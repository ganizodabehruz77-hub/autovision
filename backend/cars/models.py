import secrets
from decimal import Decimal

from django.db import models
from django.utils import timezone


class Car(models.Model):
    BODY_SPORT = "sport"
    BODY_SUV = "suv"
    BODY_SEDAN = "sedan"
    BODY_CHOICES = [
        (BODY_SPORT, "Спорткар"),
        (BODY_SUV, "Внедорожник"),
        (BODY_SEDAN, "Седан"),
    ]

    name = models.CharField("Название", max_length=80)
    slug = models.SlugField("Слаг", unique=True)
    tagline = models.CharField("Слоган", max_length=160, blank=True)
    description = models.TextField("Описание", blank=True)
    body_type = models.CharField("Кузов", max_length=10, choices=BODY_CHOICES)
    base_price = models.DecimalField("Базовая цена, $", max_digits=10, decimal_places=2)
    power_hp = models.PositiveIntegerField("Мощность, л.с.")
    acceleration = models.DecimalField("0–100 км/ч, с", max_digits=4, decimal_places=1)
    top_speed = models.PositiveIntegerField("Макс. скорость, км/ч")
    range_km = models.PositiveIntegerField("Запас хода, км")
    drivetrain = models.CharField("Привод", max_length=40)
    engine = models.CharField("Силовая установка", max_length=80)
    seats = models.PositiveSmallIntegerField("Мест", default=5)
    length_mm = models.PositiveIntegerField("Длина, мм")
    width_mm = models.PositiveIntegerField("Ширина, мм")
    height_mm = models.PositiveIntegerField("Высота, мм")
    is_active = models.BooleanField("Активна", default=True)
    order = models.PositiveSmallIntegerField("Порядок", default=0)

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "Автомобиль"
        verbose_name_plural = "Автомобили"

    def __str__(self):
        return self.name


class Color(models.Model):
    FINISH_CHOICES = [
        ("gloss", "Глянец"),
        ("metallic", "Металлик"),
        ("matte", "Матовый"),
    ]
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name="colors", verbose_name="Автомобиль")
    name = models.CharField("Название", max_length=60)
    hex = models.CharField("HEX", max_length=7)
    finish = models.CharField("Покрытие", max_length=10, choices=FINISH_CHOICES, default="gloss")
    price = models.DecimalField("Цена, $", max_digits=10, decimal_places=2, default=0)
    is_default = models.BooleanField("По умолчанию", default=False)

    class Meta:
        ordering = ["price", "id"]
        verbose_name = "Цвет кузова"
        verbose_name_plural = "Цвета кузова"

    def __str__(self):
        return f"{self.car.name}: {self.name}"


class Wheel(models.Model):
    STYLE_CHOICES = [
        ("spoke", "Спицы"),
        ("turbine", "Турбина"),
        ("multi", "Многоспицевые"),
    ]
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name="wheels", verbose_name="Автомобиль")
    name = models.CharField("Название", max_length=60)
    size_inch = models.PositiveSmallIntegerField("Диаметр, дюймы")
    style = models.CharField("Стиль", max_length=10, choices=STYLE_CHOICES, default="spoke")
    rim_hex = models.CharField("Цвет диска", max_length=7, default="#c0c0c0")
    price = models.DecimalField("Цена, $", max_digits=10, decimal_places=2, default=0)
    is_default = models.BooleanField("По умолчанию", default=False)

    class Meta:
        ordering = ["price", "id"]
        verbose_name = "Диски"
        verbose_name_plural = "Диски"

    def __str__(self):
        return f"{self.car.name}: {self.name}"


class Interior(models.Model):
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name="interiors", verbose_name="Автомобиль")
    name = models.CharField("Название", max_length=60)
    material = models.CharField("Материал", max_length=60)
    hex = models.CharField("Основной цвет", max_length=7)
    accent_hex = models.CharField("Акцент", max_length=7, default="#222222")
    price = models.DecimalField("Цена, $", max_digits=10, decimal_places=2, default=0)
    is_default = models.BooleanField("По умолчанию", default=False)

    class Meta:
        ordering = ["price", "id"]
        verbose_name = "Салон"
        verbose_name_plural = "Салоны"

    def __str__(self):
        return f"{self.car.name}: {self.name}"


class Option(models.Model):
    CATEGORY_CHOICES = [
        ("safety", "Безопасность"),
        ("comfort", "Комфорт"),
        ("tech", "Технологии"),
        ("performance", "Динамика"),
    ]
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name="options", verbose_name="Автомобиль")
    code = models.SlugField("Код", max_length=40)
    name = models.CharField("Название", max_length=80)
    category = models.CharField("Категория", max_length=12, choices=CATEGORY_CHOICES)
    description = models.CharField("Описание", max_length=200, blank=True)
    price = models.DecimalField("Цена, $", max_digits=10, decimal_places=2)

    class Meta:
        ordering = ["category", "price", "id"]
        unique_together = [("car", "code")]
        verbose_name = "Опция"
        verbose_name_plural = "Опции"

    def __str__(self):
        return f"{self.car.name}: {self.name}"


def generate_code():
    return secrets.token_hex(4).upper()


class Configuration(models.Model):
    code = models.CharField("Код", max_length=12, unique=True, default=generate_code, editable=False)
    car = models.ForeignKey(Car, on_delete=models.PROTECT, related_name="configurations", verbose_name="Автомобиль")
    color = models.ForeignKey(Color, on_delete=models.PROTECT, verbose_name="Цвет")
    wheel = models.ForeignKey(Wheel, on_delete=models.PROTECT, verbose_name="Диски")
    interior = models.ForeignKey(Interior, on_delete=models.PROTECT, verbose_name="Салон")
    options = models.ManyToManyField(Option, blank=True, verbose_name="Опции")
    total_price = models.DecimalField("Итоговая цена, $", max_digits=12, decimal_places=2)
    created_at = models.DateTimeField("Создана", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Конфигурация"
        verbose_name_plural = "Конфигурации"

    def __str__(self):
        return f"{self.code} — {self.car.name}"


class Order(models.Model):
    STATUS_NEW = "new"
    STATUS_CHOICES = [
        (STATUS_NEW, "Новый"),
        ("contacted", "Связались"),
        ("confirmed", "Подтверждён"),
        ("delivered", "Выдан"),
        ("cancelled", "Отменён"),
    ]
    number = models.CharField("Номер", max_length=20, unique=True, editable=False)
    configuration = models.ForeignKey(
        Configuration, on_delete=models.PROTECT, related_name="orders", verbose_name="Конфигурация"
    )
    customer_name = models.CharField("Имя", max_length=120)
    email = models.EmailField("E-mail")
    phone = models.CharField("Телефон", max_length=30)
    city = models.CharField("Город", max_length=80)
    comment = models.TextField("Комментарий", blank=True)
    test_drive = models.BooleanField("Хочет тест-драйв", default=False)
    status = models.CharField("Статус", max_length=12, choices=STATUS_CHOICES, default=STATUS_NEW)
    total_price = models.DecimalField("Сумма, $", max_digits=12, decimal_places=2, default=Decimal("0"))
    created_at = models.DateTimeField("Создан", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Заказ"
        verbose_name_plural = "Заказы"

    def __str__(self):
        return self.number

    def save(self, *args, **kwargs):
        if not self.number:
            year = timezone.now().year
            prefix = f"AV-{year}-"
            last = Order.objects.filter(number__startswith=prefix).order_by("-number").first()
            seq = int(last.number.rsplit("-", 1)[1]) + 1 if last else 1
            self.number = f"{prefix}{seq:04d}"
        if not self.total_price:
            self.total_price = self.configuration.total_price
        super().save(*args, **kwargs)
