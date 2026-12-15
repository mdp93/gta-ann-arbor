#!/usr/bin/env python3
"""
Fetches open-source (CC / Public Domain) photographs of Ann Arbor & University of Michigan
buildings from the Wikimedia Commons API and building metadata from OpenStreetMap Overpass API.
Saves optimized local JPEG textures and attribution manifest to ../assets/buildings/.
"""
import json
import pathlib
import subprocess
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "buildings"
OUT_DIR.mkdir(parents=True, exist_ok=True)

USER_AGENT = "GTAAnnArborEducationalGame/1.0 (https://commons.wikimedia.org; local academic project)"

# Target landmarks with preferred Wikimedia Commons file titles and search fallbacks
LANDMARKS = [
    {
        "id": "burton_tower",
        "label": "Burton Memorial Tower",
        "candidates": [
            "File:University of Michigan August 2013 150 (Burton Memorial Tower).jpg",
            "File:Burton Memorial Tower.jpg",
        ],
        "search": "Burton Memorial Tower Michigan",
    },
    {
        "id": "angell_hall",
        "label": "Angell Hall",
        "candidates": [
            "File:Angell Hall, University of Michigan, State Street, Ann Arbor, MI.jpg",
        ],
        "search": "Angell Hall University of Michigan",
    },
    {
        "id": "michigan_union",
        "label": "Michigan Union",
        "candidates": [
            "File:Michigan Union, University of Michigan, State Street, Ann Arbor, MI - 54381358289.jpg",
        ],
        "search": "Michigan Union State Street Ann Arbor",
    },
    {
        "id": "michigan_theater",
        "label": "Michigan Theater",
        "candidates": [
            "File:Michigan theater (Ann Arbor).jpg",
        ],
        "search": "Michigan Theater Ann Arbor",
    },
    {
        "id": "nickels_arcade",
        "label": "Nickels Arcade",
        "candidates": [
            "File:Nickels-Arcade Ann-Arbor-MI 2013.jpg",
        ],
        "search": "Nickels Arcade Ann Arbor",
    },
    {
        "id": "law_quad",
        "label": "University of Michigan Law Quadrangle",
        "candidates": [
            "File:The Law Quadrangle at University of Michigan.jpg",
        ],
        "search": "Law Quadrangle University of Michigan",
    },
    {
        "id": "hatcher_library",
        "label": "Hatcher Graduate Library",
        "candidates": [
            "File:UM-Hatcher-Graduate-Library Ann-Arbor-MI.jpg",
        ],
        "search": "Hatcher Graduate Library Michigan",
    },
    {
        "id": "hill_auditorium",
        "label": "Hill Auditorium",
        "candidates": [
            "File:University of Michigan August 2013 146 (Hill Auditorium).jpg",
        ],
        "search": "Hill Auditorium Michigan",
    },
    {
        "id": "zingermans",
        "label": "Zingerman's Delicatessen",
        "candidates": [
            "File:Zingermans Deli, Ann Arbor, Michigan (21558919980).jpg",
        ],
        "search": "Zingerman's Deli Ann Arbor",
    },
    {
        "id": "kerrytown",
        "label": "Kerrytown Market & Shops",
        "candidates": [],
        "search": "Kerrytown Ann Arbor brick building",
    },
    {
        "id": "michigan_stadium",
        "label": "Michigan Stadium (The Big House)",
        "candidates": [
            "File:University of Michigan August 2013 249 (Michigan Stadium).jpg",
            "File:University of Michigan August 2013 248 (Michigan Stadium).jpg",
        ],
        "search": "Michigan Stadium",
    },
    {
        "id": "crisler_center",
        "label": "Crisler Center",
        "candidates": [],
        "search": "Crisler Center Arena Ann Arbor",
    },
    {
        "id": "lurie_tower",
        "label": "Lurie Bell Tower",
        "candidates": [
            "File:University of Michigan August 2013 035 (Lurie Tower).jpg",
        ],
        "search": "Lurie Tower University of Michigan",
    },
    {
        "id": "beyster_eecs",
        "label": "Bob and Betty Beyster Building (EECS)",
        "candidates": [
            "File:University of Michigan August 2013 021 (Bob and Betty Beyster Building).jpg",
        ],
        "search": "Bob and Betty Beyster Building",
    },
    {
        "id": "duderstadt",
        "label": "Duderstadt Center",
        "candidates": [],
        "search": "Duderstadt Center University of Michigan",
    },
    {
        "id": "ross_business",
        "label": "Ross School of Business",
        "candidates": [],
        "search": "Ross School of Business University of Michigan",
    },
    {
        "id": "yost_arena",
        "label": "Yost Ice Arena",
        "candidates": [],
        "search": "Yost Ice Arena Ann Arbor",
    },
    {
        "id": "main_street",
        "label": "Main Street Ann Arbor Downtown",
        "candidates": [
            "File:Ann Arbor August 2013 26 (Main Street).jpg",
            "File:Ann Arbor August 2013 25 (Main Street).jpg",
        ],
        "search": "Ann Arbor Main Street",
    },
    {
        "id": "um_hospital",
        "label": "University of Michigan Hospital",
        "candidates": [],
        "search": "University of Michigan Hospital Ann Arbor building",
    },
    {
        "id": "tower_plaza",
        "label": "Tower Plaza Ann Arbor",
        "candidates": [],
        "search": "Tower Plaza Ann Arbor building",
    },
]


