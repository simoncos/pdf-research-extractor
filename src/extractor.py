#!/usr/bin/env python3
"""
PDF Research Paper Extractor - Phase 1 (Local Extraction)

Extracts structured content from research papers:
- Text (with layout preservation)
- Tables (to CSV/DataFrame)
- Figures (images)
- References (citations, DOIs)
- Metadata (title, authors, abstract)
"""

import fitz  # PyMuPDF
import pdfplumber
import pdfx
import json
import os
from pathlib import Path
from datetime import datetime
from docx import Document
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH


class ResearchPaperExtractor:
    """Extract structured content from research PDFs."""
    
    def __init__(self, pdf_path: str):
        """Initialize extractor with PDF path."""
        self.pdf_path = Path(pdf_path)
        if not self.pdf_path.exists():
            raise FileNotFoundError(f"PDF not found: {pdf_path}")
        
        self.filename = self.pdf_path.stem
        self.output_dir = self.pdf_path.parent / "output"
        self.output_dir.mkdir(exist_ok=True)
        
    def extract_all(self, save_output: bool = True, extract_figures: bool = False) -> dict:
        """Extract all content from PDF.
        
        Args:
            save_output: Save results to JSON/CSV
            extract_figures: Whether to extract images (default: False for Phase 1)
        """
        print(f"\n📄 Extracting: {self.pdf_path.name}")
        print("=" * 60)
        
        result = {
            "filename": self.filename,
            "source": str(self.pdf_path),
            "extracted_at": datetime.now().isoformat(),
            "metadata": self.extract_metadata(),
            "text": self.extract_text(),
            "tables": self.extract_tables(),
            "references": self.extract_references(),
        }
        
        # Skip figures in Phase 1
        if extract_figures:
            result["figures"] = self.extract_figures()
        else:
            result["figures"] = {"skipped": True, "note": "Phase 1: text/tables/references only"}
        
        if save_output:
            self.save_results(result)
        
        return result
    
    def extract_metadata(self) -> dict:
        """Extract PDF metadata."""
        print("\n1️⃣  Metadata:")
        
        doc = fitz.open(self.pdf_path)
        metadata = doc.metadata
        doc.close()
        
        # Filter out None/empty values
        clean_metadata = {
            k: v for k, v in metadata.items() 
            if v and v != "None"
        }
        
        print(f"   Pages: {len(fitz.open(self.pdf_path))}")
        for key, value in clean_metadata.items():
            print(f"   {key}: {value}")
        
        return clean_metadata
    
    def extract_text(self, layout: bool = True) -> dict:
        """Extract text with layout information."""
        print("\n2️⃣  Text Extraction:")
        
        doc = fitz.open(self.pdf_path)
        text_by_section = {}
        full_text = []
        
        for page_num in range(len(doc)):
            page = doc[page_num]
            
            if layout:
                # Extract with blocks (preserves layout)
                blocks = page.get_text("blocks")
                page_text = []
                for block in blocks:
                    if block[6] == 0:  # Text block (not image)
                        page_text.append(block[4])
                text_by_section[f"page_{page_num + 1}"] = "\n".join(page_text)
                full_text.extend(page_text)
            else:
                # Simple text extraction
                text = page.get_text()
                text_by_section[f"page_{page_num + 1}"] = text
                full_text.append(text)
        
        doc.close()
        
        result = {
            "full_text": "\n".join(full_text),
            "by_page": text_by_section,
            "total_pages": len(fitz.open(self.pdf_path)),
        }
        
        print(f"   Total pages: {result['total_pages']}")
        print(f"   Total characters: {len(result['full_text']):,}")
        print(f"   First 200 chars: {result['full_text'][:200]}...")
        
        return result
    
    def extract_tables(self, min_rows: int = 2, min_cols: int = 2) -> list:
        """Extract tables using pdfplumber.
        
        Args:
            min_rows: Minimum rows to consider as table
            min_cols: Minimum columns to consider as table
        """
        print("\n2️⃣  Table Extraction:")
        
        tables = []
        
        with pdfplumber.open(self.pdf_path) as pdf:
            for page_num, page in enumerate(pdf.pages):
                # Try different table detection settings
                page_tables = page.extract_tables(
                    table_settings={
                        "vertical_strategy": "lines",
                        "horizontal_strategy": "lines",
                        "explicit_vertical_lines": page.curves + page.edges,
                        "explicit_horizontal_lines": page.curves + page.edges,
                        "snap_tolerance": 3,
                        "join_tolerance": 3,
                        "edge_min_length": 3,
                    }
                )
                
                for table_num, table in enumerate(page_tables):
                    if table and len(table) >= min_rows:
                        # Check if table has meaningful content
                        cols = max(len(row) for row in table) if table else 0
                        if cols >= min_cols:
                            # Check if table has actual text (not just lines)
                            has_content = any(
                                cell and cell.strip() 
                                for row in table 
                                for cell in row
                            )
                            
                            if has_content:
                                table_data = {
                                    "page": page_num + 1,
                                    "table_number": len(tables) + 1,
                                    "rows": len(table),
                                    "cols": cols,
                                    "data": table,
                                }
                                tables.append(table_data)
                                print(f"   Page {page_num + 1}, Table {table_data['table_number']}: {len(table)} rows × {cols} cols")
        
        print(f"   Total tables found: {len(tables)}")
        
        return tables
    
    def extract_figures(self, min_size: int = 5000) -> list:
        """Extract images/figures using PyMuPDF.
        
        Args:
            min_size: Minimum image size in bytes to keep (filter out small icons)
        """
        print("\n4️⃣  Figure Extraction:")
        
        figures = []
        doc = fitz.open(self.pdf_path)
        
        for page_num in range(len(doc)):
            page = doc[page_num]
            images = page.get_images(full=True)
            
            for img_num, img in enumerate(images):
                try:
                    xref = img[0]
                    base_image = doc.extract_image(xref)
                    image_bytes = base_image["image"]
                    image_ext = base_image["ext"]
                    
                    # Filter out small images (icons, etc.)
                    if len(image_bytes) < min_size:
                        continue
                    
                    # Save image
                    img_filename = f"{self.filename}_p{page_num + 1}_fig{img_num + 1}.{image_ext}"
                    img_path = self.output_dir / img_filename
                    
                    with open(img_path, "wb") as f:
                        f.write(image_bytes)
                    
                    figures.append({
                        "page": page_num + 1,
                        "filename": img_filename,
                        "path": str(img_path),
                        "format": image_ext,
                        "size_bytes": len(image_bytes),
                    })
                    
                except Exception as e:
                    print(f"   Warning: Could not extract image on page {page_num + 1}: {e}")
        
        doc.close()
        
        print(f"   Total figures extracted: {len(figures)} (filtered: min {min_size:,} bytes)")
        for fig in figures[:5]:  # Show first 5
            print(f"   - {fig['filename']} ({fig['size_bytes']:,} bytes)")
        
        if len(figures) > 5:
            print(f"   ... and {len(figures) - 5} more")
        
        return figures
    
    def extract_references(self) -> dict:
        """Extract references using pdfx (fallback to text search)."""
        print("\n3️⃣  Reference Extraction:")
        
        try:
            # Try pdfx (specialized for references)
            # Fix: pdfx expects string path, not Path object
            p = pdfx.PDFx(str(self.pdf_path))
            metadata = p.get_metadata()
            references = p.get_references()
            
            # Fix: references might be a set or custom Reference objects
            if references:
                if isinstance(references, set):
                    references_list = list(references)
                elif isinstance(references, dict):
                    references_list = list(references.values())
                else:
                    references_list = list(references)
                
                # Convert Reference objects to strings (JSON serializable)
                references_list = [
                    str(ref) if hasattr(ref, '__class__') and ref.__class__.__name__ == 'Reference'
                    else ref
                    for ref in references_list
                ]
            else:
                references_list = []
            
            result = {
                "method": "pdfx",
                "metadata": metadata or {},
                "references": references_list,
                "count": len(references_list),
            }
            
            print(f"   Method: pdfx")
            print(f"   References found: {result['count']}")
            if references_list and len(references_list) > 0:
                print(f"   First 3 references:")
                for ref in references_list[:3]:
                    print(f"     - {ref}")
            
        except Exception as e:
            error_msg = str(e)
            print(f"   pdfx failed: {error_msg}")
            print(f"   Falling back to text search...")
            
            # Fallback: search for reference patterns in text
            text_data = self.extract_text(layout=False)
            text = text_data["full_text"]
            
            # Comprehensive pattern matching for references
            import re
            
            # DOI pattern
            doi_pattern = r'10\.\d{4,9}/[-._;()/:A-Z0-9]+'
            dois = re.findall(doi_pattern, text, re.IGNORECASE)
            
            # arXiv pattern
            arxiv_pattern = r'arXiv:\d{4}\.\d{4,5}'
            arxiv_ids = re.findall(arxiv_pattern, text, re.IGNORECASE)
            
            # URL pattern (for references)
            url_pattern = r'https?://[^\s<>"{}|\\^`\[\]]+'
            urls = re.findall(url_pattern, text)
            
            result = {
                "method": "fallback",
                "dois_found": list(set(dois)),
                "arxiv_ids_found": list(set(arxiv_ids)),
                "urls_found": list(set(urls))[:20],  # Limit to 20
                "total_dois": len(set(dois)),
                "total_arxiv": len(set(arxiv_ids)),
                "total_urls": len(set(urls)),
            }
            
            print(f"   Method: text search (fallback)")
            print(f"   DOIs found: {result['total_dois']}")
            print(f"   arXiv IDs found: {result['total_arxiv']}")
            print(f"   URLs found: {result['total_urls']}")
        
        return result
    
    def save_results(self, result: dict, export_docx: bool = True):
        """Save extraction results to JSON and optionally DOCX."""
        output_path = self.output_dir / f"{self.filename}_extracted.json"
        
        # Convert tables to serializable format
        serializable_result = result.copy()
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(serializable_result, f, indent=2, ensure_ascii=False)
        
        print(f"\n💾 Saved JSON to: {output_path}")
        
        # Also save tables as CSV
        if result["tables"]:
            import pandas as pd
            
            for table in result["tables"]:
                df = pd.DataFrame(table["data"])
                csv_path = self.output_dir / f"{self.filename}_p{table['page']}_table{table['table_number']}.csv"
                df.to_csv(csv_path, index=False, header=False)
                print(f"   Table CSV: {csv_path}")
        
        # Export to DOCX
        if export_docx:
            self.export_to_docx(result)
    
    def export_to_docx(self, result: dict):
        """Export extracted content to Microsoft Word format."""
        print("\n📝 Exporting to Word (.docx)...")
        
        doc = Document()
        
        # Title
        title = result["metadata"].get("title", result["filename"])
        doc.add_heading(title, 0)
        
        # Metadata section
        doc.add_heading("Metadata", level=1)
        for key, value in result["metadata"].items():
            if value and key not in ["creationDate", "modDate"]:
                p = doc.add_paragraph()
                p.add_run(f"{key}: ").bold = True
                p.add_run(str(value))
        
        # Abstract (first 2000 chars or until first section)
        doc.add_heading("Extracted Content", level=1)
        full_text = result["text"]["full_text"]
        
        # Try to find abstract
        abstract_start = full_text.lower().find("abstract")
        if abstract_start > 0:
            abstract_text = full_text[abstract_start:abstract_start + 2000]
            doc.add_heading("Abstract", level=2)
            doc.add_paragraph(abstract_text)
        
        # Full text by sections
        doc.add_heading("Full Text", level=2)
        
        # Split by pages for better organization
        for page_num in range(1, result["text"]["total_pages"] + 1):
            page_key = f"page_{page_num}"
            if page_key in result["text"]["by_page"]:
                page_text = result["text"]["by_page"][page_key]
                
                # Add page break every few pages
                if page_num > 1 and page_num % 5 == 0:
                    doc.add_page_break()
                
                doc.add_heading(f"Page {page_num}", level=3)
                doc.add_paragraph(page_text)
        
        # Tables section
        if result["tables"]:
            doc.add_page_break()
            doc.add_heading("Tables", level=1)
            
            for table in result["tables"]:
                doc.add_heading(f"Table {table['table_number']} (Page {table['page']})", level=2)
                
                # Create Word table
                word_table = doc.add_table(rows=table["rows"], cols=table["cols"])
                word_table.style = 'Table Grid'
                
                # Fill table data
                for i, row in enumerate(table["data"]):
                    for j, cell in enumerate(row):
                        if cell:
                            word_table.rows[i].cells[j].text = str(cell)
        
        # References section
        doc.add_page_break()
        doc.add_heading("References", level=1)
        
        refs = result["references"]
        if refs.get("method") == "pdfx" and refs.get("references"):
            for ref in refs["references"][:50]:  # Limit to 50 refs
                doc.add_paragraph(str(ref), style="List Number")
        elif refs.get("method") == "fallback":
            if refs.get("dois_found"):
                doc.add_heading("DOIs Found", level=2)
                for doi in refs["dois_found"]:
                    doc.add_paragraph(doi, style="List Number")
            if refs.get("arxiv_ids_found"):
                doc.add_heading("arXiv IDs Found", level=2)
                for arxiv_id in refs["arxiv_ids_found"]:
                    doc.add_paragraph(arxiv_id, style="List Number")
        
        # Save DOCX
        docx_path = self.output_dir / f"{self.filename}.docx"
        doc.save(str(docx_path))
        print(f"   Word document: {docx_path}")


def main():
    """Test extraction on sample papers."""
    import sys
    
    if len(sys.argv) < 2:
        print("Usage: python extractor.py <pdf_path>")
        print("\nTesting on sample papers (Phase 1: text/tables/references only)...")
        
        # Test on downloaded samples
        sample_dir = Path(__file__).parent.parent / "papers"
        samples = list(sample_dir.glob("*.pdf"))[:3]  # First 3 samples
        
        for sample in samples:
            extractor = ResearchPaperExtractor(str(sample))
            result = extractor.extract_all(save_output=True, extract_figures=False)
            
            print("\n" + "=" * 60)
            print(f"✅ Completed: {sample.name}")
            print("=" * 60)
    
    else:
        pdf_path = sys.argv[1]
        extractor = ResearchPaperExtractor(pdf_path)
        result = extractor.extract_all(save_output=True, extract_figures=False)


if __name__ == "__main__":
    main()
