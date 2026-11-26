"""Clean-room Document & Image Processing Worker.

Uses legally usable open-source tools installed in the environment:
- Pillow (MIT/HPND) for perspective warp, enhancement filters, watermarking, PDF assembly
- Tesseract / pytesseract (Apache-2.0) for OCR + layout bounding boxes
- pyzbar (MIT) for QR code scanning
- Ghostscript CLI + pure-Python ZIP-XML builders for PDF merge/split/compress/encrypt & DOCX/XLSX/PPTX
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import math
import os
import subprocess
import sys
import tempfile
import zipfile
from typing import Any
from xml.sax.saxutils import escape

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps
import pytesseract

import re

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


def _flatten_background(img: Image.Image) -> Image.Image:
    """Normalize uneven shadow/bleed illumination against local blurred paper estimation."""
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
    return img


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
        img = _flatten_background(img)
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


def _run_gs(args: list[str]) -> None:
    proc = subprocess.run(["gs", "-dBATCH", "-dNOPAUSE", "-q", "-sDEVICE=pdfwrite", *args], capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        raise RuntimeError(f"Ghostscript failed: {proc.stderr.strip()}")


def merge_pdfs_bytes(pdf_blobs: list[bytes]) -> bytes:
    """Merge multiple PDF byte payloads into one combined PDF."""
    with tempfile.TemporaryDirectory() as tmp:
        in_paths = []
        for idx, blob in enumerate(pdf_blobs):
            p = os.path.join(tmp, f"in_{idx}.pdf")
            with open(p, "wb") as f:
                f.write(blob)
            in_paths.append(p)
        out_p = os.path.join(tmp, "merged.pdf")
        _run_gs([f"-sOutputFile={out_p}", *in_paths])
        with open(out_p, "rb") as f:
            return f.read()


def slice_pdf_bytes(pdf_blob: bytes, first_page: int, last_page: int) -> bytes:
    """Extract or split a contiguous page range (1-based inclusive) from a PDF."""
    with tempfile.TemporaryDirectory() as tmp:
        in_p = os.path.join(tmp, "in.pdf")
        out_p = os.path.join(tmp, "out.pdf")
        with open(in_p, "wb") as f:
            f.write(pdf_blob)
        _run_gs([f"-dFirstPage={max(1, first_page)}", f"-dLastPage={max(1, last_page)}", f"-sOutputFile={out_p}", in_p])
        with open(out_p, "rb") as f:
            return f.read()


def compress_pdf_bytes(pdf_blob: bytes, preset: str = "ebook") -> bytes:
    """Compress PDF using Ghostscript PDFSETTINGS (/screen, /ebook, /printer)."""
    setting = {"compact": "/screen", "balanced": "/ebook", "hd": "/printer"}.get(preset, "/ebook")
    with tempfile.TemporaryDirectory() as tmp:
        in_p = os.path.join(tmp, "in.pdf")
        out_p = os.path.join(tmp, "compressed.pdf")
        with open(in_p, "wb") as f:
            f.write(pdf_blob)
        _run_gs([f"-dPDFSETTINGS={setting}", "-dCompatibilityLevel=1.4", f"-sOutputFile={out_p}", in_p])
        with open(out_p, "rb") as f:
            return f.read()


def encrypt_pdf_bytes(pdf_blob: bytes, password: str) -> bytes:
    """Encrypt PDF with an opening user password and owner password."""
    with tempfile.TemporaryDirectory() as tmp:
        in_p = os.path.join(tmp, "in.pdf")
        out_p = os.path.join(tmp, "encrypted.pdf")
        with open(in_p, "wb") as f:
            f.write(pdf_blob)
        _run_gs([
            f"-sOwnerPassword={password}-owner",
            f"-sUserPassword={password}",
            "-dEncryptionR=3",
            "-dKeyLength=128",
            f"-sOutputFile={out_p}",
            in_p,
        ])
        with open(out_p, "rb") as f:
            return f.read()


def pdf_to_jpg_zip_bytes(pdf_blob: bytes) -> bytes:
    """Render each page of a PDF to high-res JPEG using Ghostscript and bundle into a ZIP."""
    with tempfile.TemporaryDirectory() as tmp:
        in_p = os.path.join(tmp, "in.pdf")
        out_tpl = os.path.join(tmp, "page-%03d.jpg")
        with open(in_p, "wb") as f:
            f.write(pdf_blob)
        proc = subprocess.run(
            ["gs", "-dBATCH", "-dNOPAUSE", "-q", "-sDEVICE=jpeg", "-r150", f"-sOutputFile={out_tpl}", in_p],
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode != 0:
            raise RuntimeError(f"Ghostscript JPG render failed: {proc.stderr.strip()}")
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
            for name in sorted(os.listdir(tmp)):
                if name.endswith(".jpg"):
                    zf.write(os.path.join(tmp, name), arcname=name)
        return buf.getvalue()


def pdf_to_long_image_bytes(pdf_blob: bytes) -> bytes:
    """Render each PDF page to PNG via Ghostscript and stitch into a vertical Long Image."""
    with tempfile.TemporaryDirectory() as tmp:
        in_p = os.path.join(tmp, "in.pdf")
        out_tpl = os.path.join(tmp, "page-%03d.png")
        with open(in_p, "wb") as f:
            f.write(pdf_blob)
        proc = subprocess.run(
            ["gs", "-dBATCH", "-dNOPAUSE", "-q", "-sDEVICE=png16m", "-r120", f"-sOutputFile={out_tpl}", in_p],
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode != 0:
            raise RuntimeError(f"Ghostscript PNG render failed: {proc.stderr.strip()}")
        pages = [Image.open(os.path.join(tmp, n)) for n in sorted(os.listdir(tmp)) if n.endswith(".png")]
        long_im = compose_long_image(pages)
        out = io.BytesIO()
        long_im.save(out, format="PNG")
        return out.getvalue()


def office_or_text_to_pdf_bytes(title: str, lines: list[str]) -> bytes:
    """Render Office/TXT extracted text lines cleanly onto multi-page PDF via Pillow."""
    page_w, page_h = 1240, 1754
    pages: list[Image.Image] = []
    img = Image.new("RGB", (page_w, page_h), (255, 255, 255))
    draw = ImageDraw.Draw(img)
    draw.text((80, 80), title, fill=(20, 23, 28))
    y = 140
    for line in lines or ["Document converted to PDF."]:
        if y > page_h - 100:
            pages.append(img)
            img = Image.new("RGB", (page_w, page_h), (255, 255, 255))
            draw = ImageDraw.Draw(img)
            y = 80
        draw.text((80, y), line[:110], fill=(40, 46, 56))
        y += 32
    pages.append(img)
    return export_images_to_pdf(pages)


def organize_pdf_pages_bytes(pdf_blob: bytes, page_ops: list[dict[str, int]]) -> bytes:
    """Reorder, keep/delete, and rotate PDF pages via Ghostscript page rendering + PDF reassembly."""
    with tempfile.TemporaryDirectory() as tmp:
        in_p = os.path.join(tmp, "in.pdf")
        out_tpl = os.path.join(tmp, "page-%03d.png")
        with open(in_p, "wb") as f:
            f.write(pdf_blob)
        proc = subprocess.run(
            ["gs", "-dBATCH", "-dNOPAUSE", "-q", "-sDEVICE=png16m", "-r150", f"-sOutputFile={out_tpl}", in_p],
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode != 0:
            raise RuntimeError(f"Ghostscript page render failed: {proc.stderr.strip()}")
        src_files = sorted(n for n in os.listdir(tmp) if n.endswith(".png"))
        out_pages: list[Image.Image] = []
        for op in page_ops:
            idx = int(op.get("page_index", 0))
            rot = int(op.get("rotation_deg", 0))
            if 0 <= idx < len(src_files):
                im = Image.open(os.path.join(tmp, src_files[idx]))
                if rot in (90, 180, 270):
                    im = im.rotate(-rot, expand=True)
                out_pages.append(im)
        if not out_pages:
            out_pages = [Image.open(os.path.join(tmp, n)) for n in src_files]
        return export_images_to_pdf(out_pages)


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


def build_xlsx_bytes(sheet_name: str, rows: list[list[str]]) -> bytes:
    """Generate a valid minimal OpenXML .xlsx workbook."""
    row_xml = []
    for r_idx, row in enumerate(rows or [["Document Export"]], start=1):
        cells = "".join(
            f'<c r="{chr(65 + c_idx)}{r_idx}" t="inlineStr"><is><t>{escape(str(val))}</t></is></c>'
            for c_idx, val in enumerate(row[:26])
        )
        row_xml.append(f'<row r="{r_idx}">{cells}</row>')

    sheet_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f'<sheetData>{"".join(row_xml)}</sheetData></worksheet>'
    )
    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        f'<sheets><sheet name="{escape(sheet_name[:31])}" sheetId="1" r:id="rId1"/></sheets></workbook>'
    )
    wb_rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        '</Relationships>'
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        '</Relationships>'
    )
    content_types = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        '</Types>'
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", rels)
        zf.writestr("xl/workbook.xml", workbook_xml)
        zf.writestr("xl/_rels/workbook.xml.rels", wb_rels)
        zf.writestr("xl/worksheets/sheet1.xml", sheet_xml)
    return buf.getvalue()


def build_pptx_bytes(title: str, slide_blocks: list[list[str]]) -> bytes:
    """Generate a valid OpenXML .pptx presentation without proprietary libraries."""
    blocks = slide_blocks or [[title, "Exported watermark-free by DocScanner Suite"]]
    content_overrides = [
        '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
    ]
    pres_rels = []
    sld_ids = []
    slide_files: list[tuple[str, str]] = []

    for idx, lines in enumerate(blocks, start=1):
        r_id = f"rId{idx}"
        content_overrides.append(
            f'<Override PartName="/ppt/slides/slide{idx}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'
        )
        pres_rels.append(
            f'<Relationship Id="{r_id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide{idx}.xml"/>'
        )
        sld_ids.append(f'<p:sldId id="{255 + idx}" r:id="{r_id}"/>')
        paras = "".join(
            f'<a:p><a:r><a:rPr lang="en-US" sz="1800"/><a:t>{escape(line[:180])}</a:t></a:r></a:p>'
            for line in lines
        )
        slide_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
            'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
            '<p:cSld><p:spTree>'
            '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
            '<p:grpSpPr><a:xfrm/></p:grpSpPr>'
            '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Content"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="457200" y="457200"/><a:ext cx="8229600" cy="5943600"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>'
            f'<p:txBody><a:bodyPr/><a:lstStyle/>{paras}</p:txBody></p:sp>'
            '</p:spTree></p:cSld></p:sld>'
        )
        slide_files.append((f"ppt/slides/slide{idx}.xml", slide_xml))

    content_types = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        f'{"".join(content_overrides)}</Types>'
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>'
        '</Relationships>'
    )
    presentation_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
        f'<p:sldIdLst>{"".join(sld_ids)}</p:sldIdLst>'
        '<p:sldSz cx="9144000" cy="6858000" type="screen4x3"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'
    )
    presentation_rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        f'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">{"".join(pres_rels)}</Relationships>'
    )

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", rels)
        zf.writestr("ppt/presentation.xml", presentation_xml)
        zf.writestr("ppt/_rels/presentation.xml.rels", presentation_rels)
        for path, body in slide_files:
            zf.writestr(path, body)
    return buf.getvalue()


def apply_cv_enhancements(
    image: Image.Image,
    remove_creases: bool = False,
    remove_bleed: bool = False,
    remove_fingers: bool = False,
    remove_moire: bool = False,
    curve_correct: bool = False,
) -> Image.Image:
    """Apply non-destructive CV restoration passes (dewarp, bleed/crease flatten, border finger removal, descreening)."""
    img = image.convert("RGB")
    if curve_correct:
        w, h = img.size
        strips = 16
        out = Image.new("RGB", (w, h), (255, 255, 255))
        strip_w = max(1, w // strips)
        for s in range(strips):
            x0 = s * strip_w
            x1 = w if s == strips - 1 else (s + 1) * strip_w
            norm_x = ((x0 + x1) / 2.0) / max(1, w) - 0.5
            dy = int(round((norm_x * norm_x) * 0.04 * h))
            slice_im = img.crop((x0, 0, x1, h))
            out.paste(slice_im, (x0, -dy))
        img = out
    if remove_creases or remove_bleed:
        img = _flatten_background(img)
        if remove_bleed:
            gray = ImageOps.grayscale(img)
            cleaned = gray.point(lambda p: 255 if p > 188 else p)
            img = cleaned.convert("RGB")
    if remove_fingers:
        w, h = img.size
        px = img.load()
        margin_x = max(8, int(w * 0.16))
        margin_y = max(8, int(h * 0.16))
        for y in range(h):
            in_edge_y = y < margin_y or y >= h - margin_y
            for x in range(w):
                if x < margin_x or x >= w - margin_x or in_edge_y:
                    r, g, b = px[x, y]
                    if r > 95 and g > 40 and b > 20 and r > g and r > b and (r - g) > 15:
                        px[x, y] = (248, 249, 251)
    if remove_moire:
        img = img.filter(ImageFilter.GaussianBlur(radius=0.8)).filter(ImageFilter.UnsharpMask(radius=1.2, percent=135, threshold=3))
    return img


def erase_handwriting_ink(image: Image.Image) -> Image.Image:
    """Erase blue/red/purple handwritten ink while keeping neutral dark printed text intact."""
    img = image.convert("RGB")
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b = px[x, y]
            chroma = max(r, g, b) - min(r, g, b)
            # Clear saturated chromatic pen ink or pale pencil notes while retaining crisp black print
            if chroma > 28 or min(r, g, b) > 175:
                px[x, y] = (255, 255, 255)
    return img


def remove_faint_watermark(image: Image.Image) -> Image.Image:
    """Suppress faint tinted/gray watermark overlays while preserving bold foreground ink."""
    img = image.convert("RGB")
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b = px[x, y]
            lum = (299 * r + 587 * g + 114 * b) // 1000
            chroma = max(r, g, b) - min(r, g, b)
            if lum > 150 or (chroma > 22 and lum > 110):
                px[x, y] = (255, 255, 255)
    return ImageEnhance.Sharpness(img).enhance(1.3)


def restore_old_photo(image: Image.Image) -> Image.Image:
    """Reduce scratches/dust and restore contrast & clarity on aged photographs."""
    img = image.convert("RGB").filter(ImageFilter.MedianFilter(size=3))
    img = ImageOps.autocontrast(img, cutoff=2)
    img = ImageEnhance.Color(img).enhance(1.15)
    return ImageEnhance.Sharpness(img).enhance(1.25)


def extract_receipt_fields(raw_text: str) -> dict[str, Any]:
    """Extract structured invoice/receipt metadata from recognized OCR text."""
    lines = [l.strip() for l in raw_text.splitlines() if l.strip()]
    vendor = next((l for l in lines if not re.search(r"invoice|receipt|total|date|tax|subtotal", l, re.I)), lines[0] if lines else None)
    if vendor:
        vendor = re.sub(r"^vendor\s*:\s*", "", vendor, flags=re.I)
    inv_m = re.search(r"(?:invoice|inv|ref)[\s#:No.-]*([A-Z0-9-]{4,})", raw_text, re.I)
    date_m = re.search(r"\b(20\d{2}[-/]\d{2}[-/]\d{2}|[A-Za-z]+\s+\d{1,2},\s+20\d{2})\b", raw_text)
    sub_m = re.search(r"\bsubtotal\b[\s:$]*([\d,]+\.\d{2})", raw_text, re.I)
    tax_m = re.search(r"\btax\b[^:\d]*[\s:$]*([\d,]+\.\d{2})", raw_text, re.I)
    tot_m = re.search(r"\b(?:total\s*paid|grand\s*total|total)\b[\s:$]*([\d,]+\.\d{2})", raw_text, re.I)
    return {
        "vendor": vendor,
        "invoice_number": inv_m.group(1) if inv_m else None,
        "date": date_m.group(1) if date_m else None,
        "subtotal": float(sub_m.group(1).replace(",", "")) if sub_m else None,
        "tax": float(tax_m.group(1).replace(",", "")) if tax_m else None,
        "total": float(tot_m.group(1).replace(",", "")) if tot_m else None,
        "currency": "USD" if "$" in raw_text else "UNKNOWN",
    }


def assess_tamper_risk(image: Image.Image) -> dict[str, Any]:
    """Compute Error Level Analysis (ELA) recompression residual signal to flag splice/tamper risk."""
    rgb = image.convert("RGB")
    buf = io.BytesIO()
    rgb.save(buf, format="JPEG", quality=85)
    buf.seek(0)
    recomp = Image.open(buf).convert("RGB")
    diff = ImageChops.difference(rgb, recomp)
    vals = [sum(px) / 3.0 for px in diff.getdata()]
    mean_diff = sum(vals) / max(1, len(vals))
    max_diff = max(vals) if vals else 0.0
    ratio = max_diff / max(0.5, mean_diff)
    assessment = "elevated_risk" if ratio > 24.0 else "moderate_risk" if ratio > 12.0 else "low_risk"
    return {
        "assessment": assessment,
        "ela_mean_diff": round(mean_diff, 3),
        "ela_max_diff": round(max_diff, 3),
        "anomaly_ratio": round(ratio, 2),
        "disclaimer": "Error Level Analysis risk indicator only — not forensic or legal proof.",
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument(
        "command",
        choices=[
            "ocr", "docx", "xlsx", "pptx", "compress_pdf", "encrypt_pdf", "merge_pdf",
            "slice_pdf", "pdf_to_jpg_zip", "pdf_to_long_image", "office_to_pdf", "organize_pdf",
            "cv_enhance", "test_erase", "watermark_remove", "photo_restore", "tamper_check", "receipt_extract",
        ],
    )
    args = ap.parse_args()
    payload = json.loads(sys.stdin.read())
    if args.command == "docx":
        out = build_docx_bytes(payload.get("title", "Document"), payload.get("paragraphs", []))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "xlsx":
        out = build_xlsx_bytes(payload.get("sheet", "Sheet1"), payload.get("rows", []))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "pptx":
        out = build_pptx_bytes(payload.get("title", "Presentation"), payload.get("slides", []))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "compress_pdf":
        out = compress_pdf_bytes(base64.b64decode(payload["pdf_base64"]), payload.get("preset", "balanced"))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "encrypt_pdf":
        out = encrypt_pdf_bytes(base64.b64decode(payload["pdf_base64"]), payload["password"])
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "merge_pdf":
        blobs = [base64.b64decode(b) for b in payload["pdfs_base64"]]
        out = merge_pdfs_bytes(blobs)
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "slice_pdf":
        out = slice_pdf_bytes(base64.b64decode(payload["pdf_base64"]), int(payload.get("first_page", 1)), int(payload.get("last_page", 1)))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "pdf_to_jpg_zip":
        out = pdf_to_jpg_zip_bytes(base64.b64decode(payload["pdf_base64"]))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "pdf_to_long_image":
        out = pdf_to_long_image_bytes(base64.b64decode(payload["pdf_base64"]))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "office_to_pdf":
        out = office_or_text_to_pdf_bytes(payload.get("title", "Document"), payload.get("lines", []))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "organize_pdf":
        out = organize_pdf_pages_bytes(base64.b64decode(payload["pdf_base64"]), payload.get("page_ops", []))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command in ("cv_enhance", "test_erase", "watermark_remove", "photo_restore", "tamper_check"):
        im = Image.open(io.BytesIO(base64.b64decode(payload["image_base64"])))
        if args.command == "tamper_check":
            print(json.dumps(assess_tamper_risk(im)))
        else:
            if args.command == "cv_enhance":
                res_im = apply_cv_enhancements(
                    im,
                    remove_creases=bool(payload.get("remove_creases")),
                    remove_bleed=bool(payload.get("remove_bleed")),
                    remove_fingers=bool(payload.get("remove_fingers")),
                    remove_moire=bool(payload.get("remove_moire")),
                    curve_correct=bool(payload.get("curve_correct")),
                )
            elif args.command == "test_erase":
                res_im = erase_handwriting_ink(im)
            elif args.command == "watermark_remove":
                res_im = remove_faint_watermark(im)
            else:
                res_im = restore_old_photo(im)
            b = io.BytesIO()
            res_im.save(b, format="PNG")
            out = b.getvalue()
            print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "receipt_extract":
        print(json.dumps({"fields": extract_receipt_fields(str(payload.get("text", "")))}))


if __name__ == "__main__":
    main()