def api_get_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def lookup_file_info(file_title: str):
    params = urllib.parse.urlencode({
        "action": "query",
        "titles": file_title,
        "prop": "imageinfo",
        "iiprop": "url|extmetadata|size|mime",
        "iiurlwidth": "1024",
        "format": "json",
    })
    data = api_get_json(f"https://commons.wikimedia.org/w/api.php?{params}")
    pages = data.get("query", {}).get("pages", {})
    for pid, page in pages.items():
        if pid == "-1" or "imageinfo" not in page:
            continue
        ii = page["imageinfo"][0]
        mime = ii.get("mime", "")
        if not mime.startswith("image/") or "svg" in mime or "tif" in mime:
            continue
        meta = ii.get("extmetadata", {})
        return {
            "title": page.get("title", file_title),
            "thumb_url": ii.get("thumburl") or ii.get("url"),
            "desc_url": ii.get("descriptionurl", ""),
            "width": ii.get("thumbwidth") or ii.get("width"),
            "height": ii.get("thumbheight") or ii.get("height"),
            "license": meta.get("LicenseShortName", {}).get("value", "CC / Open"),
            "artist": meta.get("Artist", {}).get("value", ""),
        }
    return None


def search_commons_file(query: str):
    params = urllib.parse.urlencode({
        "action": "query",
        "list": "search",
        "srsearch": f"{query} filetype:bitmap",
        "srnamespace": "6",
        "srlimit": "6",
        "format": "json",
    })
    data = api_get_json(f"https://commons.wikimedia.org/w/api.php?{params}")
    for hit in data.get("query", {}).get("search", []):
        title = hit["title"]
        lower = title.lower()
        if any(bad in lower for bad in [".pdf", ".tif", ".svg", "map", "logo", "plaque", "interior", "portrait"]):
            continue
        info = lookup_file_info(title)
        if info and info.get("thumb_url"):
            return info
    return None


def download_and_resize(url: str, dest: pathlib.Path):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    raw_path = dest.with_suffix(".raw.jpg")
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw_path.write_bytes(resp.read())

    # Use macOS built-in sips to normalize format to JPEG max 1024px for fast WebGL GPU upload
    subprocess.run(
        ["/usr/bin/sips", "-s", "format", "jpeg", "-s", "formatOptions", "84", "-Z", "1024", str(raw_path), "--out", str(dest)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    raw_path.unlink(missing_ok=True)


def fetch_osm_ann_arbor_buildings():
    query = """
    [out:json][timeout:20];
    (
      way["building"]["name"~"Burton|Angell|Hatcher|Michigan Union|Law|Michigan Theater|Nickels|Zingerman|Kerrytown|Michigan Stadium|Crisler|Lurie|Beyster|Duderstadt|Ross|Yost|Tower Plaza|Hill Auditorium",i](42.260,-83.758,42.298,-83.705);
      relation["building"]["name"~"Burton|Angell|Hatcher|Michigan Union|Law|Michigan Stadium|Crisler|Beyster|Duderstadt|Ross",i](42.260,-83.758,42.298,-83.705);
    );
    out tags center;
    """
    data = urllib.parse.urlencode({"data": query}).encode("utf-8")
    req = urllib.request.Request(
        "https://overpass-api.de/api/interpreter",
        data=data,
        headers={"User-Agent": USER_AGENT},
    )
    try:
        with urllib.request.urlopen(req, timeout=22) as resp:
            osm = json.loads(resp.read().decode("utf-8"))
        summary = []
        for el in osm.get("elements", []):
            tags = el.get("tags", {})
            if "name" in tags:
                summary.append({
                    "name": tags.get("name"),
                    "levels": tags.get("building:levels"),
                    "height": tags.get("height"),
                    "material": tags.get("building:material"),
                    "roof_shape": tags.get("roof:shape"),
                    "center": el.get("center"),
                })
        (OUT_DIR / "osm_landmarks.json").write_text(json.dumps(summary, indent=2))
        print(f"Fetched {len(summary)} named Ann Arbor landmark records from OpenStreetMap!")
    except Exception as exc:
        print(f"OSM Overpass note (non-fatal): {exc}")


def main():
    manifest_path = OUT_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    for item in LANDMARKS:
        lid = item["id"]
        dest = OUT_DIR / f"{lid}.jpg"
        if dest.exists() and lid != "main_street":
            continue
        info = None
        for cand in item["candidates"]:
            try:
                info = lookup_file_info(cand)
                if info:
                    break
            except Exception:
                pass
        if not info:
            try:
                info = search_commons_file(item["search"])
            except Exception as exc:
                print(f"Search error for {lid}: {exc}")

        if info and info.get("thumb_url"):
            try:
                download_and_resize(info["thumb_url"], dest)
                manifest[lid] = {
                    "label": item["label"],
                    "file": f"./assets/buildings/{lid}.jpg",
                    "source_title": info["title"],
                    "source_url": info["desc_url"],
                    "license": info["license"],
                }
                print(f"[OK] {lid} <- {info['title']} ({info['license']})")
            except Exception as exc:
                print(f"[WARN] Download failed for {lid}: {exc}")
        else:
            print(f"[MISS] No image found for {lid}")
        time.sleep(0.15)

    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"Saved {len(manifest)} / {len(LANDMARKS)} building photos to {OUT_DIR}")
    fetch_osm_ann_arbor_buildings()


if __name__ == "__main__":
    main()
