import os
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from cars.models import Car, Color, Configuration, Interior, Option, Order, Wheel
from cars.pricing import calculate

CARS = [
    {
        "car": dict(
            name="AV Sport",
            slug="av-sport",
            tagline="Купе, которое ускоряет пульс",
            description="Двухдверный спорткар с низким силуэтом, активной аэродинамикой и задним приводом. "
            "Создан для тех, кто ценит каждую десятую секунды.",
            body_type="sport",
            base_price=Decimal("89900"),
            power_hp=510,
            acceleration=Decimal("3.4"),
            top_speed=310,
            range_km=560,
            drivetrain="Задний",
            engine="V8 4.0 битурбо",
            seats=2,
            length_mm=4520,
            width_mm=1960,
            height_mm=1210,
            order=1,
        ),
        "colors": [
            ("Гоночный красный", "#c0161f", "gloss", 0, True),
            ("Полярный белый", "#eef0f2", "gloss", 0, False),
            ("Графит", "#3a3d42", "metallic", 1200, False),
            ("Электрик синий", "#1f4fd8", "metallic", 1500, False),
            ("Матовый чёрный", "#1a1a1c", "matte", 3500, False),
        ],
        "wheels": [
            ("Sport 19", 19, "spoke", "#c8c8c8", 0, True),
            ("Turbine 20", 20, "turbine", "#2b2b2b", 1900, False),
            ("Forged 21", 21, "multi", "#b58b3a", 3800, False),
        ],
        "interiors": [
            ("Чёрная кожа", "Кожа Nappa", "#1d1d1f", "#c0161f", 0, True),
            ("Красная кожа", "Кожа Nappa", "#7a1018", "#111111", 2200, False),
            ("Алькантара", "Алькантара + карбон", "#2c2c30", "#f2a900", 3100, False),
        ],
        "options": [
            ("ceramic-brakes", "Карбон-керамические тормоза", "performance", "Стабильное торможение на треке", 8500),
            ("sport-exhaust", "Спортивный выхлоп", "performance", "Клапанная система с регулировкой звука", 2900),
            ("launch-control", "Launch Control", "performance", "Максимальный разгон с места", 1200),
            ("hud", "Проекционный дисплей", "tech", "Данные на лобовом стекле", 1400),
            ("premium-audio", "Аудиосистема 14 динамиков", "comfort", "Объёмный звук 900 Вт", 2400),
            ("lane-assist", "Ассистент удержания полосы", "safety", "Корректирует траекторию", 900),
        ],
    },
    {
        "car": dict(
            name="AV Terra",
            slug="av-terra",
            tagline="Покоряет город и бездорожье",
            description="Полноприводный внедорожник с пневмоподвеской, просторным салоном на 7 мест "
            "и запасом хода для дальних путешествий.",
            body_type="suv",
            base_price=Decimal("64500"),
            power_hp=380,
            acceleration=Decimal("5.9"),
            top_speed=240,
            range_km=780,
            drivetrain="Полный",
            engine="V6 3.0 гибрид",
            seats=7,
            length_mm=5010,
            width_mm=2000,
            height_mm=1780,
            order=2,
        ),
        "colors": [
            ("Песчаный", "#c2a477", "metallic", 0, True),
            ("Оливковый", "#4f5a3a", "matte", 1800, False),
            ("Серебристый", "#a9adb2", "metallic", 0, False),
            ("Глубокий синий", "#16243f", "metallic", 1100, False),
            ("Белый", "#f4f4f2", "gloss", 0, False),
        ],
        "wheels": [
            ("Trail 19", 19, "multi", "#9ea2a6", 0, True),
            ("Offroad 20", 20, "spoke", "#1f1f1f", 1400, False),
            ("Urban 22", 22, "turbine", "#d6d6d6", 2600, False),
        ],
        "interiors": [
            ("Бежевая кожа", "Кожа", "#cdb48f", "#4a3b2a", 0, True),
            ("Тёмный орех", "Кожа + дерево", "#3b2a20", "#b78a52", 1900, False),
            ("Серый текстиль", "Экотекстиль", "#6b6f75", "#2a2a2a", 0, False),
        ],
        "options": [
            ("air-suspension", "Пневмоподвеска", "comfort", "Регулировка клиренса 180–260 мм", 3200),
            ("tow-pack", "Фаркоп и пакет буксировки", "performance", "До 3 500 кг", 1100),
            ("panorama", "Панорамная крыша", "comfort", "Электрическая шторка", 1700),
            ("cam360", "Камеры кругового обзора", "safety", "360° с 3D-видом", 1300),
            ("night-vision", "Ночное видение", "safety", "Распознаёт пешеходов и животных", 2400),
            ("rear-screens", "Мониторы для задних пассажиров", "tech", "Два экрана 11.6\"", 2100),
        ],
    },
    {
        "car": dict(
            name="AV Volt",
            slug="av-volt",
            tagline="Электричество в каждой линии",
            description="Электрический седан с аэродинамичным кузовом, двумя моторами и быстрой зарядкой "
            "до 80% за 18 минут.",
            body_type="sedan",
            base_price=Decimal("52900"),
            power_hp=440,
            acceleration=Decimal("4.2"),
            top_speed=250,
            range_km=620,
            drivetrain="Полный (2 мотора)",
            engine="Электро, батарея 92 кВт·ч",
            seats=5,
            length_mm=4880,
            width_mm=1930,
            height_mm=1440,
            order=3,
        ),
        "colors": [
            ("Арктический белый", "#f2f4f6", "gloss", 0, True),
            ("Ледяной голубой", "#8fc3e8", "metallic", 900, False),
            ("Тёмный графит", "#2e3136", "metallic", 900, False),
            ("Изумруд", "#0f6b5a", "metallic", 1400, False),
            ("Матовый серый", "#6e7378", "matte", 2800, False),
        ],
        "wheels": [
            ("Aero 19", 19, "turbine", "#d0d4d8", 0, True),
            ("Sport 20", 20, "spoke", "#2a2a2a", 1500, False),
            ("Performance 21", 21, "multi", "#5a5e63", 2900, False),
        ],
        "interiors": [
            ("Белая эко-кожа", "Веганская кожа", "#e8e6e1", "#2b6cb0", 0, True),
            ("Чёрная эко-кожа", "Веганская кожа", "#1f2023", "#4fd1c5", 0, False),
            ("Серая шерсть", "Шерсть + переработанный пластик", "#8a8d91", "#1f2023", 1600, False),
        ],
        "options": [
            ("autopilot", "Автопилот 2-го уровня", "tech", "Адаптивный круиз и смена полос", 4500),
            ("heat-pump", "Тепловой насос", "comfort", "+12% запаса хода зимой", 1200),
            ("fast-charge", "Зарядка 350 кВт", "tech", "10–80% за 18 минут", 1800),
            ("glass-roof", "Стеклянная крыша", "comfort", "Затемнение по нажатию", 1500),
            ("pedestrian", "Защита пешеходов", "safety", "Автоторможение в городе", 800),
            ("perf-boost", "Performance Boost", "performance", "0–100 за 3.6 с", 3900),
        ],
    },
]

