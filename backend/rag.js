import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const MEMORY_FILE = path.join(DATA_DIR, "memory.json");

function ensureMemoryFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(MEMORY_FILE)) {
    fs.writeFileSync(MEMORY_FILE, JSON.stringify([], null, 2));
  }
}

function readMemory() {
  ensureMemoryFile();
  return JSON.parse(fs.readFileSync(MEMORY_FILE, "utf8"));
}

function writeMemory(memory) {
  ensureMemoryFile();
  fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2));
}

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function scoreText(query, text) {
  const queryWords = tokenize(query);
  const textWords = tokenize(text);
  let score = 0;

  for (const word of queryWords) {
    if (textWords.includes(word)) {
      score++;
    }
  }

  return score;
}

export function indexContent({ type, title, content, targetGroup, onChainId, hash }) {
  const memory = readMemory();

  const item = {
    id: memory.length,
    type,
    title,
    content,
    targetGroup,
    onChainId,
    hash,
    createdAt: new Date().toISOString(),
  };

  memory.push(item);
  writeMemory(memory);

  return item;
}

export function retrieveContext({ question, studentGroup }) {
  const memory = readMemory();

  const allowedItems = memory.filter((item) => {
    return item.targetGroup === "all" || item.targetGroup === studentGroup;
  });

  const ranked = allowedItems
    .map((item) => ({
      ...item,
      score: scoreText(question, `${item.title} ${item.content}`),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return ranked;
}

export function generateAnswer({ question, contextItems, studentGroup }) {
  if (contextItems.length === 0) {
    return {
      answer:
        "I could not find relevant information for your group. Please ask your professor or check the announcements.",
      contextUsed: [],
    };
  }

  const contextText = contextItems
    .map((item) => `- [${item.type}] ${item.title}: ${item.content}`)
    .join("\n");

  return {
    answer:
      `Based on the trusted course memory for group ${studentGroup}, here is the answer:\n\n` +
      `${contextText}\n\n` +
      `Question: ${question}\n\n` +
      `This answer was generated from retrieved course announcements/documents. The blockchain remains the source of truth for hashes and acknowledgments.`,
    contextUsed: contextItems,
  };
}
