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


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument(
        "command",
        choices=["ocr", "docx", "xlsx", "compress_pdf", "encrypt_pdf", "merge_pdf", "slice_pdf", "pdf_to_jpg_zip", "pdf_to_long_image", "office_to_pdf", "organize_pdf"],
    )
    args = ap.parse_args()
    payload = json.loads(sys.stdin.read())
    if args.command == "docx":
        out = build_docx_bytes(payload.get("title", "Document"), payload.get("paragraphs", []))
        print(json.dumps({"base64": base64.b64encode(out).decode(), "size": len(out)}))
    elif args.command == "xlsx":
        out = build_xlsx_bytes(payload.get("sheet", "Sheet1"), payload.get("rows", []))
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


if __name__ == "__main__":
    main()
