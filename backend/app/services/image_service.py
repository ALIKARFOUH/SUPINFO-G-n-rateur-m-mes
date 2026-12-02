from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps, UnidentifiedImageError

ALLOWED_FORMATS = {"PNG", "JPEG", "WEBP", "GIF"}


class ImageValidationError(ValueError):
    """Raised when an uploaded file is not a valid supported image."""


def validate_and_load_image(data: bytes, max_bytes: int) -> Image.Image:
    if not data:
        raise ImageValidationError("Uploaded image file is empty.")
    if len(data) > max_bytes:
        max_mb = max_bytes // (1024 * 1024)
        raise ImageValidationError(f"Image exceeds maximum allowed size of {max_mb} MB.")

    try:
        with Image.open(BytesIO(data)) as img:
            img.verify()

        img = Image.open(BytesIO(data))
        if img.format and img.format.upper() not in ALLOWED_FORMATS:
            raise ImageValidationError(
                f"Unsupported image format '{img.format}'. Allowed: PNG, JPEG, WEBP, GIF."
            )

        # Normalize EXIF orientation (important for mobile photos)
        img = ImageOps.exif_transpose(img)

        # Limit extreme resolutions to prevent decompression bombs
        max_dim = 4096
        if img.width > max_dim or img.height > max_dim:
            img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGBA" if "A" in img.getbands() else "RGB")

        return img
    except ImageValidationError:
        raise
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise ImageValidationError("File is not a valid or readable image.") from exc


def save_png_image(img: Image.Image, dest_path: Path) -> tuple[int, int]:
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest_path, format="PNG", optimize=True)
    return img.width, img.height


def generate_webp_thumbnail(
    img: Image.Image,
    dest_path: Path,
    max_size: int = 480,
) -> None:
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    thumb = img.copy()
    thumb.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
    if thumb.mode == "RGBA":
        thumb.save(dest_path, format="WEBP", quality=85, method=4)
    else:
        thumb.convert("RGB").save(dest_path, format="WEBP", quality=85, method=4)


def _draw_vertical_gradient(
    width: int,
    height: int,
    top_rgb: tuple[int, int, int],
    bottom_rgb: tuple[int, int, int],
) -> Image.Image:
    base = Image.new("RGB", (width, height), top_rgb)
    pixels = base.load()
    for y in range(height):
        ratio = y / max(height - 1, 1)
        r = int(top_rgb[0] + (bottom_rgb[0] - top_rgb[0]) * ratio)
        g = int(top_rgb[1] + (bottom_rgb[1] - top_rgb[1]) * ratio)
        b = int(top_rgb[2] + (bottom_rgb[2] - top_rgb[2]) * ratio)
        for x in range(width):
            pixels[x, y] = (r, g, b)
    return base


def _create_template_drake_split(path: Path) -> None:
    """Two-row 'Non / Oui' comparison meme template."""
    w, h = 900, 900
    img = Image.new("RGB", (w, h), (248, 250, 252))
    draw = ImageDraw.Draw(img)

    # Top-left: Reject (coral/crimson)
    draw.rectangle([0, 0, 420, 446], fill=(225, 29, 72))
    draw.ellipse([110, 125, 310, 325], fill=(190, 18, 60), outline=(255, 228, 230), width=10)
    draw.line([165, 180, 255, 270], fill=(255, 255, 255), width=20)
    draw.line([255, 180, 165, 270], fill=(255, 255, 255), width=20)

    # Bottom-left: Approve (emerald)
    draw.rectangle([0, 454, 420, 900], fill=(16, 185, 129))
    draw.ellipse([110, 575, 310, 775], fill=(5, 150, 105), outline=(209, 250, 229), width=10)
    draw.line([162, 680, 200, 718, 268, 636], fill=(255, 255, 255), width=20, joint="curve")

    # Right caption panels
    draw.rectangle([428, 0, 900, 446], fill=(241, 245, 249))
    draw.rectangle([428, 454, 900, 900], fill=(241, 245, 249))

    # Crisp divider bars
    draw.rectangle([0, 446, 900, 454], fill=(15, 23, 42))
    draw.rectangle([420, 0, 428, 900], fill=(15, 23, 42))
    img.save(path, "PNG")


