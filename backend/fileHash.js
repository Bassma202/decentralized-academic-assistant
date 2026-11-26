import crypto from "node:crypto";
import fs from "node:fs";

export function sha256TextToBytes32(text) {
  return `0x${crypto.createHash("sha256").update(text).digest("hex")}`;
}

export function sha256FileToBytes32(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  return `0x${crypto.createHash("sha256").update(fileBuffer).digest("hex")}`;
}
