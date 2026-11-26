"""Clean-room Document & Image Processing Worker.

Uses legally usable open-source tools installed in the environment:
- Pillow (MIT/HPND) for perspective warp, enhancement filters, watermarking, PDF assembly
- Tesseract / pytesseract (Apache-2.0) for offline/server OCR + layout bounding boxes
- pyzbar (MIT) for QR code scanning
- Ghostscript / pure-Python ZIP-XML builders for DOCX/XLSX/PPTX/PDF utilities
"""

from __future__ import annotations

import io
import json
import math
import zipfile
from dataclasses import dataclass
from typing import Any
from xml.sax.saxutils import escape

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps
import pytesseract

try:
    from pyzbar.pyzbar import decode as qr_decode
except Exception:  # pragma: no cover
    qr_decode = None


def _solve_perspective_coeffs(
    src_pts: list[tuple[float, float]],
    dst_pts: list[tuple[float, float]],
) -> tuple[float, ...]:
    """Compute 8-coefficient perspective transform matrix mapping dst -> src for Pillow."""
    matrix = []
    rhs = []
    for (sx, sy), (dx, dy) in zip(src_pts, dst_pts):
        matrix.append([dx, dy, 1.0, 0.0, 0.0, 0.0, -sx * dx, -sx * dy])
        rhs.append(sx)
        matrix.append([0.0, 0.0, 0.0, dx, dy, 1.0, -sy * dx, -sy * dy])
        rhs.append(sy)

    # Gaussian elimination with partial pivoting (8x8 system)
    n = 8
    aug = [row + [val] for row, val in zip(matrix, rhs)]
    for col in range(n):
        pivot = max(range(col, n), key=lambda r: abs(aug[r][col]))
        aug[col], aug[pivot] = aug[pivot], aug[col]
        denom = aug[col][col]
        if abs(denom) < 1e-12:
            raise ValueError("Degenerate crop quadrilateral")
        for j in range(col, n + 1):
            aug[col][j] /= denom
        for r in range(n):
            if r != col:
                factor = aug[r][col]
                for j in range(col, n + 1):
                    aug[r][j] -= factor * aug[col][j]
    return tuple(aug[i][n] for i in range(n))


def perspective_crop(
    image: Image.Image,
    quad_norm: list[tuple[float, float]],
    out_size: tuple[int, int] | None = None,
) -> Image.Image:
    """Warp a 4-corner normalized quadrilateral [(x,y), ...] into a flat upright rectangle."""
    w, h = image.size
    src_pts = [(x * w, y * h) for x, y in quad_norm]
    if out_size is None:
        top_w = math.hypot(src_pts[1][0] - src_pts[0][0], src_pts[1][1] - src_pts[0][1])
        bot_w = math.hypot(src_pts[2][0] - src_pts[3][0], src_pts[2][1] - src_pts[3][1])
        left_h = math.hypot(src_pts[3][0] - src_pts[0][0], src_pts[3][1] - src_pts[0][1])
        right_h = math.hypot(src_pts[2][0] - src_pts[1][0], src_pts[2][1] - src_pts[1][1])
        out_w = max(64, int(round(max(top_w, bot_w))))
        out_h = max(64, int(round(max(left_h, right_h))))
    else:
        out_w, out_h = out_size

    dst_pts = [(0.0, 0.0), (float(out_w), 0.0), (float(out_w), float(out_h)), (0.0, float(out_h))]
    coeffs = _solve_perspective_coeffs(src_pts, dst_pts)
    return image.convert("RGB").transform((out_w, out_h), Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BICUBIC)


