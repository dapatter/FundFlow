from pathlib import Path

import fitz


FILES = [
    Path("attached_assets/Ethereal_HoldCo_Working_Capital_Note__1788504541781.pdf"),
    Path("attached_assets/Ethereal_SPV_Pref_GULF_v2__1788504541782.pdf"),
    Path("attached_assets/Ethereal_SPV_Pref_SEA_v2__1788504541782.pdf"),
    Path("attached_assets/Ethereal_SPV_Pref_US_v2_1788504541783.pdf"),
]
OUTPUT = Path(".agents/outputs/ethereal-investment-pdfs")
OUTPUT.mkdir(parents=True, exist_ok=True)

for pdf_path in FILES:
    document = fitz.open(pdf_path)
    print(f"{pdf_path.name}: {document.page_count} page(s)")
    for page_number, page in enumerate(document, start=1):
        pixmap = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
        output_path = OUTPUT / f"{pdf_path.stem}-page-{page_number}.png"
        pixmap.save(output_path)
        print(f"  {output_path}")