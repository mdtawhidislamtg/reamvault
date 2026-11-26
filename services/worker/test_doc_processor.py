import unittest
from PIL import Image, ImageDraw
import sys
import zipfile
import io

sys.path.insert(0, "/root/doc-scanner-replica/services/worker")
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

    def test_ocr_pdf_watermark_and_docx(self):
        img = self._sample_doc_image("DOCSCANNER")
        ocr = dp.run_ocr(img)
        self.assertIn("text", ocr)
        wm = dp.add_tiled_watermark(img, "CONFIDENTIAL")
        self.assertEqual(wm.size, img.size)
        pdf_bytes = dp.export_images_to_pdf([img, wm])
        self.assertTrue(pdf_bytes.startswith(b"%PDF-"))
        docx_bytes = dp.build_docx_bytes("Contract", ["Line one", "Line two"])
        with zipfile.ZipFile(io.BytesIO(docx_bytes)) as zf:
            self.assertIn("word/document.xml", zf.namelist())


if __name__ == "__main__":
    unittest.main()
