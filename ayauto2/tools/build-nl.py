"""Prepares the site for publishing. Run it after every change to the site:

    python tools/build-nl.py

1. Versions the CSS / JS links (css/style.css?v=<content hash>) in index.html, so
   browsers fetch the new files right after a deploy instead of using a cached copy
   (the host lets browsers keep CSS / JS for 4 hours).
2. Builds the Dutch page nl/index.html from index.html (French) and js/i18n-nl.js:
   every French text is looked up in AY_NL.text (key = French text, spaces
   collapsed); asset paths get a "../" prefix; canonical, Open Graph, language
   switch and structured data are adapted. Texts with no Dutch version are listed.

Only the Python standard library is needed.
"""
import hashlib
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://ayautoservices.be/"
NL_URL = SITE + "nl/"

TEXT_ATTRS = {"placeholder", "aria-label", "alt", "title", "data-wa", "data-caption"}
META_CONTENT = {"description", "og:title", "og:description", "og:image:alt", "twitter:title", "twitter:description"}
PATH_ATTRS = {"src", "href", "data-full", "poster"}
KEEP_PREFIXES = ("#", "http:", "https:", "mailto:", "tel:", "data:", "/", "../", "javascript:")


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def load_dictionary():
    src = (ROOT / "js" / "i18n-nl.js").read_text(encoding="utf-8")
    start = src.index("text:")
    end = src.index("ui:", start)
    block = src[start:end]
    pair = re.compile(r'"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"')
    dec = lambda s: json.loads('"' + s.replace("\\'", "'") + '"')
    return {norm(dec(k)): dec(v) for k, v in pair.findall(block)}


