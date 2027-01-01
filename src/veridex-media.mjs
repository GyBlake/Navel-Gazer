const FORMATS = Object.freeze({
  image: new Set(["png","jpg","jpeg","webp","gif","avif","bmp","tif","tiff","heic","heif","svg"]),
  audio: new Set(["mp3","wav","m4a","aac","flac","ogg","opus","aiff","wma"]),
  video: new Set(["mp4","mov","m4v","webm","mkv","avi","mpeg","mpg","3gp"]),
  document: new Set(["pdf","txt","md","rtf","doc","docx","odt","csv","tsv","xls","xlsx","ods","ppt","pptx","odp","json","xml"]),
  "3d": new Set(["glb","gltf","obj","fbx","stl","ply","usdz","usd","usda","usdc","dae","3mf","blend"])
});
const mimeMap = Object.freeze({
  "image/png":"image","image/jpeg":"image","image/webp":"image","image/gif":"image","image/avif":"image","image/svg+xml":"image",
  "audio/mpeg":"audio","audio/wav":"audio","audio/mp4":"audio","audio/aac":"audio","audio/flac":"audio","audio/ogg":"audio",
  "video/mp4":"video","video/quicktime":"video","video/webm":"video","video/x-matroska":"video",
  "application/pdf":"document","text/plain":"document","text/markdown":"document","text/csv":"document","application/json":"document",
  "model/gltf-binary":"3d","model/gltf+json":"3d","model/stl":"3d"
});
export const VERIDEX_MEDIA_LIMITS = Object.freeze({ maxFileBytes: 100 * 1024 * 1024, maxFiles: 20 });
export function classifyMediaFile(file) {
  const name = typeof file?.name === "string" ? file.name : "";
  const extension = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  const mime = typeof file?.type === "string" ? file.type.toLowerCase() : "";
  const modality = Object.entries(FORMATS).find(([, extensions]) => extensions.has(extension))?.[0] ?? mimeMap[mime] ?? "unknown";
  return Object.freeze({ name, extension, mime, modality, recognized: modality !== "unknown" });
}
export function mediaEvidenceChecks({ name, classification, sha256, metadata = {}, semanticStatus = 'UNMEASURED', semanticDetail = '' }) {
  if (!name || !classification || typeof sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(sha256)) {
    throw new TypeError("A file name, classification, and SHA-256 digest are required.");
  }
  const safeId = name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "asset";
  return [
    { id: "digest-" + safeId, status: "PASS", detail: "SHA-256: " + sha256.toLowerCase() + ". Computed locally for the selected file. This fingerprint can detect later byte changes; it does not authenticate the source." },
    { id: "format-" + safeId, status: classification.recognized ? "PASS" : "INCONCLUSIVE", detail: classification.recognized ? "File type classified as " + classification.modality + " (" + (classification.extension || classification.mime || "recognized MIME") + "). This is format recognition, not content validation." : "The file type is not recognized by the current Veridex intake registry." },
    { id: "content-" + safeId, status: ["INCONCLUSIVE", "UNMEASURED"].includes(semanticStatus) ? semanticStatus : "UNMEASURED", detail: semanticDetail || "Semantic content analysis is not connected in this build. No OCR, transcription, scene understanding, document interpretation, or 3D geometry validation was performed." },
    ...(metadata.width && metadata.height ? [{ id: "dimensions-" + safeId, status: "PASS", detail: "Browser-reported image dimensions: " + metadata.width + " × " + metadata.height + " pixels." }] : []),
    ...(metadata.durationSeconds !== undefined ? [{ id: "duration-" + safeId, status: "PASS", detail: "Browser-reported media duration: " + metadata.durationSeconds.toFixed(2) + " seconds." }] : []),
    ...(metadata.textCharacters !== undefined ? [{ id: "text-length-" + safeId, status: "PASS", detail: "Plain-text character count: " + metadata.textCharacters + ". No semantic interpretation was performed." }] : [])
  ];
}
