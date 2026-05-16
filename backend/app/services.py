from __future__ import annotations

import io
import math
import uuid
from pathlib import Path
from typing import Tuple

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

from .config import get_settings

settings = get_settings()

STYLE_DIMENSIONS = {
    "instagram_ad": (1080, 1080),
    "linkedin_post": (1200, 627),
    "product_poster": (1080, 1350),
    "brand_ambassador": (1080, 1350),
    "youtube_thumbnail": (1280, 720),
}

STYLE_LABELS = {
    "instagram_ad": "Instagram Ad",
    "linkedin_post": "LinkedIn Promo",
    "product_poster": "Product Launch",
    "brand_ambassador": "Brand Ambassador",
    "youtube_thumbnail": "YouTube Thumbnail",
}

STYLE_PROMPTS = {
    "instagram_ad": "vibrant lifestyle social media ad, warm gradient, clean modern commercial composition",
    "linkedin_post": "professional corporate promotional layout, trustworthy, clean, neutral business background",
    "product_poster": "dramatic product launch poster, cinematic light, premium contrast, spotlight background",
    "brand_ambassador": "luxury brand ambassador campaign, editorial photography style, warm golden premium lighting",
    "youtube_thumbnail": "high impact creator thumbnail background, bold contrast, high energy, readable at small size",
}


def _safe_font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
        "arialbd.ttf" if bold else "arial.ttf",
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size=size)
        except Exception:
            continue
    return ImageFont.load_default()


def _fit_cover(img: Image.Image, size: Tuple[int, int]) -> Image.Image:
    img = ImageOps.exif_transpose(img).convert("RGB")
    return ImageOps.fit(img, size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))


def _fit_contain(img: Image.Image, size: Tuple[int, int]) -> Image.Image:
    img = ImageOps.exif_transpose(img).convert("RGBA")
    img.thumbnail(size, Image.Resampling.LANCZOS)
    return img


def _rounded_mask(size: Tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size[0], size[1]), radius=radius, fill=255)
    return mask


def _drop_shadow(size: Tuple[int, int], radius: int = 30, opacity: int = 120) -> Image.Image:
    shadow = Image.new("RGBA", size, (0, 0, 0, opacity))
    return shadow.filter(ImageFilter.GaussianBlur(radius))


def _draw_wrapped_text(draw: ImageDraw.ImageDraw, text: str, xy: Tuple[int, int], font: ImageFont.ImageFont, fill, max_width: int, line_spacing: int = 8):
    words = (text or "").split()
    if not words:
        return xy[1]
    lines = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        bbox = draw.textbbox((0, 0), candidate, font=font)
        if bbox[2] - bbox[0] <= max_width or not current:
            current = candidate
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)
    x, y = xy
    for line in lines[:4]:
        draw.text((x, y), line, font=font, fill=fill)
        bbox = draw.textbbox((x, y), line, font=font)
        y += (bbox[3] - bbox[1]) + line_spacing
    return y


def _gradient_background(width: int, height: int, style: str) -> Image.Image:
    palettes = {
        "instagram_ad": ((68, 32, 122), (225, 83, 124), (255, 183, 77)),
        "linkedin_post": ((12, 25, 48), (30, 73, 118), (232, 240, 250)),
        "product_poster": ((4, 6, 14), (28, 28, 42), (196, 151, 67)),
        "brand_ambassador": ((45, 31, 25), (166, 102, 57), (246, 218, 172)),
        "youtube_thumbnail": ((17, 16, 28), (132, 32, 210), (255, 68, 68)),
    }
    c1, c2, c3 = palettes.get(style, palettes["instagram_ad"])
    img = Image.new("RGB", (width, height), c1)
    px = img.load()
    for y in range(height):
        for x in range(width):
            t = (x / max(width - 1, 1) * 0.55) + (y / max(height - 1, 1) * 0.45)
            if t < 0.55:
                k = t / 0.55
                col = tuple(int(c1[i] * (1 - k) + c2[i] * k) for i in range(3))
            else:
                k = (t - 0.55) / 0.45
                col = tuple(int(c2[i] * (1 - k) + c3[i] * k) for i in range(3))
            px[x, y] = col
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for i in range(10):
        r = int(width * (0.08 + i * 0.035))
        cx = int(width * (0.8 - i * 0.04))
        cy = int(height * (0.16 + i * 0.055))
        alpha = max(10, 70 - i * 6)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(255, 255, 255, alpha), width=3)
    return Image.alpha_composite(img.convert("RGBA"), overlay)


