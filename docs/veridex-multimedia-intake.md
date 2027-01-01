# Veridex multimedia intake and analysis

## Intake and receipts

Veridex recognizes common image, audio, video, document, and 3D formats. Browser intake computes SHA-256 fingerprints and metadata exposed by the browser. The browser runs the same canonical receipt engine locally, retaining full digests in exported receipts without sending filenames, fingerprints, or metadata to the hosted receipt API. The local workspace can send the file to the loopback-only analyzer service for semantic analysis. The hosted web preview remains intake-only unless the user opens the local workspace.

Limits: up to 20 files per batch and 100 MB per file. A SHA-256 digest is a content fingerprint, not proof of authorship, authenticity, safety, or correctness.

## Local analyzer

Run npm run veridex:local, then open http://127.0.0.1:4319. The local service binds only to loopback, serves the Veridex workspace, and accepts raw evidence only through its same-origin local API. It does not expose a public network listener.

Default provider: Ollama at http://127.0.0.1:11434, model name qwen2.5vl:7b. Configure VERIDEX_OLLAMA_ENDPOINT and VERIDEX_OLLAMA_MODEL to use another local endpoint/model. The model must support image input for visual analysis.

Local preparation:
- Images are analyzed by the local vision model.
- Plain text, Markdown, CSV/TSV, JSON, XML and SVG are extracted locally.
- PDFs use pdftotext when installed.
- DOCX, ODT, RTF, PPTX, XLSX, ODS and ODP use LibreOffice when installed.
- Audio uses whisper-cli and VERIDEX_WHISPER_MODEL.
- Video uses ffmpeg to sample up to eight frames. Optional audio transcription uses local Whisper.
- glTF/GLB, OBJ, ASCII STL and PLY receive structural summaries. This is not geometric correctness validation. Unsupported formats remain UNMEASURED.

Optional tools: Ollama, FFmpeg, whisper.cpp, Poppler (pdftotext), and LibreOffice. If a tool or model is absent, the relevant check stays UNMEASURED.

## Hosted adapter

Hosted analysis is disabled by default. To enable it, set VERIDEX_ANALYZER_PROVIDER=openai-compatible and VERIDEX_HOSTED_ENABLED=true in the local process environment, then set VERIDEX_HOSTED_API_KEY, VERIDEX_HOSTED_MODEL, and optionally VERIDEX_HOSTED_ENDPOINT. This explicitly transfers prepared text and/or sampled image frames to the configured service. No automatic fallback or upload occurs.

## Evidence semantics

- Deterministic fingerprint and metadata checks may PASS.
- Model observations are always INCONCLUSIVE, never PASS.
- Missing tools, unsupported formats, provider failures, malformed model output, and unavailable models remain UNMEASURED.
- Model observations are advisory, not proof of authenticity, authorship, malware safety, legal status, or factual correctness.
- Model confidence is self-reported and is not calibrated.

## Workspace and verification

The root workspace is canonical; the older /veridex/ route directs to it. The receipt API accepts JSON requests of up to 128 KB and imported receipts must supply their original observation timestamp, declared status, and checks. Inconsistent declared statuses are reported rather than silently trusted. Browser intake receipts stay available even if the hosted receipt endpoint is unreachable.

## Privacy and handling

Raw bytes are processed in local memory or temporary files. Temporary directories are removed after preprocessing. Hosted mode sends prepared text and/or sampled images only after explicit local configuration. API keys are read from the local process environment, never from browser code or source control. Review the configured provider's retention and privacy terms before enabling hosted processing.