def apply_scan_filter(
    image: Image.Image,
    mode: str = "magic_color",
    brightness: int = 0,
    contrast: int = 0,
    detail: int = 0,
) -> Image.Image:
    """Apply clean-room document scan enhancement filters."""
    img = image.convert("RGB")
    if mode == "lighten":
        img = ImageEnhance.Brightness(img).enhance(1.18)
        img = ImageEnhance.Contrast(img).enhance(1.08)
    elif mode == "magic_color":
        img = ImageOps.autocontrast(img, cutoff=1)
        img = ImageEnhance.Contrast(img).enhance(1.28)
        img = ImageEnhance.Color(img).enhance(1.18)
        img = img.filter(ImageFilter.SHARPEN)
    elif mode == "grayscale":
        img = ImageOps.grayscale(img).convert("RGB")
    elif mode == "bw":
        gray = ImageOps.grayscale(img)
        thresh = max(60, min(210, 152 - brightness))
        bw = gray.point(lambda p: 255 if p > thresh else 12)
        img = bw.convert("RGB")
    elif mode == "eco":
        gray = ImageOps.grayscale(img)
        eco = gray.point(lambda p: 255 if p > 160 else min(255, int(p * 1.15 + 48)))
        img = eco.convert("RGB")
    elif mode == "remove_shadow":
        # Approximate illumination field via heavy blur & divide
        gray = ImageOps.grayscale(img)
        bg = gray.filter(ImageFilter.GaussianBlur(radius=max(8, min(img.size) // 24)))
        bg_px = bg.load()
        rgb_px = img.load()
        for y in range(img.height):
            for x in range(img.width):
                denom = max(1, bg_px[x, y])
                r, g, b = rgb_px[x, y]
                rgb_px[x, y] = (
                    min(255, int(r * 245 / denom)),
                    min(255, int(g * 245 / denom)),
                    min(255, int(b * 245 / denom)),
                )
    elif mode in ("enhance", "super"):
        img = ImageOps.autocontrast(img, cutoff=1)
        img = ImageEnhance.Sharpness(img).enhance(1.6 if mode == "super" else 1.3)
        img = ImageEnhance.Contrast(img).enhance(1.2)

    if brightness != 0:
        img = ImageEnhance.Brightness(img).enhance(max(0.4, 1.0 + brightness / 100.0))
    if contrast != 0:
        img = ImageEnhance.Contrast(img).enhance(max(0.4, 1.0 + contrast / 100.0))
    if detail > 0:
        img = ImageEnhance.Sharpness(img).enhance(1.0 + detail / 50.0)
    return img


def add_tiled_watermark(
    image: Image.Image,
    text: str,
    opacity: float = 0.22,
    angle: int = -30,
) -> Image.Image:
    """Apply non-destructive tiled anti-theft watermark across a page image."""
    base = image.convert("RGBA")
    overlay = Image.new("RGBA", base.size, (255, 255, 255, 0))
    draw = ImageDraw.Draw(overlay)
    alpha = max(16, min(220, int(opacity * 255)))
    step_x = max(180, base.width // 3)
    step_y = max(140, base.height // 4)
    for y in range(40, base.height, step_y):
        for x in range(20, base.width, step_x):
            draw.text((x, y), text, fill=(47, 91, 234, alpha))
    rotated = overlay.rotate(angle, expand=False)
    return Image.alpha_composite(base, rotated).convert("RGB")


def compose_id_a4_sheet(front: Image.Image, back: Image.Image) -> Image.Image:
    """Compose front and back ID card images centered on an A4 300-DPI-ratio canvas."""
    a4_w, a4_h = 1240, 1754
    canvas = Image.new("RGB", (a4_w, a4_h), (255, 255, 255))
    target_w = 780
    for idx, side in enumerate((front, back)):
        ratio = target_w / max(1, side.width)
        resized = side.convert("RGB").resize((target_w, int(side.height * ratio)), Image.Resampling.LANCZOS)
        x = (a4_w - resized.width) // 2
        y = 260 if idx == 0 else 940
        canvas.paste(resized, (x, y))
    return canvas


def compose_long_image(pages: list[Image.Image], spacing_px: int = 16) -> Image.Image:
    """Stitch multiple page images vertically into a single Long Image."""
    if not pages:
        raise ValueError("At least one page required")
    target_w = max(p.width for p in pages)
    scaled = []
    for p in pages:
        if p.width != target_w:
            h = int(p.height * (target_w / p.width))
            scaled.append(p.convert("RGB").resize((target_w, h), Image.Resampling.LANCZOS))
        else:
            scaled.append(p.convert("RGB"))
    total_h = sum(p.height for p in scaled) + spacing_px * (len(scaled) - 1)
    out = Image.new("RGB", (target_w, total_h), (246, 247, 249))
    y = 0
    for p in scaled:
        out.paste(p, (0, y))
        y += p.height + spacing_px
    return out


def split_book_spread(spread: Image.Image, split_ratio: float = 0.5) -> tuple[Image.Image, Image.Image]:
    """Split an open 2-page book spread into left (A) and right (B) pages."""
    w, h = spread.size
    split_x = max(1, min(w - 1, int(w * split_ratio)))
    return spread.crop((0, 0, split_x, h)), spread.crop((split_x, 0, w, h))


def run_ocr(image: Image.Image, lang: str = "eng") -> dict[str, Any]:
    """Execute real Tesseract OCR returning plain text + word bounding boxes."""
    text = pytesseract.image_to_string(image, lang=lang).strip()
    data = pytesseract.image_to_data(image, lang=lang, output_type=pytesseract.Output.DICT)
    blocks = []
    for i, word in enumerate(data.get("text", [])):
        if word.strip():
            blocks.append(
                {
                    "text": word,
                    "left": data["left"][i],
                    "top": data["top"][i],
                    "width": data["width"][i],
                    "height": data["height"][i],
                    "conf": data["conf"][i],
                }
            )
    return {"text": text, "blocks": blocks}


def decode_qr_codes(image: Image.Image) -> list[str]:
    """Decode QR/barcode payloads locally using pyzbar."""
    if qr_decode is None:
        return []
    return [item.data.decode("utf-8", errors="replace") for item in qr_decode(image)]


def export_images_to_pdf(images: list[Image.Image]) -> bytes:
    """Export clean, watermark-free multi-page PDF bytes via Pillow."""
    if not images:
        raise ValueError("Cannot export empty PDF")
    rgb = [im.convert("RGB") for im in images]
    buf = io.BytesIO()
    rgb[0].save(buf, format="PDF", save_all=True, append_images=rgb[1:], resolution=150.0)
    return buf.getvalue()


def build_docx_bytes(title: str, paragraphs: list[str]) -> bytes:
    """Generate a valid OpenXML .docx document without proprietary libraries."""
    body_xml = "".join(
        f"<w:p><w:r><w:t xml:space=\"preserve\">{escape(p)}</w:t></w:r></w:p>"
        for p in ([title] + paragraphs)
    )
    doc_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        f"<w:body>{body_xml}<w:sectPr/></w:body></w:document>"
    )
    content_types = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/word/document.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        "</Types>"
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="word/document.xml"/>'
        "</Relationships>"
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", rels)
        zf.writestr("word/document.xml", doc_xml)
    return buf.getvalue()