def _try_remove_background(img: Image.Image) -> Image.Image:
    try:
        from rembg import remove  # type: ignore
        output = remove(img.convert("RGBA"))
        if isinstance(output, Image.Image):
            return output.convert("RGBA")
    except Exception:
        pass
    return img.convert("RGBA")


def _paste_with_shadow(canvas: Image.Image, img: Image.Image, pos: Tuple[int, int], radius: int = 28, opacity: int = 115):
    x, y = pos
    shadow = _drop_shadow(img.size, radius=radius, opacity=opacity)
    canvas.alpha_composite(shadow, (x + int(radius / 2), y + int(radius / 2)))
    canvas.alpha_composite(img, (x, y))


def build_prompt(style: str, brand_name: str = "", headline: str = "", cta: str = "") -> str:
    style_text = STYLE_PROMPTS.get(style, STYLE_PROMPTS["instagram_ad"])
    brand_part = f" for {brand_name}" if brand_name else ""
    headline_part = f". Campaign headline: {headline}" if headline else ""
    cta_part = f". Call to action: {cta}" if cta else ""
    return (
        f"A professional advertising background{brand_part}: {style_text}. "
        "Do not include people, hands, products, logos, or readable text in the generated background. "
        "Leave clean negative space for a person and product photo composite."
        f"{headline_part}{cta_part}"
    )


def generate_hf_background(prompt: str, width: int, height: int) -> Image.Image | None:
    if not (settings.enable_hf_background and settings.hf_token):
        return None
    try:
        from huggingface_hub import InferenceClient
        kwargs = {"token": settings.hf_token}
        if settings.hf_provider:
            kwargs["provider"] = settings.hf_provider
        client = InferenceClient(**kwargs)
        image = client.text_to_image(prompt, model=settings.hf_model_id)
        return _fit_cover(image, (width, height)).convert("RGBA")
    except Exception:
        return None


