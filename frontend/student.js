import { API_BASE_URL, HARDHAT_CHAIN, CONTRACTS, STUDENT_MF1_ADDRESS } from "./config.js";

const backendOutput = document.getElementById("backendOutput");
const chatOutput = document.getElementById("chatOutput");
const verifyOutput = document.getElementById("verifyOutput");
const announcementList = document.getElementById("announcementList");
const walletStatus = document.getElementById("walletStatus");
const ackOutput = document.getElementById("ackOutput");
const studentAddressInput = document.getElementById("studentAddress");

let connectedAccount = null;

const ACKNOWLEDGMENT_ABI = [
  {
    "inputs": [{ "internalType": "uint256", "name": "announcementId", "type": "uint256" }],
    "name": "acknowledge",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "uint256", "name": "announcementId", "type": "uint256" },
      { "internalType": "address", "name": "student", "type": "address" }
    ],
    "name": "hasAcknowledged",
    "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
    "stateMutability": "view",
    "type": "function"
  }
];

function showJson(element, data) {
  element.textContent = JSON.stringify(data, null, 2);
}

function setWalletStatus(message) {
  walletStatus.textContent = message;
}

async function ensureHardhatNetwork() {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed.");
  }

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: HARDHAT_CHAIN.chainId }],
    });
  } catch (switchError) {
    if (switchError.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [HARDHAT_CHAIN],
      });
    } else {
      throw switchError;
    }
  }
}

function encodeAcknowledgeCall(announcementId) {
  const methodId = "0x5ac3e2e7";
  const encodedId = BigInt(announcementId).toString(16).padStart(64, "0");
  return methodId + encodedId;
}

document.getElementById("connectWallet").addEventListener("click", async () => {
  try {
    await ensureHardhatNetwork();

    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });

    connectedAccount = accounts[0];
    studentAddressInput.value = connectedAccount;

    setWalletStatus(`Connected: ${connectedAccount}`);

    if (connectedAccount.toLowerCase() !== STUDENT_MF1_ADDRESS.toLowerCase()) {
      setWalletStatus(
        `Connected: ${connectedAccount}. Warning: for the clean demo, use Hardhat Student MF1 account.`
      );
    }
  } catch (error) {
    setWalletStatus(error.message);
  }
});

document.getElementById("checkBackend").addEventListener("click", async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/`);
    const data = await res.json();
    showJson(backendOutput, data);
  } catch (error) {
    backendOutput.textContent = error.message;
  }
});

document.getElementById("askQuestion").addEventListener("click", async () => {
  try {
    const payload = {
      studentAddress: studentAddressInput.value,
      question: document.getElementById("question").value,
    };

    const res = await fetch(`${API_BASE_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    showJson(chatOutput, data);
  } catch (error) {
    chatOutput.textContent = error.message;
  }
});

document.getElementById("verifyHashButton").addEventListener("click", async () => {
  try {
    const id = document.getElementById("verifyId").value;
    const type = document.getElementById("verifyType").value;
    const hash = document.getElementById("verifyHash").value;

    const res = await fetch(`${API_BASE_URL}/api/verify/${id}?type=${type}&hash=${hash}`);
    const data = await res.json();

    showJson(verifyOutput, data);
  } catch (error) {
    verifyOutput.textContent = error.message;
  }
});

document.getElementById("loadAnnouncements").addEventListener("click", async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/announcements`);
    const data = await res.json();

    announcementList.innerHTML = "";

    for (const announcement of data.announcements) {
      const div = document.createElement("div");
      div.className = "announcement";
      div.innerHTML = `
        <strong>Announcement #${announcement.id}</strong>
        <p><b>Category:</b> ${announcement.category}</p>
        <p><b>Target group:</b> ${announcement.targetGroup}</p>
        <p class="small"><b>Hash:</b> ${announcement.contentHash}</p>
        <p class="small"><b>Publisher:</b> ${announcement.publisher}</p>
        <button class="success acknowledge-btn" data-id="${announcement.id}">
          I've read this — Sign Acknowledgment
        </button>
      `;
      announcementList.appendChild(div);
    }

    document.querySelectorAll(".acknowledge-btn").forEach((button) => {
      button.addEventListener("click", async () => {
        await acknowledgeAnnouncement(button.dataset.id);
      });
    });
  } catch (error) {
    announcementList.textContent = error.message;
  }
});

async function acknowledgeAnnouncement(announcementId) {
  try {
    if (!window.ethereum) {
      throw new Error("MetaMask is not installed.");
    }

    await ensureHardhatNetwork();

    if (!connectedAccount) {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      connectedAccount = accounts[0];
      studentAddressInput.value = connectedAccount;
    }

    ackOutput.textContent = `Sending acknowledgment transaction for announcement #${announcementId}...`;

    const txHash = await window.ethereum.request({
      method: "eth_sendTransaction",
      params: [
        {
          from: connectedAccount,
          to: CONTRACTS.acknowledgmentLog,
          data: encodeAcknowledgeCall(announcementId),
        },
      ],
    });

    ackOutput.textContent =
      `Acknowledgment transaction sent successfully.\n\n` +
      `Announcement ID: ${announcementId}\n` +
      `Student: ${connectedAccount}\n` +
      `Transaction hash: ${txHash}\n\n` +
      `This is cryptographic proof that the student acknowledged the announcement.`;
  } catch (error) {
    ackOutput.textContent = `Acknowledgment failed:\n${error.message}`;
  }
}
