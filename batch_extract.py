#!/usr/bin/env python3
"""Batch extract all PDFs and generate DOCX for evaluation."""

import sys
from pathlib import Path
from src.extractor import ResearchPaperExtractor

def main():
    papers_dir = Path(__file__).parent / "papers"
    pdfs = list(papers_dir.glob("*.pdf"))
    
    print(f"\n📚 Batch Processing {len(pdfs)} PDFs\n")
    print("=" * 60)
    
    results = {
        "success": [],
        "failed": [],
        "total_pages": 0,
        "total_tables": 0,
        "total_dois": 0,
    }
    
    for i, pdf in enumerate(pdfs, 1):
        print(f"\n[{i}/{len(pdfs)}] Processing: {pdf.name}")
        print("-" * 60)
        
        try:
            extractor = ResearchPaperExtractor(str(pdf))
            result = extractor.extract_all(save_output=True, extract_figures=False)
            
            # Track stats
            results["success"].append(pdf.name)
            results["total_pages"] += result["text"]["total_pages"]
            results["total_tables"] += len(result["tables"])
            results["total_dois"] += result["references"].get("total_dois", 0)
            
            print(f"✅ Success: {pdf.name}")
            
        except Exception as e:
            results["failed"].append((pdf.name, str(e)))
            print(f"❌ Failed: {pdf.name} - {e}")
    
    # Summary
    print("\n" + "=" * 60)
    print("📊 BATCH PROCESSING SUMMARY")
    print("=" * 60)
    print(f"Total PDFs: {len(pdfs)}")
    print(f"✅ Successful: {len(results['success'])}")
    print(f"❌ Failed: {len(results['failed'])}")
    print(f"Total Pages: {results['total_pages']}")
    print(f"Total Tables: {results['total_tables']}")
    print(f"Total DOIs: {results['total_dois']}")
    
    if results["failed"]:
        print("\n❌ Failed Files:")
        for name, error in results["failed"]:
            print(f"  - {name}: {error}")
    
    print("\n✅ Output files in: papers/output/")
    print("   - *.json (structured data)")
    print("   - *.docx (Word documents for evaluation)")
    print("   - *_table*.csv (table data)")
    
    return results

if __name__ == "__main__":
    main()
