# PDF Research Paper Extractor

Extract structured content from academic/research PDFs — text, tables, figures, and references.

## 🎯 Goal

Build a robust pipeline to extract structured content from research papers:
- **Text** — Preserving layout (sections, paragraphs, multi-column)
- **Tables** — Accurate extraction to CSV/Excel/DataFrame
- **Figures** — Images, charts, diagrams
- **References** — Citations, DOIs, arXiv links
- **Metadata** — Title, authors, abstract, publication info

---

## 📚 Library Research (2026)

### Top Recommendations

| Library | Best For | Speed | Layout | Tables | Figures | OCR | Notes |
|---------|----------|-------|--------|--------|---------|-----|-------|
| **PyMuPDF** | All-rounder | ⚡⚡⚡ | ✅ Excellent | ✅ Good | ✅ Excellent | Optional | Fastest, comprehensive |
| **pdfplumber** | Tables + Layout | ⚡⚡ | ✅ Excellent | ✅✅ Best | ✅ Good | ❌ | Visual debugging, Pandas integration |
| **pdfminer.six** | Fine-grained text | ⚡ | ✅ Detailed | ❌ Limited | ❌ Limited | ❌ | Pure Python, steep learning curve |
| **Unstructured** | Semantic chunking | ⚡⚡ | ✅✅ AI-powered | ✅ Good | ✅ Good | ✅ Built-in | RAG-ready, element-wise |
| **Nougat** | Scientific papers | ⚡ | ✅ Neural | ✅ Good | ✅ Good | ✅ Neural | Meta AI, deep learning |
| **Camelot** | Tables only | ⚡⚡ | N/A | ✅✅ Best | ❌ | ❌ | Lattice + stream modes |
| **pdfx** | References | ⚡⚡ | N/A | ❌ | ❌ | ❌ | Extract citations, DOIs |
| **GROBID** | Full paper parsing | ⚡⚡ | ✅✅ Best | ✅ Good | ✅ Good | ❌ | Java-based, industry standard |

---

## 🏗️ Proposed Architecture

### Phase 1: Core Extraction (MVP)

```
PDF Input
    ↓
PyMuPDF (primary)
    ├── Text extraction (with layout)
    ├── Images/figures
    └── Metadata
    ↓
pdfplumber (tables)
    └── Table extraction → CSV/DataFrame
    ↓
pdfx (references)
    └── Citations, DOIs, arXiv links
    ↓
Structured Output (JSON/Markdown)
```

### Phase 2: Advanced Features

- **Unstructured** — Semantic chunking for RAG
- **Nougat** — Fallback for complex scientific layouts
- **OCR** — For scanned papers (Tesseract integration)

### Phase 3: LLM Integration

- **PyMuPDF4LLM** — Markdown output optimized for LLMs
- **Chunking strategies** — Section-aware splitting
- **Embedding pipeline** — Ready for vector DB

---

## 📁 Project Structure

```
pdf-research-extractor/
├── README.md
├── requirements.txt
├── pyproject.toml
├── src/
│   ├── __init__.py
│   ├── extractor.py          # Main extraction pipeline
│   ├── text_extractor.py     # PyMuPDF text extraction
│   ├── table_extractor.py    # pdfplumber tables
│   ├── figure_extractor.py   # Image extraction
│   ├── ref_extractor.py      # pdfx references
│   └── utils/
│       ├── layout.py         # Layout analysis
│       └── formatting.py     # Output formatting
├── tests/
│   ├── test_extractor.py
│   └── samples/              # Test PDFs
├── notebooks/
│   └── exploration.ipynb     # Library comparison tests
└── examples/
    └── basic_usage.py
```

---

## 🚀 Quick Start (Planned)

```bash
# Install
pip install pdf-research-extractor

# Basic usage
from pdf_extractor import ResearchPaperExtractor

extractor = ResearchPaperExtractor("paper.pdf")
result = extractor.extract()

# Access structured content
print(result.title)
print(result.abstract)
print(result.sections)      # List of (heading, content)
print(result.tables)        # List of DataFrames
print(result.figures)       # List of images
print(result.references)    # List of citations
print(result.metadata)      # Authors, journal, DOI

# Export
result.to_json("output.json")
result.to_markdown("output.md")
```

---

## 📊 Benchmark Plan

Test on diverse paper types:
- [ ] Single-column (traditional journals)
- [ ] Multi-column (conference proceedings)
- [ ] Heavy tables (economics, statistics)
- [ ] Many figures (biology, engineering)
- [ ] Scanned papers (older archives)
- [ ] Different publishers (Elsevier, Springer, arXiv, ACM)

**Metrics:**
- Extraction accuracy (text, tables, figures)
- Processing speed (pages/second)
- Layout preservation score
- Reference extraction completeness

---

## 🔧 Development Setup

```bash
# Clone
git clone https://github.com/redpiggy-cyber/pdf-research-extractor.git
cd pdf-research-extractor

# Virtual environment
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows

# Install dependencies
pip install -e ".[dev]"

# Run tests
pytest tests/

# Test on sample papers
python examples/basic_usage.py samples/example.pdf
```

---

## 📝 License

MIT License — See [LICENSE](LICENSE) for details.

---

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repo
2. Create a feature branch
3. Add tests for new features
4. Submit a PR

---

## 📬 Contact

- **Issues:** GitHub Issues
- **Discussions:** GitHub Discussions

---

*Built with ❤️ for researchers and knowledge workers*
