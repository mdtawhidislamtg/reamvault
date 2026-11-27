import unittest
from PIL import Image, ImageDraw
import os
import sys
import zipfile
import io

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import doc_processor as dp


class TestDocProcessor(unittest.TestCase):
    def _sample_doc_image(self, text: str = "INVOICE 2026") -> Image.Image:
        img = Image.new("RGB", (600, 300), (245, 245, 240))
        draw = ImageDraw.Draw(img)
        draw.text((40, 110), text, fill=(10, 10, 10))
        return img

    def test_perspective_crop_and_filters(self):
        img = self._sample_doc_image()
        cropped = dp.perspective_crop(img, [(0.05, 0.05), (0.95, 0.08), (0.92, 0.95), (0.04, 0.92)])
        self.assertGreater(cropped.width, 400)
        for mode in ("original", "lighten", "magic_color", "grayscale", "bw", "eco", "remove_shadow", "enhance", "super"):
            filtered = dp.apply_scan_filter(cropped, mode=mode, brightness=5, contrast=10, detail=5)
            self.assertEqual(filtered.size, cropped.size)

    def test_id_sheet_long_image_and_book_split(self):
        img = self._sample_doc_image()
        a4 = dp.compose_id_a4_sheet(img, img)
        self.assertEqual(a4.size, (1240, 1754))
        long_img = dp.compose_long_image([img, img], spacing_px=10)
        self.assertEqual(long_img.height, 610)
        left, right = dp.split_book_spread(img)
        self.assertEqual(left.width + right.width, img.width)

    def test_ocr_pdf_merge_compress_encrypt_and_office(self):
        img = self._sample_doc_image("REAMVAULT")
        ocr = dp.run_ocr(img)
        self.assertIn("text", ocr)
        wm = dp.add_tiled_watermark(img, "CONFIDENTIAL")
        pdf_bytes = dp.export_images_to_pdf([img, wm])
        self.assertTrue(pdf_bytes.startswith(b"%PDF-"))

        merged = dp.merge_pdfs_bytes([pdf_bytes, pdf_bytes])
        self.assertTrue(merged.startswith(b"%PDF-"))
        sliced = dp.slice_pdf_bytes(merged, 1, 2)
        self.assertTrue(sliced.startswith(b"%PDF-"))
        compressed = dp.compress_pdf_bytes(merged, "compact")
        self.assertTrue(compressed.startswith(b"%PDF-"))
        encrypted = dp.encrypt_pdf_bytes(pdf_bytes, "secret123")
        self.assertTrue(encrypted.startswith(b"%PDF-"))
        self.assertIn(b"/Encrypt", encrypted)

        docx_bytes = dp.build_docx_bytes("Contract", ["Line one", "Line two"])
        with zipfile.ZipFile(io.BytesIO(docx_bytes)) as zf:
            self.assertIn("word/document.xml", zf.namelist())

        xlsx_bytes = dp.build_xlsx_bytes("Receipts", [["Vendor", "Total"], ["Harbor", "260.40"]])
        with zipfile.ZipFile(io.BytesIO(xlsx_bytes)) as zf:
            self.assertIn("xl/worksheets/sheet1.xml", zf.namelist())

        jpg_zip = dp.pdf_to_jpg_zip_bytes(merged)
        with zipfile.ZipFile(io.BytesIO(jpg_zip)) as zf:
            self.assertTrue(any(n.endswith(".jpg") for n in zf.namelist()))

        long_png = dp.pdf_to_long_image_bytes(merged)
        self.assertTrue(long_png.startswith(b"\x89PNG"))

        office_pdf = dp.office_or_text_to_pdf_bytes("Word Import", ["Paragraph one", "Paragraph two"])
        self.assertTrue(office_pdf.startswith(b"%PDF-"))

        org_pdf = dp.organize_pdf_pages_bytes(merged, [{"page_index": 1, "rotation_deg": 90}])
        self.assertTrue(org_pdf.startswith(b"%PDF-"))

    def test_pptx_multilang_ocr_cv_and_ai_helpers(self):
        pptx_bytes = dp.build_pptx_bytes("Q4 Board Deck", [["Revenue grew 18%", "Margin steady"], ["Risks & controls"]])
        with zipfile.ZipFile(io.BytesIO(pptx_bytes)) as zf:
            names = zf.namelist()
            self.assertIn("ppt/presentation.xml", names)
            self.assertIn("ppt/slides/slide1.xml", names)
            self.assertIn("ppt/slides/slide2.xml", names)

        img = self._sample_doc_image("FACTURA 2026")
        spa_ocr = dp.run_ocr(img, lang="eng+spa")
        self.assertIn("text", spa_ocr)

        cv_img = dp.apply_cv_enhancements(
            img,
            remove_creases=True,
            remove_bleed=True,
            remove_fingers=True,
            remove_moire=True,
            curve_correct=True,
        )
        self.assertEqual(cv_img.size, img.size)

        ink_img = Image.new("RGB", (60, 40), (255, 255, 255))
        draw = ImageDraw.Draw(ink_img)
        draw.line([(5, 10), (50, 10)], fill=(10, 40, 220), width=3)
        draw.line([(5, 28), (50, 28)], fill=(12, 12, 12), width=3)
        erased = dp.erase_handwriting_ink(ink_img)
        self.assertEqual(erased.getpixel((20, 10)), (255, 255, 255))
        self.assertNotEqual(erased.getpixel((20, 28)), (255, 255, 255))

        wm_cleaned = dp.remove_faint_watermark(ink_img)
        self.assertEqual(wm_cleaned.size, ink_img.size)

        restored = dp.restore_old_photo(img)
        self.assertEqual(restored.size, img.size)

        receipt = dp.extract_receipt_fields(
            "Harbor Office Supply Co.\nInvoice No: INV-2026-1189\nDate: 2026-11-24\nSubtotal: $240.00\nTax: $20.40\nTotal Paid: $260.40"
        )
        self.assertEqual(receipt["invoice_number"], "INV-2026-1189")
        self.assertEqual(receipt["total"], 260.4)
        self.assertEqual(receipt["currency"], "USD")

        tamper = dp.assess_tamper_risk(img)
        self.assertIn(tamper["assessment"], ("low_risk", "moderate_risk", "elevated_risk"))
        self.assertIn("disclaimer", tamper)


if __name__ == "__main__":
    unittest.main()
