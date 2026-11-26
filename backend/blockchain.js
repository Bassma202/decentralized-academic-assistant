import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createPublicClient,
  createWalletClient,
  getContract,
  http,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hardhat } from "viem/chains";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

function loadAbi(contractName) {
  const artifactPath = path.join(
    rootDir,
    "artifacts",
    "contracts",
    `${contractName}.sol`,
    `${contractName}.json`
  );

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  return artifact.abi;
}

const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";

export const publicClient = createPublicClient({
  chain: hardhat,
  transport: http(rpcUrl),
});

const professorAccount = privateKeyToAccount(process.env.PROFESSOR_PRIVATE_KEY);
const adminAccount = privateKeyToAccount(process.env.ADMIN_PRIVATE_KEY);

export const professorWallet = createWalletClient({
  account: professorAccount,
  chain: hardhat,
  transport: http(rpcUrl),
});

export const adminWallet = createWalletClient({
  account: adminAccount,
  chain: hardhat,
  transport: http(rpcUrl),
});

export const contracts = {
  roleManager: getContract({
    address: process.env.ROLE_MANAGER_ADDRESS,
    abi: loadAbi("RoleManager"),
    client: {
      public: publicClient,
      wallet: adminWallet,
    },
  }),

  announcementLog: getContract({
    address: process.env.ANNOUNCEMENT_LOG_ADDRESS,
    abi: loadAbi("AnnouncementLog"),
    client: {
      public: publicClient,
      wallet: professorWallet,
    },
  }),

  documentRegistry: getContract({
    address: process.env.DOCUMENT_REGISTRY_ADDRESS,
    abi: loadAbi("DocumentRegistry"),
    client: {
      public: publicClient,
      wallet: professorWallet,
    },
  }),

  acknowledgmentLog: getContract({
    address: process.env.ACKNOWLEDGMENT_LOG_ADDRESS,
    abi: loadAbi("AcknowledgmentLog"),
    client: {
      public: publicClient,
      wallet: professorWallet,
    },
  }),
};

export async function waitForTx(hash) {
  return publicClient.waitForTransactionReceipt({ hash });
}
