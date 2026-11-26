# Decentralized Academic Assistant

A decentralized academic document integrity, announcement, and student acknowledgment platform built with **Solidity (0.8.28)**, **Hardhat 3 + Ignition**, **Viem**, **OpenZeppelin AccessControl**, an **Express.js** backend (SHA-256 hashing and group-scoped retrieval), and a **Professor / Student** web interface with MetaMask wallet signing.

Developed as a blockchain engineering coursework project at the **Euro-Mediterranean University of Fes (UEMF — EIDIA)**.

---

## Architecture

```mermaid
flowchart TB
    subgraph Frontend["Web Interfaces (frontend/)"]
        P["Professor Dashboard<br/>(professor.html / professor.js)"]
        S["Student Interface<br/>(student.html / student.js + MetaMask)"]
    end

    subgraph Backend["Off-Chain API & Group-Scoped Retrieval (backend/)"]
        API["Express REST API<br/>(server.js)"]
        HASH["SHA-256 File & Text Hasher<br/>(fileHash.js)"]
        RAG["Group-Scoped Course Memory<br/>(rag.js / memory.json)"]
    end

    subgraph Chain["Local Ethereum Blockchain (Hardhat 3 / Solidity 0.8.28)"]
        RM["RoleManager.sol<br/>(ADMIN / PROFESSOR / STUDENT + Groups)"]
        AL["AnnouncementLog.sol<br/>(Content Hash + Category + Target Group)"]
        DR["DocumentRegistry.sol<br/>(SHA-256 File Hash + Metadata)"]
        ACK["AcknowledgmentLog.sol<br/>(Non-Custodial Student Signed Receipts)"]
    end

    P -->|Publish / Upload / Verify| API
    S -->|Group-Scoped Q&A / Read| API
    S -->|Direct MetaMask Signed Tx| ACK
    API --> HASH
    API --> RAG
    API -->|Viem Wallet/Public Clients| AL
    API -->|Viem Wallet/Public Clients| DR
    API -->|Read Role/Group| RM
    AL --> RM
    DR --> RM
    ACK --> RM
    ACK --> AL
```

### Design Principle: Off-Chain Content, On-Chain Integrity

- **Full files and announcement text stay off-chain** to avoid unnecessary storage costs and data exposure.
- **Cryptographic SHA-256 hashes (`bytes32`), publishers, target groups, and timestamps live on-chain** in `AnnouncementLog` and `DocumentRegistry`.
- **Non-custodial student acknowledgments:** `AcknowledgmentLog.acknowledge(announcementId)` requires `msg.sender` to hold `STUDENT_ROLE` and belong to the target group (or `"all"`). The Express backend returns `HTTP 501` on `POST /api/acknowledge/:id` by design so students sign acknowledgments directly from their wallet via MetaMask.

---

## Smart Contracts

| Contract | File | Responsibility | Access Control |
| :--- | :--- | :--- | :--- |
| **RoleManager** | `contracts/RoleManager.sol` | Manages `DEFAULT_ADMIN_ROLE`, `PROFESSOR_ROLE`, `STUDENT_ROLE`, and academic groups (`teachers`, `MF1`, `MF2`) using OpenZeppelin `AccessControl` | Admin-only role and group assignment |
| **AnnouncementLog** | `contracts/AnnouncementLog.sol` | Publishes announcement `bytes32` content hashes, categories, target groups, and timestamps; exposes `verify(id, contentHash)` | `PROFESSOR_ROLE` only |
| **DocumentRegistry** | `contracts/DocumentRegistry.sol` | Registers academic document SHA-256 hashes, filenames, and target groups; exposes `verifyDocument(id, fileHash)` | `PROFESSOR_ROLE` only |
| **AcknowledgmentLog** | `contracts/AcknowledgmentLog.sol` | Records immutable, duplicate-protected student acknowledgment timestamps per announcement | `STUDENT_ROLE` in matching target group (or `"all"`) |