def _create_template_two_buttons(path: Path) -> None:
    """Two glowing red dilemma buttons on a dark console."""
    w, h = 900, 760
    img = _draw_vertical_gradient(w, h, (15, 23, 42), (30, 41, 59))
    draw = ImageDraw.Draw(img)

    # Console panel
    draw.rounded_rectangle([60, 80, 840, 680], radius=36, fill=(51, 65, 85), outline=(100, 116, 139), width=6)
    draw.rounded_rectangle([90, 110, 810, 440], radius=24, fill=(30, 41, 59), outline=(71, 85, 105), width=4)

    # Left & Right red buttons with 3D rim
    for cx in (285, 615):
        draw.ellipse([cx - 115, 175, cx + 115, 395], fill=(15, 23, 42))
        draw.ellipse([cx - 100, 165, cx + 100, 365], fill=(185, 28, 28))
        draw.ellipse([cx - 94, 155, cx + 94, 345], fill=(239, 68, 68), outline=(254, 202, 202), width=5)
        draw.ellipse([cx - 58, 176, cx - 8, 214], fill=(252, 165, 165))

    # Sweating dilemma indicator bar at bottom
    draw.rounded_rectangle([140, 495, 760, 620], radius=20, fill=(15, 23, 42), outline=(245, 158, 11), width=4)
    for i in range(6):
        x = 180 + i * 95
        color = (245, 158, 11) if i < 4 else (239, 68, 68)
        draw.rounded_rectangle([x, 535, x + 65, 580], radius=8, fill=color)

    img.save(path, "PNG")


