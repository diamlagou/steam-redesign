import random

from django import template
from django.utils.html import escape
from django.utils.safestring import mark_safe

register = template.Library()


@register.filter
def price_text(value):
    try:
        value = int(value)
    except (TypeError, ValueError):
        return value
    if value == 0:
        return "免費"
    return f"NT${value:,}"


def mix(hex_color, target, amount):
    hex_color = hex_color.lstrip("#")
    if len(hex_color) != 6:
        hex_color = "3A7BD5"
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (0, 2, 4))
    tr, tg, tb = target
    r = round(r + (tr - r) * amount)
    g = round(g + (tg - g) * amount)
    b = round(b + (tb - b) * amount)
    return f"#{r:02X}{g:02X}{b:02X}"


def light(color, amount):
    return mix(color, (255, 255, 255), amount)


def dark(color, amount):
    return mix(color, (8, 12, 20), amount)


def scene_sky(rnd, c):
    parts = [f'<circle cx="{rnd.randint(230, 290)}" cy="{rnd.randint(28, 45)}" r="22" fill="#FFF4C2" opacity=".9"/>']
    for _ in range(4):
        x, y, s = rnd.randint(0, 300), rnd.randint(15, 80), rnd.uniform(.7, 1.3)
        parts.append(
            f'<g fill="#fff" opacity=".75" transform="translate({x} {y}) scale({s:.2f})">'
            '<ellipse cx="0" cy="0" rx="22" ry="9"/><ellipse cx="12" cy="-6" rx="14" ry="10"/><ellipse cx="-10" cy="-4" rx="11" ry="8"/></g>'
        )
    parts.append(f'<path d="M0 130 Q80 100 160 125 T320 115 V160 H0Z" fill="{light(c, .35)}" opacity=".7"/>')
    return "".join(parts)


def scene_sea(rnd, c):
    parts = []
    for i in range(4):
        y = 70 + i * 22
        parts.append(f'<path d="M0 {y} Q40 {y - 10} 80 {y} T160 {y} T240 {y} T320 {y} V160 H0Z" fill="{dark(c, .18 + i * .12)}" opacity=".55"/>')
    for _ in range(10):
        parts.append(f'<circle cx="{rnd.randint(10, 310)}" cy="{rnd.randint(20, 140)}" r="{rnd.randint(2, 6)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>')
    return "".join(parts)


def scene_space(rnd, c):
    parts = [f'<rect width="320" height="160" fill="{dark(c, .55)}" opacity=".75"/>']
    for _ in range(40):
        parts.append(f'<circle cx="{rnd.randint(0, 320)}" cy="{rnd.randint(0, 160)}" r="{rnd.choice([.6, .9, 1.3])}" fill="#fff" opacity="{rnd.uniform(.4, 1):.2f}"/>')
    px, py = rnd.randint(30, 80), rnd.randint(30, 60)
    parts.append(f'<circle cx="{px}" cy="{py}" r="26" fill="{light(c, .3)}"/>')
    parts.append(f'<ellipse cx="{px}" cy="{py}" rx="42" ry="9" fill="none" stroke="{light(c, .6)}" stroke-width="3" transform="rotate(-18 {px} {py})"/>')
    return "".join(parts)


def scene_city(rnd, c):
    parts = []
    x = 0
    while x < 320:
        w, h = rnd.randint(22, 44), rnd.randint(45, 110)
        parts.append(f'<rect x="{x}" y="{160 - h}" width="{w}" height="{h}" fill="{dark(c, .45)}" opacity=".8"/>')
        for wy in range(160 - h + 8, 155, 12):
            for wx in range(x + 5, x + w - 5, 9):
                if rnd.random() < .45:
                    parts.append(f'<rect x="{wx}" y="{wy}" width="4" height="5" fill="#FFE59A" opacity=".85"/>')
        x += w + rnd.randint(2, 6)
    return "".join(parts)