---

## Tests & Verification

All 4 smart contracts compile with `solc 0.8.28` (`cancun`) and all **20/20** TypeScript (`node:test` + `viem`) tests pass:

| Test Suite | Tests | Coverage |
| :--- | :---: | :--- |
| `test/RoleManager.test.ts` | 5 passing | Deployer admin setup, professor/student role and group assignment, non-admin rejection, empty group rejection |
| `test/AnnouncementLog.test.ts` | 5 passing | Professor publish, student publish rejection, valid hash verification, tampered hash rejection, announcement count |
| `test/DocumentRegistry.test.ts` | 5 passing | Professor registration, student registration rejection, valid hash verification, tampered hash rejection, document count |
| `test/AcknowledgmentLog.test.ts` | 5 passing | Target-group acknowledgment, `"all"`-group acknowledgment, wrong-group rejection, duplicate rejection, professor rejection |

### End-to-End Local Flow

1. **Ignition Deployment (`localhost`):** Deploys all 4 contracts via `ignition/modules/AcademicAssistant.ts`.
2. **Role Provisioning (`scripts/setupRoles.ts`):** Assigns Professor (`teachers`), Student MF1 (`MF1`), and Student MF2 (`MF2`).
3. **On-Chain Demo (`scripts/demoFlow.ts`):** Exercises announcement publishing, hash integrity checks (valid vs. tampered), Student MF1 acknowledgment, Student MF2 wrong-group rejection, and document registration/verification.
4. **Backend API (`backend/server.js`):** Exposes `POST /api/announcement`, `GET /api/announcements`, `POST /api/document`, `GET /api/verify/:id`, group-isolated `POST /api/chat`, and non-custodial `POST /api/acknowledge/:id`.

---

## Screenshots

| Smart Contract Tests (20/20 Passing) | Direct Blockchain Demo Flow |
| :---: | :---: |
| ![All Contract Tests Passing](docs/screenshots/05-all-contract-tests-passing.png) | ![Direct Blockchain Demo Flow](docs/screenshots/09-direct-blockchain-demo-flow.png) |

| Professor Dashboard | Student Interface (MetaMask Acknowledgment) |
| :---: | :---: |
| ![Professor Dashboard](docs/screenshots/13-professor-dashboard-working.png) | ![Student Interface](docs/screenshots/14-student-interface.png) |

---

## Attribution

- **Author:** Bassma Alaoui (UEMF — EIDIA)
- **Libraries & Tooling:** OpenZeppelin Contracts (`AccessControl`), Hardhat 3 + Ignition, Viem, Express, Multer.

---

## Local Setup & Quickstart

### Prerequisites

- **Node.js 22+** and **npm**
- Optional for interactive browser signing: **MetaMask** connected to `http://127.0.0.1:8545` (Chain ID `31337`)

### 1. Install Dependencies

```bash
npm ci
cd backend && npm ci && cd ..
```

### 2. Compile & Run All 20 Contract Tests

```bash
npm run compile
npm test
```

### 3. Deploy & Run the Local Blockchain Flow

Terminal 1:

```bash
npm run node
```

Terminal 2:

```bash
npm run deploy:local
npm run setup:roles
npm run demo
```

### 4. Configure & Start the Backend API

```bash
cp backend/.env.example backend/.env
# Fill in deployed contract addresses and local Hardhat test keys from Terminal 1
cd backend && npm start
```

### 5. Serve the Frontend

Serve `frontend/` with any static HTTP server (for example `npx serve frontend` or `python3 -m http.server 8080 --directory frontend`) and open `professor.html` or `student.html`.

---

## Security Notes

- `backend/.env` is excluded via `.gitignore`; only `backend/.env.example` is committed.
- Sepolia configuration in `hardhat.config.ts` uses Hardhat `configVariable(...)` placeholders.
- Local Hardhat default accounts must never be used on public testnets or mainnet.