def compose_ad(
    person_path: Path,
    product_path: Path,
    style: str,
    brand_name: str = "",
    headline: str = "",
    subheadline: str = "",
    cta: str = "",
    mode: str = "poster",
    plan: str = "free",
) -> tuple[Path, dict]:
    width, height = STYLE_DIMENSIONS.get(style, (1080, 1080))
    prompt = build_prompt(style, brand_name, headline, cta)

    bg = generate_hf_background(prompt, width, height) if mode == "ai_background" else None
    if bg is None:
        bg = _gradient_background(width, height, style)

    canvas = bg.convert("RGBA")
    draw = ImageDraw.Draw(canvas)

    # Soft dark overlay improves text contrast.
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 35 if style != "linkedin_post" else 20))
    canvas = Image.alpha_composite(canvas, overlay)
    draw = ImageDraw.Draw(canvas)

    person_raw = Image.open(person_path)
    product_raw = Image.open(product_path)

    margin = int(width * 0.055)
    is_landscape = width > height

    if style == "youtube_thumbnail":
        person_box = (int(width * 0.47), int(height * 0.86))
        product_box = (int(width * 0.28), int(height * 0.56))
        person_pos = (margin, int(height * 0.08))
        product_pos = (int(width * 0.67), int(height * 0.2))
        text_x, text_y, text_w = int(width * 0.42), int(height * 0.1), int(width * 0.5)
    elif style == "linkedin_post":
        person_box = (int(width * 0.36), int(height * 0.78))
        product_box = (int(width * 0.22), int(height * 0.48))
        person_pos = (margin, int(height * 0.1))
        product_pos = (int(width * 0.73), int(height * 0.28))
        text_x, text_y, text_w = int(width * 0.43), int(height * 0.12), int(width * 0.38)
    else:
        person_box = (int(width * 0.55), int(height * 0.68))
        product_box = (int(width * 0.34), int(height * 0.36))
        person_pos = (margin, int(height * 0.18))
        product_pos = (int(width * 0.60), int(height * 0.48))
        text_x, text_y, text_w = margin, margin, int(width * 0.74)

    # Person as premium rounded photo panel.
    person = _fit_cover(person_raw, person_box).convert("RGBA")
    person_mask = _rounded_mask(person.size, radius=int(min(person.size) * 0.07))
    person.putalpha(person_mask)
    # Border card
    card_pad = 10
    card = Image.new("RGBA", (person.size[0] + card_pad * 2, person.size[1] + card_pad * 2), (255, 255, 255, 32))
    card_mask = _rounded_mask(card.size, radius=int(min(card.size) * 0.07))
    card.putalpha(card_mask)
    card.alpha_composite(person, (card_pad, card_pad))
    _paste_with_shadow(canvas, card, person_pos, radius=38, opacity=135)

    # Product as cutout/sticker if rembg is installed; otherwise clean product card.
    product = _try_remove_background(product_raw)
    product = _fit_contain(product, product_box)
    has_alpha_detail = product.mode == "RGBA" and product.getchannel("A").getextrema()[0] < 245
    if not has_alpha_detail:
        product_card_size = (product.size[0] + 44, product.size[1] + 44)
        product_card = Image.new("RGBA", product_card_size, (255, 255, 255, 235))
        product_card.putalpha(_rounded_mask(product_card_size, radius=36))
        product_card.alpha_composite(product.convert("RGBA"), (22, 22))
        product = product_card
    _paste_with_shadow(canvas, product, product_pos, radius=30, opacity=150)

    # Text hierarchy.
    label_font = _safe_font(max(24, int(width * 0.024)), bold=True)
    headline_font = _safe_font(max(46, int(width * (0.068 if style != "youtube_thumbnail" else 0.055))), bold=True)
    sub_font = _safe_font(max(24, int(width * 0.026)), bold=False)
    cta_font = _safe_font(max(26, int(width * 0.03)), bold=True)

    if brand_name:
        label = brand_name.upper()
    else:
        label = STYLE_LABELS.get(style, "PROMOTIONAL CREATIVE").upper()
    draw.text((text_x, text_y), label, font=label_font, fill=(255, 255, 255, 220))
    y_cursor = text_y + int(width * 0.045)

    main_headline = headline or "Promote Your Product Like a Pro"
    # Outline/shadow text
    for ox, oy in [(-2, 2), (2, 2), (0, 4)]:
        _draw_wrapped_text(draw, main_headline, (text_x + ox, y_cursor + oy), headline_font, (0, 0, 0, 145), text_w, line_spacing=4)
    y_cursor = _draw_wrapped_text(draw, main_headline, (text_x, y_cursor), headline_font, (255, 255, 255, 255), text_w, line_spacing=4)

    if subheadline:
        y_cursor += 12
        y_cursor = _draw_wrapped_text(draw, subheadline, (text_x, y_cursor), sub_font, (255, 255, 255, 225), text_w, line_spacing=8)

    if cta:
        y_cursor += 24
        bbox = draw.textbbox((0, 0), cta, font=cta_font)
        btn_w = min(text_w, bbox[2] - bbox[0] + 58)
        btn_h = bbox[3] - bbox[1] + 30
        btn = Image.new("RGBA", (btn_w, btn_h), (255, 255, 255, 240))
        btn.putalpha(_rounded_mask((btn_w, btn_h), radius=btn_h // 2))
        canvas.alpha_composite(btn, (text_x, y_cursor))
        draw = ImageDraw.Draw(canvas)
        draw.text((text_x + 29, y_cursor + 14), cta, font=cta_font, fill=(21, 19, 34, 255))

    if settings.watermark_free_plan and plan == "free":
        wm_font = _safe_font(max(18, width // 60), bold=True)
        watermark = "Made with AdFusion AI"
        wm_bbox = draw.textbbox((0, 0), watermark, font=wm_font)
        wm_w = wm_bbox[2] - wm_bbox[0] + 28
        wm_h = wm_bbox[3] - wm_bbox[1] + 18
        wm = Image.new("RGBA", (wm_w, wm_h), (0, 0, 0, 120))
        wm.putalpha(_rounded_mask((wm_w, wm_h), radius=18))
        canvas.alpha_composite(wm, (width - wm_w - 22, height - wm_h - 22))
        draw = ImageDraw.Draw(canvas)
        draw.text((width - wm_w - 8, height - wm_h - 13), watermark, font=wm_font, fill=(255, 255, 255, 220))

    out_name = f"adfusion_{uuid.uuid4().hex}.png"
    out_path = settings.storage_dir / "results" / out_name
    canvas.convert("RGB").save(out_path, quality=95, optimize=True)

    meta = {
        "width": width,
        "height": height,
        "prompt": prompt,
        "used_hf_background": bool(mode == "ai_background" and settings.enable_hf_background and settings.hf_token),
    }
    return out_path, meta