def _create_template_galaxy_brain(path: Path) -> None:
    """Three-tier expanding brain meme template."""
    w, h = 900, 960
    img = Image.new("RGB", (w, h), (15, 23, 42))
    draw = ImageDraw.Draw(img)

    tiers = [
        (0, 316, (30, 41, 59), (71, 85, 105), 42),
        (322, 638, (49, 46, 129), (129, 140, 248), 72),
        (644, 960, (14, 116, 144), (56, 189, 248), 108),
    ]

    for top, bottom, panel_bg, glow_color, radius in tiers:
        # Left caption zone (light card)
        draw.rectangle([0, top, 490, bottom], fill=(248, 250, 252))
        # Right cosmic energy zone
        draw.rectangle([496, top, 900, bottom], fill=panel_bg)

        cx, cy = 698, (top + bottom) // 2
        # Soft glow rings
        glow_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        gdraw = ImageDraw.Draw(glow_layer)
        gdraw.ellipse(
            [cx - radius - 25, cy - radius - 25, cx + radius + 25, cy + radius + 25],
            fill=(*glow_color, 110),
        )
        glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=18))
        img = Image.alpha_composite(img.convert("RGBA"), glow_layer).convert("RGB")
        draw = ImageDraw.Draw(img)

        draw.ellipse(
            [cx - radius, cy - radius, cx + radius, cy + radius],
            fill=glow_color,
            outline=(255, 255, 255),
            width=5,
        )
        draw.ellipse(
            [cx - radius // 2, cy - radius // 2, cx + radius // 2, cy + radius // 2],
            fill=(255, 255, 255),
        )

    # Dividers
    draw.rectangle([490, 0, 496, h], fill=(15, 23, 42))
    draw.rectangle([0, 316, w, 322], fill=(15, 23, 42))
    draw.rectangle([0, 638, w, 644], fill=(15, 23, 42))
    img.save(path, "PNG")


def _create_template_expectation_reality(path: Path) -> None:
    """Side-by-side Expectation vs Reality meme template."""
    w, h = 960, 640
    left = _draw_vertical_gradient(476, h, (56, 189, 248), (99, 102, 241))
    right = _draw_vertical_gradient(476, h, (251, 146, 60), (220, 38, 38))

    img = Image.new("RGB", (w, h), (15, 23, 42))
    img.paste(left, (0, 0))
    img.paste(right, (484, 0))

    draw = ImageDraw.Draw(img)
    # Left sparkle circle
    draw.ellipse([160, 240, 316, 396], fill=(255, 255, 255, 40), outline=(255, 255, 255), width=8)
    draw.polygon([(238, 265), (255, 304), (294, 318), (255, 332), (238, 371), (221, 332), (182, 318), (221, 304)], fill=(255, 255, 255))

    # Right warning triangle
    draw.polygon([(722, 242), (808, 394), (636, 394)], fill=(254, 240, 138), outline=(127, 29, 29), width=8)
    draw.rectangle([714, 286, 730, 344], fill=(127, 29, 29))
    draw.ellipse([712, 356, 732, 376], fill=(127, 29, 29))

    img.save(path, "PNG")


def _create_template_spotlight(path: Path) -> None:
    """Dramatic neon purple/indigo spotlight stage for classic top/bottom memes."""
    w, h = 900, 675
    img = _draw_vertical_gradient(w, h, (17, 24, 39), (49, 46, 129))
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Radial glow ellipses
    draw.ellipse([150, 80, 750, 595], fill=(168, 85, 247, 95))
    draw.ellipse([260, 160, 640, 515], fill=(56, 189, 248, 95))
    overlay = overlay.filter(ImageFilter.GaussianBlur(radius=65))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")

    # Subtle geometric grid
    gdraw = ImageDraw.Draw(img)
    for x in range(0, w, 90):
        gdraw.line([(x, 0), (x, h)], fill=(255, 255, 255), width=1)
    # Blend grid lightly
    base = _draw_vertical_gradient(w, h, (17, 24, 39), (49, 46, 129))
    base = Image.alpha_composite(base.convert("RGBA"), overlay).convert("RGB")
    img = Image.blend(base, img, alpha=0.07)
    img.save(path, "PNG")


def _create_template_coffee_fire(path: Path) -> None:
    """'Tout va bien' warm sunset code-production fire aesthetic."""
    w, h = 900, 675
    img = _draw_vertical_gradient(w, h, (251, 146, 60), (153, 27, 27))
    draw = ImageDraw.Draw(img)

    # Stylised flames in background
    flame_colors = [(253, 186, 116), (249, 115, 22), (239, 68, 68)]
    for idx, x_base in enumerate(range(60, 860, 130)):
        c = flame_colors[idx % len(flame_colors)]
        draw.polygon(
            [(x_base - 60, h), (x_base, 260 + (idx % 2) * 55), (x_base + 70, h)],
            fill=c,
        )

    # Calm table & coffee mug in center
    draw.rectangle([0, 495, w, h], fill=(69, 26, 3))
    draw.rounded_rectangle([385, 345, 515, 495], radius=18, fill=(248, 250, 252), outline=(30, 41, 59), width=6)
    draw.arc([495, 375, 560, 460], start=270, end=90, fill=(248, 250, 252), width=14)
    # Steam waves
    for sx in (425, 450, 475):
        draw.line([(sx, 325), (sx - 8, 295), (sx + 6, 265)], fill=(254, 243, 199), width=6)

    img.save(path, "PNG")


TEMPLATE_DEFINITIONS = [
    {
        "id": "non-oui-comparison",
        "filename": "non-oui-comparison.png",
        "name": "Comparaison Non / Oui",
        "name_en": "No / Yes Comparison",
        "category": "Classique",
        "width": 900,
        "height": 900,
        "generator": _create_template_drake_split,
        "default_layers": [
            {
                "id": "layer-1",
                "text": "CODER SANS TESTS",
                "x": 0.74,
                "y": 0.25,
                "fontSize": 42,
                "fontFamily": "Anton",
                "color": "#0F172A",
                "strokeColor": "#FFFFFF",
                "strokeWidth": 3,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": False,
            },
            {
                "id": "layer-2",
                "text": "TESTER EN PROD UN VENDREDI",
                "x": 0.74,
                "y": 0.75,
                "fontSize": 42,
                "fontFamily": "Anton",
                "color": "#0F172A",
                "strokeColor": "#FFFFFF",
                "strokeWidth": 3,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": False,
            },
        ],
    },
    {
        "id": "two-buttons",
        "filename": "two-buttons.png",
        "name": "Dilemme des Deux Boutons",
        "name_en": "Two Buttons Dilemma",
        "category": "Dilemme",
        "width": 900,
        "height": 760,
        "generator": _create_template_two_buttons,
        "default_layers": [
            {
                "id": "layer-1",
                "text": "DORMIR 8H",
                "x": 0.32,
                "y": 0.14,
                "fontSize": 38,
                "fontFamily": "Anton",
                "color": "#FFFFFF",
                "strokeColor": "#000000",
                "strokeWidth": 6,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
            {
                "id": "layer-2",
                "text": "FIXER UN BUG À 3H",
                "x": 0.68,
                "y": 0.14,
                "fontSize": 38,
                "fontFamily": "Anton",
                "color": "#FFFFFF",
                "strokeColor": "#000000",
                "strokeWidth": 6,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
            {
                "id": "layer-3",
                "text": "MOI AVANT LA SOUTENANCE",
                "x": 0.5,
                "y": 0.88,
                "fontSize": 42,
                "fontFamily": "Anton",
                "color": "#FDE047",
                "strokeColor": "#000000",
                "strokeWidth": 6,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
        ],
    },
    {
        "id": "galaxy-brain",
        "filename": "galaxy-brain.png",
        "name": "Cerveau Galactique (3 Niveaux)",
        "name_en": "Galaxy Brain (3 Tiers)",
        "category": "Progression",
        "width": 900,
        "height": 960,
        "generator": _create_template_galaxy_brain,
        "default_layers": [
            {
                "id": "layer-1",
                "text": "UTILISER PRINT()",
                "x": 0.27,
                "y": 0.17,
                "fontSize": 36,
                "fontFamily": "Anton",
                "color": "#0F172A",
                "strokeColor": "#FFFFFF",
                "strokeWidth": 2,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": False,
            },
            {
                "id": "layer-2",
                "text": "UTILISER UN DEBUGGER",
                "x": 0.27,
                "y": 0.50,
                "fontSize": 36,
                "fontFamily": "Anton",
                "color": "#0F172A",
                "strokeColor": "#FFFFFF",
                "strokeWidth": 2,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": False,
            },
            {
                "id": "layer-3",
                "text": "DEVINER LE BUG EN FERMANT LES YEUX",
                "x": 0.27,
                "y": 0.83,
                "fontSize": 34,
                "fontFamily": "Anton",
                "color": "#0F172A",
                "strokeColor": "#FFFFFF",
                "strokeWidth": 2,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": False,
            },
        ],
    },
    {
        "id": "expectation-reality",
        "filename": "expectation-reality.png",
        "name": "Attentes vs Réalité",
        "name_en": "Expectation vs Reality",
        "category": "Comparaison",
        "width": 960,
        "height": 640,
        "generator": _create_template_expectation_reality,
        "default_layers": [
            {
                "id": "layer-1",
                "text": "LE DESIGN SUR FIGMA",
                "x": 0.25,
                "y": 0.14,
                "fontSize": 38,
                "fontFamily": "Anton",
                "color": "#FFFFFF",
                "strokeColor": "#000000",
                "strokeWidth": 6,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
            {
                "id": "layer-2",
                "text": "MON CSS À 2H DU MAT",
                "x": 0.75,
                "y": 0.14,
                "fontSize": 38,
                "fontFamily": "Anton",
                "color": "#FFFFFF",
                "strokeColor": "#000000",
                "strokeWidth": 6,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
        ],
    },
    {
        "id": "tout-va-bien",
        "filename": "tout-va-bien.png",
        "name": "Café & Production en Feu",
        "name_en": "Coffee & Production Fire",
        "category": "Réaction",
        "width": 900,
        "height": 675,
        "generator": _create_template_coffee_fire,
        "default_layers": [
            {
                "id": "layer-1",
                "text": "QUAND LA DÉMO PLANTE EN LIVE",
                "x": 0.5,
                "y": 0.12,
                "fontSize": 44,
                "fontFamily": "Anton",
                "color": "#FFFFFF",
                "strokeColor": "#000000",
                "strokeWidth": 6,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
            {
                "id": "layer-2",
                "text": "TOUT VA BIEN.",
                "x": 0.5,
                "y": 0.88,
                "fontSize": 48,
                "fontFamily": "Anton",
                "color": "#FDE047",
                "strokeColor": "#000000",
                "strokeWidth": 6,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
        ],
    },
    {
        "id": "neon-spotlight",
        "filename": "neon-spotlight.png",
        "name": "Classique Haut / Bas",
        "name_en": "Classic Top / Bottom",
        "category": "Classique",
        "width": 900,
        "height": 675,
        "generator": _create_template_spotlight,
        "default_layers": [
            {
                "id": "layer-1",
                "text": "TEXTE DU HAUT",
                "x": 0.5,
                "y": 0.13,
                "fontSize": 52,
                "fontFamily": "Anton",
                "color": "#FFFFFF",
                "strokeColor": "#000000",
                "strokeWidth": 7,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
            {
                "id": "layer-2",
                "text": "TEXTE DU BAS",
                "x": 0.5,
                "y": 0.87,
                "fontSize": 52,
                "fontFamily": "Anton",
                "color": "#FFFFFF",
                "strokeColor": "#000000",
                "strokeWidth": 7,
                "align": "center",
                "uppercase": True,
                "rotation": 0,
                "shadow": True,
            },
        ],
    },
]


def ensure_starter_templates(templates_dir: Path) -> None:
    templates_dir.mkdir(parents=True, exist_ok=True)
    for tpl in TEMPLATE_DEFINITIONS:
        target = templates_dir / tpl["filename"]
        if not target.exists():
            tpl["generator"](target)
