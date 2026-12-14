# Veridex multimedia intake

Status: local-first file intake implemented; semantic modality analyzers are not yet connected.

## Supported intake classes

The browser intake recognizes common image, audio, video, document, and 3D file extensions and MIME types. The extension registry lives in `src/veridex-media.mjs`.

| Modality | Current extraction |
|---|---|
| Images | File name/type/size, SHA-256 digest, browser-reported dimensions when decodable |
| Audio | File name/type/size, SHA-256 digest, browser-reported duration when decodable |
| Video | File name/type/size, SHA-256 digest, browser-reported duration and frame dimensions when decodable |
| Documents | File name/type/size, SHA-256 digest; character count for small plain-text, Markdown, CSV/TSV, JSON, and XML files |
| 3D assets | File name/type/size, SHA-256 digest, recognized format label |

The intake accepts up to 20 files per batch and 100 MB per file. File bytes are read in the browser and are not uploaded by the intake workflow. A SHA-256 digest is a content fingerprint, not proof of authorship, authenticity, safety, or correctness.

## Verification semantics

Every asset receives:
- `PASS` for successful local SHA-256 fingerprint computation.
- `PASS` for registry-based file-type recognition, or `INCONCLUSIVE` when the type is unknown.
- `UNMEASURED` for semantic content analysis until a real analyzer is configured and actually runs.
- Optional `PASS` checks for metadata the browser exposes (dimensions, duration, or plain-text character count).

A file-type label is not a file parser. Browser metadata is not semantic understanding. This build does not perform OCR, image/object recognition, transcription, audio understanding, video scene/frame analysis, document semantic extraction, malware scanning, or 3D geometry/scene validation. Those outcomes must remain unmeasured until modality-specific analyzers and their provenance contracts are implemented.

## Privacy and limits

The browser computes hashes and metadata locally. The resulting compact receipt is sent to the existing Veridex API for structural receipt validation; raw file bytes are not sent. The receipt may include file names, sizes, MIME labels, metadata, and hashes. Users should avoid sensitive file names if they do not want them included in an exported receipt.

## Next implementation gate

Add independently testable analyzer adapters per modality, each reporting analyzer identity/version, input digest, extraction method, timestamps, derived artifacts, and per-check limitations. Do not upgrade any `UNMEASURED` semantic check to `PASS` unless an analyzer actually ran and its result passed a named contract.
