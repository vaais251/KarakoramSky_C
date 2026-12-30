from contextlib import closing
from html.parser import HTMLParser
import sqlite3
import tempfile
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from app import create_app, JOURNEYS, PAGES


class LocalLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        for k, value in attrs:
            if k in ("src", "href") and value.startswith("/"):
                self.paths.add(value)


class SiteTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "test.db"
        app = create_app(self.path)
        app.testing = True
        self.client = app.test_client()
        self.data = dict(name="Test Guest", phone="+1 202 555 0142", country="USA",
                         email="guest@example.org", travellers="3", journey=JOURNEYS[0]["name"],
                         fitness="Experienced trekker", comfort="Premium",
                         message="Glacier & valleys", consent=True)

    def test_pages_and_links(self):
        parser = LocalLinks()
        urls = ["/", *["/"+p for p in PAGES], *["/journeys/"+j["slug"] for j in JOURNEYS]]
        for url in urls:
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200, url)
            self.assertEqual(response.text.count("<h1>"), 1, url)
            parser.feed(response.text)
        for path in parser.paths:
            with self.client.get(path) as res:
                self.assertEqual(res.status_code, 200, path)
        self.assertEqual(self.client.get("/journeys/missing").status_code, 404)
        self.assertEqual(self.client.get("/instance/enquiries.sqlite3").status_code, 404)

    def test_enquiry(self):
        result = self.client.post("/api/enquiries", json=self.data)
        self.assertEqual(result.status_code, 201)
        link = urlsplit(result.json["whatsapp"])
        self.assertEqual((link.netloc,link.path), ("wa.me","/923488018973"))
        text = parse_qs(link.query)["text"][0]
        for key in ("name","country","email","journey","message"):
            self.assertIn(self.data[key],text)
        self.assertIn(result.json["reference"],text)
        db = sqlite3.connect(self.path)
        self.addCleanup(db.close)
        self.assertEqual(db.execute("select phone,travellers from enquiries").fetchone(),("+12025550142",3))

    def test_errors(self):
        for changes in [dict(phone="123"),dict(comfort="unknown"),dict(travellers="-1"),
                        dict(name=" "),dict(country=None),dict(message="x"*801),
                        dict(month="2001-01"),dict(consent=False),dict(website="bot")]:
            response=self.client.post("/api/enquiries",json=self.data|changes)
            self.assertEqual(response.status_code,400,changes)
        self.assertEqual(self.client.get("/api/enquiries").status_code,405)
        self.assertEqual(self.client.post("/api/enquiries",json=[]).status_code,400)

    def test_rate_limit(self):
        for _ in range(5):
            self.assertEqual(self.client.post("/api/enquiries",json=self.data).status_code,201)
        self.assertEqual(self.client.post("/api/enquiries",json=self.data).status_code,429)

    def test_elevation_assets(self):
        for name in ("k2","fairy","hunza","skardu"):
            with self.client.get("/static/terrain/"+name+".bin") as res:
                self.assertEqual(len(res.data),512*512*2)
        with self.client.get("/static/terrain/north.bin") as res:
            self.assertEqual(len(res.data),768*640*2)

    def test_trip_match(self):
        preferences = dict(month=7, ability=2, interests=["Glaciers"], notes="K2 base camp")
        result = self.client.post("/api/design", json=preferences).json
        self.assertEqual(result["results"][0]["slug"], "k2-base-camp")
        self.assertNotIn("gondogoro-la", [j["slug"] for j in result["results"]])
        preferences.update(ability=0, month=4)
        gentle = self.client.post("/api/design", json=preferences).json
        self.assertEqual([j["slug"] for j in gentle["results"]], ["hunza-rakaposhi"])
        preferences.update(month=1)
        self.assertTrue(self.client.post("/api/design", json=preferences).json["winter"])
        with closing(sqlite3.connect(self.path)) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM enquiries").fetchone()[0],0)

    def test_trip_match_validation(self):
        prefs = dict(month=0, ability=1, interests=["Culture"])
        for invalid in (dict(month=True),dict(month=13),dict(ability=-1),dict(notes=4),
                        dict(interests=["invalid"]),dict(interests=[])):
            self.assertEqual(self.client.post("/api/design", json=prefs|invalid).status_code,400)

    def test_route_map(self):
        response = self.client.get("/map")
        self.assertIn('id="route-select"',response.text)
        for journey in JOURNEYS:
            self.assertIn('value="'+journey["slug"]+'"',response.text)
            page = self.client.get("/journeys/"+journey["slug"])
            self.assertIn('/map?route='+journey["slug"],page.text)
