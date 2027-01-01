# Veridex analyzer architecture

## Default: local-first

Analysis runs in the local Node runtime. The default provider is Ollama at http://127.0.0.1:11434. The default model name is qwen2.5vl:7b and is configurable through VERIDEX_OLLAMA_MODEL. The analyzer never silently falls back to a hosted provider.

## Optional hosted adapter

An OpenAI-compatible Chat Completions adapter is available only when explicitly selected with provider openai-compatible and hostedEnabled true. Credentials are read from the local process environment using VERIDEX_HOSTED_API_KEY and VERIDEX_HOSTED_MODEL. They are never embedded in browser code, source control, or receipts. Selecting hosted analysis is an explicit data-transfer decision. The local browser requests per-batch confirmation before sending prepared evidence to an enabled hosted adapter. Image payloads use the detected supported image MIME type; unsupported formats remain UNMEASURED.

## Modality preparation

- Images: passed to a local vision model as base64 image input.
- Plain text, Markdown, CSV, TSV, JSON, XML and SVG: read locally and passed as text.
- PDF: extracted locally with pdftotext, when installed.
- DOCX, ODT, RTF, PPTX, XLSX, ODS and ODP: extracted locally with LibreOffice, when installed.
- Audio: transcribed locally with whisper-cli and a user-provided Whisper model.
- Video: sampled locally with ffmpeg (up to eight frames); optional audio transcription uses local Whisper.
- 3D: structural summaries are extracted locally from glTF/GLB, OBJ, ASCII STL and PLY. Unsupported formats remain UNMEASURED.

Optional tools: Ollama (ollama pull qwen2.5vl:7b), FFmpeg, whisper.cpp (set VERIDEX_WHISPER_MODEL), Poppler (pdftotext), and LibreOffice.

## Evidence semantics

A model response is always INCONCLUSIVE, never PASS. PASS remains reserved for deterministic checks with explicit criteria. Missing tools, unsupported formats, provider failures, malformed output, or unavailable models remain UNMEASURED. Model observations are advisory and cannot establish authorship, authenticity, malware safety, legal status, or factual correctness. Model confidence is self-reported and is not calibrated.

## API

Use createVeridexAnalyzer({ provider: 'ollama' }) for local analysis. Hosted analysis requires explicit provider selection, hostedEnabled true, and a locally configured API key/model. analyze({ name, mime, modality, bytes }) returns a versioned result with SHA-256, provider/model provenance, preparation method, observations, confidence and limitations.

## Privacy

Raw bytes are processed in local memory or temporary files; temporary directories are removed after preprocessing. Hosted analysis transmits prepared text and/or sampled images to the configured endpoint only after explicit hosted-provider selection. Credentials must never be placed in client-side code. Review the configured provider's retention and privacy terms before enabling hosted processing.
