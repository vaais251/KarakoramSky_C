from datetime import date
import json
import os
from pathlib import Path
import re
import sqlite3
from urllib.parse import urlencode
import uuid

from flask import Flask, abort, jsonify, render_template, request

from content import FAQ, GUIDE, JOURNEYS, PLACES, SEASONS, STEPS
from designer import ABILITY, INTERESTS, design

ROOT = Path(__file__).resolve().parent
WHATSAPP = "https://wa.me/923488018973"
PAGES = {
 "map": ("Northern Pakistan 3D route map", "Explore six sample journeys on an interactive relief map of Gilgit-Baltistan.", "k2"),
 "designer": ("AI trip designer", "Match your interests, month and preferred walking pace to a private journey through northern Pakistan.", "gold"),
 "journeys": ("Signature journeys", "Six private journeys through northern Pakistan. Choose a starting point and we’ll shape the days around you.", "baltoro"),
 "destinations": ("Destinations", "From the glaciers of Baltistan to the still waters of Phander, find your corner of Gilgit-Baltistan.", "phander"),
 "about": ("About Karakoram Sky", "A local tour operator connecting travellers with the mountains and communities of northern Pakistan.", "gold"),
 "travel-guide": ("Travel guide", "Choose a season, prepare for the trail and get to know the rhythm of mountain life.", "fairy"),
 "plan": ("Plan your journey", "From a family stay in Hunza to a trek across the Baltoro, share what you have in mind with Shahid and the team.", "hunza"),
 "operators": ("For tour operators", "Local ground support for international operators, expedition teams and group organisers in northern Pakistan.", "pass"),
 "contact": ("Get in touch", "Talk directly to Karakoram Sky in Pakistan. Send a quick question or tell us about your dream route.", "skardu"),
 "faq": ("Common questions", "Practical answers about our private tours, trekking, permits and planning.", "broad"),
 "privacy": ("Privacy", "How we use your information when you enquire about a journey.", "phander"),
 "terms": ("Booking terms", "How enquiries, bookings and changes work at Karakoram Sky.", "baltoro"),
 "credits": ("Image & terrain credits", "The artists, photographers and open data behind this site.", "k2")
}
FIELDS = dict(name="Name", country="Country", phone="WhatsApp", email="Email",
              journey="Journey", month="Travel month", travellers="Travellers",
              fitness="Fitness", comfort="Comfort", message="Ideas")
CHOICES = ["Tailor-made journey", *(j["name"] for j in JOURNEYS), "Group & operator support",
           "Women-only journey", "Family journey", "Photography & culture", "Winter journey"]
OPTIONS = {"comfort":["Flexible","Simple","Comfortable","Premium"],
           "fitness":["Gentle walks","Moderate hikes","Experienced trekker","Mixed group","Unsure"]}
def chat(topic):
    return WHATSAPP+"?"+urlencode({"text":f"Hello Karakoram Sky! I’d like to know more about {topic}."})

