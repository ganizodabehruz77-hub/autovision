from decimal import Decimal

from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Car, Configuration, Order


class ApiTestCase(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed", stdout=open("/dev/null", "w"))
        cls.sport = Car.objects.get(slug="av-sport")
        cls.terra = Car.objects.get(slug="av-terra")

    def setUp(self):
        self.client = APIClient()

    def make_config(self, **extra):
        payload = {"car": "av-sport", **extra}
        res = self.client.post("/api/configurations/", payload, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        return res.data


class SeedTests(ApiTestCase):
    def test_seed_creates_three_cars(self):
        self.assertEqual(Car.objects.count(), 3)

    def test_seed_is_idempotent(self):
        call_command("seed", stdout=open("/dev/null", "w"))
        self.assertEqual(Car.objects.count(), 3)
        self.assertEqual(Order.objects.count(), 5)

    def test_each_car_has_one_default_per_group(self):
        for car in Car.objects.all():
            for rel in ("colors", "wheels", "interiors"):
                self.assertEqual(getattr(car, rel).filter(is_default=True).count(), 1, f"{car} {rel}")


class CarApiTests(ApiTestCase):
    def test_health(self):
        self.assertEqual(self.client.get("/api/health/").json(), {"status": "ok"})

    def test_list_cars(self):
        res = self.client.get("/api/cars/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual([c["slug"] for c in res.json()], ["av-sport", "av-terra", "av-volt"])
        self.assertIn("default_color", res.json()[0])

    def test_inactive_car_hidden(self):
        Car.objects.filter(slug="av-volt").update(is_active=False)
        self.assertEqual(len(self.client.get("/api/cars/").json()), 2)
        self.assertEqual(self.client.get("/api/cars/av-volt/").status_code, 404)

    def test_car_detail_contains_choices(self):
        data = self.client.get("/api/cars/av-sport/").json()
        for key in ("colors", "wheels", "interiors", "options"):
            self.assertTrue(data[key], key)

    def test_car_detail_404(self):
        self.assertEqual(self.client.get("/api/cars/nope/").status_code, 404)

    def test_compare(self):
        res = self.client.get("/api/compare/?cars=av-sport,av-volt")
        self.assertEqual(res.status_code, 200)
        self.assertEqual([c["slug"] for c in res.json()], ["av-sport", "av-volt"])

    def test_compare_requires_two_to_three(self):
        self.assertEqual(self.client.get("/api/compare/?cars=av-sport").status_code, 400)
        self.assertEqual(self.client.get("/api/compare/?cars=av-sport,av-sport").status_code, 400)

    def test_compare_unknown(self):
        self.assertEqual(self.client.get("/api/compare/?cars=av-sport,ghost").status_code, 400)


class PriceTests(ApiTestCase):
    def test_base_price_with_defaults(self):
        res = self.client.post("/api/price/", {"car": "av-sport"}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(Decimal(res.data["total"]), self.sport.base_price)

    def test_price_sums_all_parts(self):
        color = self.sport.colors.get(name="Матовый чёрный")
        wheel = self.sport.wheels.get(name="Forged 21")
        interior = self.sport.interiors.get(name="Алькантара")
        opts = list(self.sport.options.values_list("id", flat=True)[:2])
        opt_sum = sum(o.price for o in self.sport.options.filter(id__in=opts))
        res = self.client.post(
            "/api/price/",
            {"car": "av-sport", "color": color.id, "wheel": wheel.id, "interior": interior.id, "options": opts},
            format="json",
        )
        expected = self.sport.base_price + color.price + wheel.price + interior.price + opt_sum
        self.assertEqual(Decimal(res.data["total"]), expected)
        self.assertEqual(len(res.data["lines"]), 4 + 2)

    def test_duplicate_options_counted_once(self):
        opt = self.sport.options.first()
        res = self.client.post("/api/price/", {"car": "av-sport", "options": [opt.id, opt.id]}, format="json")
        self.assertEqual(Decimal(res.data["total"]), self.sport.base_price + opt.price)

    def test_foreign_color_rejected(self):
        foreign = self.terra.colors.first()
        res = self.client.post("/api/price/", {"car": "av-sport", "color": foreign.id}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("color", res.data)

    def test_foreign_option_rejected(self):
        foreign = self.terra.options.first()
        res = self.client.post("/api/price/", {"car": "av-sport", "options": [foreign.id]}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("options", res.data)

    def test_unknown_car_rejected(self):
        res = self.client.post("/api/price/", {"car": "ghost"}, format="json")
        self.assertEqual(res.status_code, 400)


class ConfigurationTests(ApiTestCase):
    def test_create_and_fetch(self):
        opt = self.sport.options.first()
        data = self.make_config(options=[opt.id])
        self.assertEqual(len(data["code"]), 8)
        self.assertEqual(Decimal(data["total_price"]), self.sport.base_price + opt.price)
        fetched = self.client.get(f"/api/configurations/{data['code']}/").json()
        self.assertEqual(fetched["car"]["slug"], "av-sport")
        self.assertEqual(fetched["options"][0]["id"], opt.id)
        self.assertEqual(Decimal(fetched["price"]["total"]), Decimal(data["total_price"]))

    def test_unknown_code_404(self):
        self.assertEqual(self.client.get("/api/configurations/ZZZZZZZZ/").status_code, 404)


class OrderTests(ApiTestCase):
    def order_payload(self, code, **extra):
        return {
            "configuration": code,
            "customer_name": "Тест Тестов",
            "email": "test@example.com",
            "phone": "+992 900 00 00 00",
            "city": "Душанбе",
            **extra,
        }

    def test_create_order(self):
        config = self.make_config()
        res = self.client.post("/api/orders/", self.order_payload(config["code"]), format="json")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertRegex(res.data["number"], r"^AV-\d{4}-\d{4}$")
        self.assertEqual(res.data["status"], "new")
        self.assertEqual(Decimal(res.data["total_price"]), Decimal(config["total_price"]))
        detail = self.client.get(f"/api/orders/{res.data['number']}/").json()
        self.assertEqual(detail["car_name"], "AV Sport")

    def test_order_numbers_increment(self):
        config = self.make_config()
        a = self.client.post("/api/orders/", self.order_payload(config["code"]), format="json").data["number"]
        b = self.client.post("/api/orders/", self.order_payload(config["code"]), format="json").data["number"]
        self.assertEqual(int(b[-4:]), int(a[-4:]) + 1)

    def test_status_cannot_be_set_by_client(self):
        config = self.make_config()
        res = self.client.post("/api/orders/", self.order_payload(config["code"], status="delivered"), format="json")
        self.assertEqual(res.data["status"], "new")

    def test_invalid_contacts_rejected(self):
        config = self.make_config()
        res = self.client.post(
            "/api/orders/",
            self.order_payload(config["code"], email="bad", phone="12", customer_name=" "),
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        for field in ("email", "phone", "customer_name"):
            self.assertIn(field, res.data)

    def test_unknown_configuration_rejected(self):
        res = self.client.post("/api/orders/", self.order_payload("NOPE1234"), format="json")
        self.assertEqual(res.status_code, 400)

    def test_order_survives_without_ui_total(self):
        config = Configuration.objects.get(code=self.make_config()["code"])
        order = Order.objects.create(
            configuration=config, customer_name="A B", email="a@b.cd", phone="1234567", city="X"
        )
        self.assertEqual(order.total_price, config.total_price)


class DocsTests(ApiTestCase):
    def test_schema_available(self):
        res = self.client.get("/api/schema/")
        self.assertEqual(res.status_code, 200)

    def test_admin_login_page(self):
        self.assertEqual(self.client.get("/admin/login/").status_code, 200)
