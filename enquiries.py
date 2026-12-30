"""View saved trip enquiries from the server's local terminal."""
import argparse
from contextlib import closing
import os
import sqlite3
from pathlib import Path

from app import FIELDS, ROOT

def clean(value):
    return "".join(c if c.isprintable() else " " for c in str(value))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", nargs="?", help="Display one full record by reference")
    args = parser.parse_args()
    path = Path(os.getenv("KARAKORAM_DB", ROOT / "instance" / "enquiries.sqlite3"))
    if not path.is_file():
        parser.exit(message="No database yet. Start the website first.\n")
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        db.row_factory = sqlite3.Row
        if args.reference:
            row = db.execute("SELECT * FROM enquiries WHERE id=?", (args.reference.upper(),)).fetchone()
            if not row:
                parser.error("Reference not found")
            for key, label in {"id":"Reference", "created":"Received (UTC)", **FIELDS}.items():
                print(f"{label:<16} {clean(row[key])}")
        else:
            records = db.execute("SELECT id,created,journey,month,travellers FROM enquiries ORDER BY rowid DESC LIMIT 50").fetchall()
            if not records:
                print("No enquiries yet.")
            for row in records:
                print(f"{row['id']}   {row['created']} UTC   {row['journey']}   {row['month'] or 'Flexible'}   Group of {row['travellers']}")

if __name__ == "__main__":
    main()
