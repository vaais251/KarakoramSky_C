"""Local content-based trip recommendations using TF-IDF cosine similarity."""
import calendar
import math
import re
from collections import Counter

from content import JOURNEYS

# Minimum walking experience, usual travel months, and route vocabulary.
PROFILES = [
    (2, [6,7,8], "k2 concordia base camp glacier trek photography tents ice porters"),
    (3, [7,8], "pass crossing gondogoro gondogoro la circuit hushe technical advanced"),
    (2, [6,7,8], "broad peak expedition climbing support logistics tents glacier"),
    (1, list(range(5,11)), "forest pine nature wildlife cottages stargazing nanga parbat walks"),
    (0, list(range(3,11)), "culture history village food orchards spring blossom fort autumn families"),
    (0, list(range(5,10)), "lake water photography wildlife desert dunes alpine plains landscape families")
]
INTERESTS = ["Glaciers", "High passes", "Expeditions", "Forest walks", "Culture", "Lakes"]
ABILITY = ["Gentle walks", "Moderate hikes", "Experienced trekker", "Advanced high passes"]
STOPWORDS = set("a an and as at by can for from i in is it my on or our the to we with would".split())


def terms(text):
    return Counter(w.rstrip("s") for w in re.findall(r"[a-z0-9]+", text.lower())
                   if len(w) > 1 and w not in STOPWORDS)


DOCUMENTS = [
    terms(" ".join([trip["name"], trip["route"], trip["kind"], trip["story"],
                    profile[2], profile[2], INTERESTS[i]]))
    for i, (trip, profile) in enumerate(zip(JOURNEYS, PROFILES))
]
IDF = {word: 1 + math.log((len(DOCUMENTS)+1)/(1+sum(word in d for d in DOCUMENTS)))
       for word in set().union(*DOCUMENTS)}


def vector(counts):
    weights = {w: (1+math.log(n))*IDF[w] for w,n in counts.items() if w in IDF}
    norm = math.sqrt(sum(v*v for v in weights.values())) or 1
    return {w:v/norm for w,v in weights.items()}


VECTORS = [vector(d) for d in DOCUMENTS]


def design(data):
    if not isinstance(data, dict):
        raise ValueError
    month, ability = data.get("month"), data.get("ability")
    interests, notes = data.get("interests"), data.get("notes", "")
    if (type(month) is not int or month not in range(13)
            or type(ability) is not int or ability not in range(4)
            or not isinstance(interests, list) or len(interests)>6
            or any(i not in INTERESTS for i in interests)
            or not isinstance(notes, str) or len(notes)>350
            or not (interests or notes.strip())):
        raise ValueError
    query = vector(terms(" ".join(interests*2+[notes])))
    options = []
    for index, (level, months, _) in enumerate(PROFILES):
        if level > ability or (month and month not in months):
            continue
        score = sum(v * VECTORS[index].get(w,0) for w,v in query.items())
        if INTERESTS[index] in interests:
            score += .22
        score += .04 * (level == ability)
        if month and index == 5 and month not in [6,7,8]:
            score -= .06
        options.append((score,index))
    if not options:
        return {"winter": True, "results": []}
    results = []
    for _, i in sorted(options, reverse=True)[:3]:
        trip = JOURNEYS[i]
        level, months, _ = PROFILES[i]
        reason = [trip["intro"], trip["fit"]]
        if month:
            reason.append(f"{calendar.month_name[month]} is in the usual travel window.")
        if i in (1,5):
            reason.append(trip["answer"])
        results.append(dict(name=trip["name"], photo=trip["photo"], slug=trip["slug"],
                            route=trip["route"].split(" / "), reason=" ".join(reason),
                            season=trip["season"], level=trip["level"]))
    return {"winter": False, "results": results}