def scene_forest(rnd, c):
    parts = [f'<path d="M0 120 Q90 90 180 115 T320 105 V160 H0Z" fill="{dark(c, .25)}"/>']
    for _ in range(12):
        x, s = rnd.randint(-10, 320), rnd.uniform(.6, 1.2)
        base = rnd.randint(118, 150)
        parts.append(
            f'<g transform="translate({x} {base}) scale({s:.2f})">'
            f'<rect x="-3" y="-8" width="6" height="10" fill="#5B3A1E"/>'
            f'<path d="M0 -60 L20 -8 H-20Z" fill="{dark(c, .4)}"/><path d="M0 -75 L15 -35 H-15Z" fill="{dark(c, .3)}"/></g>'
        )
    return "".join(parts)


def scene_snow(rnd, c):
    parts = [
        f'<path d="M-10 160 L80 40 L170 160Z" fill="{light(c, .15)}"/>',
        '<path d="M80 40 L60 66 L72 62 L80 72 L90 62 L100 66Z" fill="#fff"/>',
        f'<path d="M120 160 L230 30 L340 160Z" fill="{dark(c, .1)}"/>',
        '<path d="M230 30 L205 60 L220 55 L230 66 L242 55 L256 60Z" fill="#fff"/>',
    ]
    for _ in range(30):
        parts.append(f'<circle cx="{rnd.randint(0, 320)}" cy="{rnd.randint(0, 160)}" r="{rnd.choice([1, 1.5, 2])}" fill="#fff" opacity=".85"/>')
    return "".join(parts)


def scene_night(rnd, c):
    parts = [f'<rect width="320" height="160" fill="{dark(c, .5)}" opacity=".7"/>']
    mx, my = rnd.randint(240, 290), rnd.randint(28, 45)
    parts.append(f'<circle cx="{mx}" cy="{my}" r="18" fill="#FFF7D6"/><circle cx="{mx + 8}" cy="{my - 5}" r="16" fill="{dark(c, .5)}"/>')
    for _ in range(15):
        parts.append(f'<circle cx="{rnd.randint(0, 320)}" cy="{rnd.randint(0, 90)}" r=".9" fill="#fff" opacity=".7"/>')
    for i in range(3):
        y = 95 + i * 22
        parts.append(f'<rect x="-20" y="{y}" width="360" height="14" rx="7" fill="#fff" opacity="{.08 + i * .04:.2f}"/>')
    return "".join(parts)


def scene_indoor(rnd, c):
    parts = []
    for i in range(0, 340, 28):
        parts.append(f'<rect x="{i}" y="0" width="14" height="160" fill="#fff" opacity=".07"/>')
    parts.append(f'<rect x="0" y="118" width="320" height="42" fill="{dark(c, .35)}"/>')
    parts.append(f'<rect x="0" y="114" width="320" height="6" fill="{light(c, .3)}" opacity=".6"/>')
    for _ in range(6):
        parts.append(f'<circle cx="{rnd.randint(10, 310)}" cy="{rnd.randint(10, 100)}" r="{rnd.randint(3, 8)}" fill="#fff" opacity=".15"/>')
    return "".join(parts)


SCENES = {
    "sky": scene_sky, "sea": scene_sea, "space": scene_space, "city": scene_city,
    "forest": scene_forest, "snow": scene_snow, "night": scene_night, "indoor": scene_indoor,
}


@register.simple_tag
def game_cover(game, size="card"):
    rnd = random.Random(f"{game.pk}-{game.name}")
    color = game.cover_color or "#3A7BD5"
    scene = SCENES.get(game.cover_scene, scene_sky)(rnd, color)
    icon = escape(game.cover_icon or "🎮")
    gid = f"g{game.pk}{size}"
    tilt = rnd.choice([-8, -5, 5, 8])
    icon_size = 64 if size == "card" else 72
    return mark_safe(
        f'<svg class="cover cover-{size}" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="{escape(game.name)} 封面插畫">'
        f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0" stop-color="{light(color, .25)}"/><stop offset="1" stop-color="{dark(color, .25)}"/></linearGradient>'
        f'<filter id="{gid}s"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-opacity=".35"/></filter></defs>'
        f'<rect width="320" height="160" fill="url(#{gid})"/>{scene}'
        f'<text x="160" y="96" text-anchor="middle" font-size="{icon_size}" filter="url(#{gid}s)" transform="rotate({tilt} 160 80)">{icon}</text>'
        "</svg>"
    )
