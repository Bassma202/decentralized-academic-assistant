import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";

import { contracts, waitForTx } from "./blockchain.js";
import { sha256TextToBytes32, sha256FileToBytes32 } from "./fileHash.js";
import { indexContent, retrieveContext, generateAnswer } from "./rag.js";

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(cors());
app.use(express.json());

function toSerializable(value) {
  return JSON.parse(
    JSON.stringify(value, (_, item) =>
      typeof item === "bigint" ? item.toString() : item
    )
  );
}

app.get("/", (req, res) => {
  res.json({
    status: "ok",
    project: "Decentralised Academic Assistant",
    endpoints: [
      "POST /api/announcement",
      "POST /api/document",
      "POST /api/chat",
      "GET /api/announcements",
      "POST /api/acknowledge/:id",
      "GET /api/verify/:id",
    ],
  });
});

app.post("/api/announcement", async (req, res) => {
  try {
    const { title, content, category, targetGroup } = req.body;

    if (!title || !content || !category || !targetGroup) {
      return res.status(400).json({ error: "title, content, category, and targetGroup are required" });
    }

    const contentHash = sha256TextToBytes32(content);

    const txHash = await contracts.announcementLog.write.publish([
      contentHash,
      category,
      targetGroup,
    ]);

    await waitForTx(txHash);

    const count = await contracts.announcementLog.read.getAnnouncementCount();
    const announcementId = count - 1n;

    const memoryItem = indexContent({
      type: "announcement",
      title,
      content,
      targetGroup,
      onChainId: announcementId.toString(),
      hash: contentHash,
    });

    res.json({
      success: true,
      announcementId: announcementId.toString(),
      contentHash,
      txHash,
      memoryItem,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/announcements", async (req, res) => {
  try {
    const count = await contracts.announcementLog.read.getAnnouncementCount();
    const announcements = [];

    for (let i = 0n; i < count; i++) {
      const announcement = await contracts.announcementLog.read.getAnnouncement([i]);
      announcements.push(toSerializable(announcement));
    }

    res.json({ count: count.toString(), announcements });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/document", upload.single("file"), async (req, res) => {
  try {
    const { targetGroup = "all", title = "Uploaded document" } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: "file is required" });
    }

    const fileHash = sha256FileToBytes32(req.file.path);
    const originalName = req.file.originalname || path.basename(req.file.path);

    const txHash = await contracts.documentRegistry.write.register([
      fileHash,
      originalName,
      targetGroup,
    ]);

    await waitForTx(txHash);

    const count = await contracts.documentRegistry.read.getDocumentCount();
    const documentId = count - 1n;

    const memoryItem = indexContent({
      type: "document",
      title,
      content: `Document uploaded: ${originalName}. Hash: ${fileHash}`,
      targetGroup,
      onChainId: documentId.toString(),
      hash: fileHash,
    });

    res.json({
      success: true,
      documentId: documentId.toString(),
      fileName: originalName,
      fileHash,
      txHash,
      memoryItem,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/verify/:id", async (req, res) => {
  try {
    const id = BigInt(req.params.id);
    const { hash, type = "announcement" } = req.query;

    if (!hash) {
      return res.status(400).json({ error: "hash query parameter is required" });
    }

    let isValid;

    if (type === "document") {
      isValid = await contracts.documentRegistry.read.verifyDocument([id, hash]);
    } else {
      isValid = await contracts.announcementLog.read.verify([id, hash]);
    }

    res.json({ id: id.toString(), type, hash, isValid });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const { question, studentAddress } = req.body;

    if (!question || !studentAddress) {
      return res.status(400).json({ error: "question and studentAddress are required" });
    }

    const studentGroup = await contracts.roleManager.read.getGroup([studentAddress]);

    const contextItems = retrieveContext({
      question,
      studentGroup,
    });

    const response = generateAnswer({
      question,
      contextItems,
      studentGroup,
    });

    res.json({
      studentAddress,
      studentGroup,
      question,
      ...response,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/acknowledge/:id", async (req, res) => {
  res.status(501).json({
    message:
      "Acknowledgment is designed to be signed directly by the student's wallet from the frontend via MetaMask. Backend signing is intentionally not used for student identity.",
  });
});

const port = process.env.PORT || 3001;

app.listen(port, () => {
  console.log(`Backend API running on http://localhost:${port}`);
});