SAMPLE_ORDERS = [
    ("av-sport", "Фарход Каримов", "farhod@example.com", "+992 90 111 22 33", "Душанбе", True),
    ("av-terra", "Мадина Рахимова", "madina@example.com", "+992 92 444 55 66", "Худжанд", False),
    ("av-volt", "Алишер Насимов", "alisher@example.com", "+992 93 777 88 99", "Душанбе", True),
    ("av-terra", "Зарина Юсупова", "zarina@example.com", "+992 91 222 33 44", "Бохтар", True),
    ("av-volt", "Рустам Шарипов", "rustam@example.com", "+992 98 555 66 77", "Куляб", False),
]


class Command(BaseCommand):
    help = "Заполняет базу демонстрационными данными (идемпотентно)."

    @transaction.atomic
    def handle(self, *args, **options):
        for spec in CARS:
            car, created = Car.objects.update_or_create(slug=spec["car"]["slug"], defaults=spec["car"])
            if not created:
                continue
            for name, hex_, finish, price, default in spec["colors"]:
                Color.objects.create(car=car, name=name, hex=hex_, finish=finish, price=price, is_default=default)
            for name, size, style, rim, price, default in spec["wheels"]:
                Wheel.objects.create(
                    car=car, name=name, size_inch=size, style=style, rim_hex=rim, price=price, is_default=default
                )
            for name, material, hex_, accent, price, default in spec["interiors"]:
                Interior.objects.create(
                    car=car, name=name, material=material, hex=hex_, accent_hex=accent, price=price, is_default=default
                )
            for code, name, cat, desc, price in spec["options"]:
                Option.objects.create(car=car, code=code, name=name, category=cat, description=desc, price=price)
            self.stdout.write(f"Создан автомобиль {car.name}")

        if not Order.objects.exists():
            for i, (slug, name, email, phone, city, td) in enumerate(SAMPLE_ORDERS):
                car = Car.objects.get(slug=slug)
                color = list(car.colors.all())[i % car.colors.count()]
                wheel = list(car.wheels.all())[i % car.wheels.count()]
                interior = list(car.interiors.all())[i % car.interiors.count()]
                opts = list(car.options.all())[: (i % 3) + 1]
                total = calculate(car, color, wheel, interior, opts)["total"]
                config = Configuration.objects.create(
                    car=car, color=color, wheel=wheel, interior=interior, total_price=total
                )
                config.options.set(opts)
                Order.objects.create(
                    configuration=config, customer_name=name, email=email, phone=phone, city=city, test_drive=td
                )
            self.stdout.write("Созданы демонстрационные заказы")

        username = os.environ.get("DJANGO_SUPERUSER_USERNAME")
        password = os.environ.get("DJANGO_SUPERUSER_PASSWORD")
        if username and password:
            User = get_user_model()
            if not User.objects.filter(username=username).exists():
                User.objects.create_superuser(
                    username=username, password=password, email=os.environ.get("DJANGO_SUPERUSER_EMAIL", "")
                )
                self.stdout.write(f"Создан администратор {username}")

        self.stdout.write(self.style.SUCCESS("Демо-данные готовы"))