def esc_text(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def esc_attr(s):
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")


VERSIONED = ("css/style.css", "js/main.js", "js/i18n-nl.js")


def version(path):
    return hashlib.sha1((ROOT / path).read_bytes()).hexdigest()[:10]


def stamp_versions():
    """Writes ?v=<hash> after each CSS / JS link of index.html; returns the page."""
    index = ROOT / "index.html"
    page = index.read_text(encoding="utf-8")
    stamped = page
    for path in VERSIONED:
        stamped = re.sub(r'"' + re.escape(path) + r'(\?v=[0-9a-f]*)?"', f'"{path}?v={version(path)}"', stamped)
    if stamped != page:
        index.write_text(stamped, encoding="utf-8", newline="\n")
        print("index.html: CSS / JS versions updated.")
    return stamped


def main():
    nl = load_dictionary()
    page = stamp_versions()
    missing = []
    used = set()

    def tr(raw, where):
        """Raw HTML text or attribute value -> Dutch value (raw form kept when untranslated)."""
        value = html.unescape(raw)
        key = norm(value)
        if not key:
            return None
        if key in nl:
            used.add(key)
            return nl[key]
        if re.search(r"[A-Za-zÀ-ÿ]{2}", key):
            missing.append(f"{where}: {key}")
        return None

    def rel(url):
        url = url.strip()
        if not url or url.startswith(KEEP_PREFIXES):
            return url
        return "../" + url

    attr_re = re.compile(r'([\w:-]+)="([^"]*)"')

    def rewrite_tag(tag):
        m = re.match(r"<([a-zA-Z][\w-]*)", tag)
        if not m:
            return tag                                   # end tag, doctype
        name = m.group(1).lower()
        attrs = {k: v for k, v in attr_re.findall(tag)}

        if name == "html":
            return tag.replace('lang="fr"', 'lang="nl"')

        # language switch: FR goes back to the French page, NL is the current page
        if "data-set-lang" in attrs:
            target = attrs["data-set-lang"]
            tag = tag.replace(' aria-current="true"', "")
            tag = re.sub(r'href="[^"]*"', 'href="../"' if target == "fr" else 'href="./"', tag)
            if target == "nl":
                tag = tag.replace('data-set-lang="nl"', 'data-set-lang="nl" aria-current="true"')
            return tag

        if attrs.get("data-only-lang") == "nl":
            tag = tag.replace(" hidden", "")
        elif attrs.get("data-only-lang") == "fr" and " hidden" not in tag:
            tag = tag[:-1] + " hidden>"

        meta_key = attrs.get("name") or attrs.get("property")

        def attr(mo):
            k, v = mo.group(1), mo.group(2)
            if k in TEXT_ATTRS or (name == "meta" and k == "content" and meta_key in META_CONTENT):
                out = tr(v, f"<{name} {k}>")
                return f'{k}="{esc_attr(out)}"' if out is not None else mo.group(0)
            if name == "meta" and k == "content":
                swaps = {"og:url": NL_URL, "og:locale": "nl_BE", "og:locale:alternate": "fr_BE"}
                if meta_key in swaps:
                    return f'{k}="{swaps[meta_key]}"'
            if name == "link" and k == "href" and attrs.get("rel") == "canonical":
                return f'{k}="{NL_URL}"'
            if k in PATH_ATTRS:
                return f'{k}="{rel(v)}"'
            if k == "srcset":
                parts = [p.strip().split(None, 1) for p in v.split(",")]
                return k + '="' + ", ".join(" ".join([rel(p[0])] + p[1:]) for p in parts) + '"'
            return mo.group(0)

        return attr_re.sub(attr, tag)

    def translate_json(node):
        if isinstance(node, dict):
            return {k: (NL_URL if k == "url" else translate_json(v)) for k, v in node.items()}
        if isinstance(node, list):
            return [translate_json(v) for v in node]
        if isinstance(node, str) and not node.startswith(("http", "+", "BE")) and norm(node) in nl:
            used.add(norm(node))
            return nl[norm(node)]
        return node

    def rewrite_block(block):
        if block.startswith("<!--"):
            return block
        m = re.match(r'(<script type="application/ld\+json">)(.*?)(</script>)', block, re.S)
        if m:
            data = translate_json(json.loads(m.group(2)))
            body = json.dumps(data, ensure_ascii=False, indent=2).replace("\n", "\n  ")
            return f"{m.group(1)}\n  {body}\n  {m.group(3)}"
        if block.startswith("<script"):
            head, rest = block.split(">", 1)
            return rewrite_tag(head + ">") + rest
        if block.startswith("<style"):
            return block
        return rewrite_tag(block)

    token_re = re.compile(r"(<!--.*?-->|<script\b[^>]*>.*?</script\s*>|<style\b[^>]*>.*?</style\s*>|<[^>]*>)", re.S)
    out = []
    for i, part in enumerate(token_re.split(page)):
        if i % 2:
            out.append(rewrite_block(part))
            continue
        if "<" in part:
            sys.exit(f"Unexpected '<' in text near: {part[:80]!r}")
        value = tr(part, "texte")
        if value is None:
            out.append(part)
        else:
            lead = re.match(r"^\s*", part).group(0)
            trail = re.search(r"\s*$", part).group(0)
            out.append(lead + esc_text(value) + trail)
    result = "".join(out)

    # Dutch page: the dictionary is needed by main.js for the texts it writes itself
    result, found = re.subn(
        r'(\n[ \t]*)(<script src="\.\./js/main\.js[^"]*" defer></script>)',
        lambda m: f'{m.group(1)}<script src="../js/i18n-nl.js?v={version("js/i18n-nl.js")}" defer></script>{m.group(1)}{m.group(2)}',
        result,
    )
    if not found:
        sys.exit("main.js script tag not found in index.html")
    result = result.replace(
        "<!-- One page per language: French here, Dutch in nl/ (generated by tools/build-nl.py) -->",
        "<!-- GENERATED by tools/build-nl.py from index.html + js/i18n-nl.js: do not edit by hand -->",
    )

    (ROOT / "nl").mkdir(exist_ok=True)
    (ROOT / "nl" / "index.html").write_text(result, encoding="utf-8", newline="\n")

    unused = sorted(set(nl) - used)
    print(f"nl/index.html written: {len(used)} texts translated.")
    if missing:
        print(f"\nNo Dutch version ({len(missing)}):")
        for line in dict.fromkeys(missing):
            print("  -", line)
    if unused:
        print(f"\nDictionary entries not found on the page ({len(unused)}):")
        for k in unused:
            print("  -", k)


if __name__ == "__main__":
    main()