def create_app(database=None):
    app = Flask(__name__)
    app.config.update(MAX_CONTENT_LENGTH=16384, TEMPLATES_AUTO_RELOAD=True)
    db_path = Path(database or os.getenv("KARAKORAM_DB", Path(app.instance_path)/"enquiries.sqlite3"))
    db_path.parent.mkdir(exist_ok=True, parents=True)
    with sqlite3.connect(db_path) as db:
        db.execute("PRAGMA journal_mode=WAL")
        db.execute("""CREATE TABLE IF NOT EXISTS enquiries(
          id TEXT PRIMARY KEY, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          name TEXT, country TEXT, phone TEXT, email TEXT, journey TEXT, month TEXT,
          travellers INTEGER, fitness TEXT, comfort TEXT, message TEXT)""")
        db.execute("CREATE INDEX IF NOT EXISTS recent ON enquiries(phone,created)")
    db.close()
    app.jinja_env.globals.update(journeys=JOURNEYS, places=PLACES, seasons=SEASONS, faq=FAQ,
        steps=STEPS, guide=GUIDE, choices=CHOICES, options=OPTIONS, chat=chat, wa=WHATSAPP,
        interests=INTERESTS, ability=ABILITY, photos=json.loads((ROOT/"photos.json").read_text(encoding="utf8")))

    @app.context_processor
    def dates():
        return {"year":date.today().year,"month":date.today().strftime("%Y-%m")}

    @app.after_request
    def headers(response):
        response.headers["X-Content-Type-Options"]="nosniff"
        response.headers["Referrer-Policy"]="strict-origin-when-cross-origin"
        response.headers["Content-Security-Policy"]=(
            "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
            "frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
        if request.path.startswith("/api/"):
            response.headers["Cache-Control"]="no-store"
        return response

    @app.get("/")
    def home():
        return render_template("home.html", page="home", title="Karakoram Sky | Gilgit-Baltistan Tour Operator",
            description="Explore K2, Hunza, Skardu and Fairy Meadows in 3D. Plan a private trek or tailor-made tour of northern Pakistan with Karakoram Sky.")

    @app.get("/<page>")
    def info(page):
        if page not in PAGES:
            abort(404)
        heading, description, photo = PAGES[page]
        return render_template("page.html", page=page, heading=heading, photo=photo, description=description,
            title=heading+" | Karakoram Sky", selected=request.args.get("journey",""))

    @app.get("/journeys/<slug>")
    def journey(slug):
        j = next((item for item in JOURNEYS if item["slug"]==slug),None)
        if not j:
            abort(404)
        return render_template("journey.html",page="journeys",heading=j["name"],photo=j["photo"],
            description=j["intro"],title=j["name"]+" | Karakoram Sky",j=j)

    @app.errorhandler(404)
    def missing(_):
        return render_template("page.html", page="missing",heading="Trail not found",photo="baltoro",
            description="The page you’re looking for isn’t here.",title="Page not found | Karakoram Sky"),404

    @app.post("/api/design")
    def recommendations():
        try:
            return jsonify(design(request.get_json(silent=True)))
        except ValueError:
            return jsonify(error="Choose a pace, a month and at least one interest or idea."), 400

    @app.post("/api/enquiries")
    def enquire():
        raw = request.get_json(silent=True)
        if not isinstance(raw,dict) or raw.get("consent") is not True or raw.get("website"):
            return jsonify(error="Check your details and agree to the privacy notice."),400
        data = {}
        for k in FIELDS:
            v = raw.get(k,"")
            if not isinstance(v,str) or len(v)>(800 if k=="message" else 120) or "\0" in v:
                return jsonify(error=f"Please check {FIELDS[k].lower()}."),400
            data[k]=v.strip() if k=="message" else " ".join(v.split())
        data["phone"]=re.sub(r"[\s()-]","",data["phone"])
        errors=[
            (not data["name"] or not data["country"],"Please enter your name and country."),
            (not re.fullmatch(r"\+[1-9][0-9]{6,14}",data["phone"]),"Use + and your country code for WhatsApp."),
            (data["email"] and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+",data["email"]),"Check your email address."),
            (data["journey"] not in CHOICES,"Select a journey."),
            (data["month"] and (not re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])",data["month"]) or data["month"]<date.today().strftime("%Y-%m")),"Choose a current or future month."),
            (not re.fullmatch(r"[1-9][0-9]{0,2}",data["travellers"]),"Enter a group size between 1 and 999."),
            (any(data[k] not in options for k,options in OPTIONS.items()),"Choose your fitness and comfort levels.")
        ]
        for invalid,msg in errors:
            if invalid:
                return jsonify(error=msg),400
        ref=uuid.uuid4().hex[:12].upper()
        db=sqlite3.connect(db_path)
        try:
            with db:
                db.execute("BEGIN IMMEDIATE")
                if db.execute("SELECT count(*) FROM enquiries WHERE phone=? AND created>datetime('now','-10 minutes')",(data["phone"],)).fetchone()[0]>=5:
                    return jsonify(error="Please wait a few minutes or message us directly on WhatsApp."),429
                db.execute(f"INSERT INTO enquiries(id,{','.join(FIELDS)}) VALUES(?,{','.join('?' for _ in FIELDS)})",(ref,*data.values()))
        finally:
            db.close()
        message=f"Hello Karakoram Sky! My trip enquiry {ref}\n"+"\n".join(
            f"{label}: {data[k]}" for k,label in FIELDS.items() if data[k])
        return jsonify(reference=ref,whatsapp=WHATSAPP+"?"+urlencode({"text":message})),201
    return app

if __name__=="__main__":
    from waitress import serve
    serve(create_app(),host="127.0.0.1",port=int(os.getenv("PORT",8000)))
