"""Build a double-clickable preview from the same sources GitHub Pages serves."""

import base64
from datetime import datetime, timezone
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def replace_once(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected exactly one occurrence of {old!r}")
    return source.replace(old, new, 1)


def image_url(filename):
    data = base64.b64encode((ROOT / filename).read_bytes()).decode("ascii")
    mime = {".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png"}[Path(filename).suffix.lower()]
    return f"data:{mime};base64,{data}"


def build():
    content = json.loads(read("content.json"))
    content["logo"] = image_url(content["logo"])
    content["wordmarks"] = {key: image_url(src) for key, src in content["wordmarks"].items()}
    for badge in content["badges"]:
        badge["src"] = image_url(badge["src"])
    content["profile"]["photo"] = image_url(content["profile"]["photo"])
    content["profile"]["signature"] = image_url(content["profile"]["signature"])
    for item in content["strengths"]["items"]:
        item["images"] = [image_url(src) for src in item["images"]]
    for card in content["work"]["cards"]:
        card["icon"] = image_url(card["icon"])
    for link in content["links"]:
        if "icon" in link:
            link["icon"] = image_url(link["icon"])

    # Inline only the entry points. The dialog styles and rendering stay in about.js.
    arsenal = read("arsenal.js").replace("export function ", "function ")
    about = replace_once(read("about.js"), "import { arsenal, contentLang, privateWork } from './arsenal.js';", "")
    about = replace_once(
        about, "fetch(new URL('content.json', BASE)).then((r) => r.json())",
        "Promise.resolve(previewContent)",
    )
    about = replace_once(
        about, "return fetch(REPOS(content.github.user))",
        "if (location.protocol === 'file:') return;\n      return fetch(REPOS(content.github.user))",
    )
    embedded = json.dumps(content, ensure_ascii=False).replace("<", "\\u003c")
    script = f"const previewContent = {embedded};\n{arsenal}\n{about}"
    subprocess.run(["node", "--check", "--input-type=module"], input=script, text=True, encoding="utf-8", check=True)
    script = script.replace("</script", r"<\/script")
    page = replace_once(read("index.html"), "import './about.js';", script)
    page = replace_once(page, "q.get('lang') || 'en'", "q.get('lang') || 'zh-Hant'")
    digest = hashlib.sha256(page.encode("utf-8")).hexdigest()[:10]
    build_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    output = ROOT / f"mixo-about-preview-{digest}-{build_id}.html"
    output.write_text(page, encoding="utf-8")
    print(output)


if __name__ == "__main__":
    build()
