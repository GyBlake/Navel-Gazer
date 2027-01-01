import test from "node:test";
import assert from "node:assert/strict";
import { classifyMediaFile, mediaEvidenceChecks, VERIDEX_MEDIA_LIMITS } from "../src/veridex-media.mjs";

test("Veridex recognizes common image, audio, video, document, and 3D formats", () => {
  for (const [name, modality] of [
    ["portrait.webp","image"],["recording.wav","audio"],["clip.mp4","video"],
    ["brief.pdf","document"],["scene.glb","3d"],["model.obj","3d"]
  ]) assert.equal(classifyMediaFile({ name, type: "" }).modality, modality);
  assert.equal(classifyMediaFile({ name: "mystery.bin", type: "application/octet-stream" }).recognized, false);
});

test("media checks never claim semantic analysis when no analyzer ran", () => {
  const checks = mediaEvidenceChecks({
    name: "clip.mp4", classification: classifyMediaFile({ name: "clip.mp4", type: "video/mp4" }),
    sha256: "a".repeat(64), metadata: { durationSeconds: 12.5 }
  });
  assert.equal(checks.find(check => check.id.startsWith("content-")).status, "UNMEASURED");
  assert.equal(checks.find(check => check.id.startsWith("digest-")).status, "PASS");
  assert.ok(checks.some(check => check.id.startsWith("duration-")));
});

test("media intake limits are explicit and bounded", () => {
  assert.equal(VERIDEX_MEDIA_LIMITS.maxFiles, 20);
  assert.equal(VERIDEX_MEDIA_LIMITS.maxFileBytes, 100 * 1024 * 1024);
});

test("a completed model analysis is recorded as INCONCLUSIVE, never PASS", () => {
  const checks = mediaEvidenceChecks({
    name: "image.png", classification: classifyMediaFile({name:"image.png",type:"image/png"}),
    sha256: "b".repeat(64), semanticStatus: "INCONCLUSIVE", semanticDetail: "Model observations are advisory."
  });
  const content = checks.find(check => check.id.startsWith("content-"));
  assert.equal(content.status, "INCONCLUSIVE");
  assert.match(content.detail, /advisory/);
});

test('intake receipts preserve the complete content fingerprint, not just a claim of hashing',()=>{
 const digest='01'.repeat(32);
 const checks=mediaEvidenceChecks({name:'note.txt',classification:classifyMediaFile({name:'note.txt'}),sha256:digest});
 assert.ok(checks[0].detail.includes(digest));
 assert.equal(checks[0].status,'PASS');
});
