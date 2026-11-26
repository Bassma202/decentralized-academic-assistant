import { network } from "hardhat";

const ROLE_MANAGER_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const ANNOUNCEMENT_LOG_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
const DOCUMENT_REGISTRY_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
const ACKNOWLEDGMENT_LOG_ADDRESS = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9";

async function main() {
  const { viem } = await network.connect();

  const [, professor, studentMF1, studentMF2] = await viem.getWalletClients();

  const roleManager = await viem.getContractAt("RoleManager", ROLE_MANAGER_ADDRESS);
  const announcementLog = await viem.getContractAt("AnnouncementLog", ANNOUNCEMENT_LOG_ADDRESS);
  const documentRegistry = await viem.getContractAt("DocumentRegistry", DOCUMENT_REGISTRY_ADDRESS);
  const acknowledgmentLog = await viem.getContractAt("AcknowledgmentLog", ACKNOWLEDGMENT_LOG_ADDRESS);

  console.log("=== DECENTRALISED ACADEMIC ASSISTANT DEMO FLOW ===\n");

  console.log("Professor:", professor.account.address);
  console.log("Student MF1:", studentMF1.account.address);
  console.log("Student MF2:", studentMF2.account.address);

  console.log("\nGroups from RoleManager:");
  console.log("Professor group:", await roleManager.read.getGroup([professor.account.address]));
  console.log("Student MF1 group:", await roleManager.read.getGroup([studentMF1.account.address]));
  console.log("Student MF2 group:", await roleManager.read.getGroup([studentMF2.account.address]));

  console.log("\n1) Professor publishes an exam announcement for MF1...");

  const announcementHash =
    "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

  await announcementLog.write.publish([announcementHash, "exam", "MF1"], {
    account: professor.account,
  });

  const announcement = await announcementLog.read.getAnnouncement([0n]);

  console.log("Announcement ID:", announcement.id.toString());
  console.log("Category:", announcement.category);
  console.log("Target group:", announcement.targetGroup);
  console.log("Stored hash:", announcement.contentHash);

  console.log("\n2) Verifying announcement integrity...");

  const correctAnnouncementCheck = await announcementLog.read.verify([
    0n,
    announcementHash,
  ]);

  const wrongAnnouncementCheck = await announcementLog.read.verify([
    0n,
    "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  ]);

  console.log("Correct hash verification:", correctAnnouncementCheck);
  console.log("Tampered hash verification:", wrongAnnouncementCheck);

  console.log("\n3) Student MF1 acknowledges the announcement...");

  await acknowledgmentLog.write.acknowledge([0n], {
    account: studentMF1.account,
  });

  const mf1Acknowledged = await acknowledgmentLog.read.hasAcknowledged([
    0n,
    studentMF1.account.address,
  ]);

  console.log("Student MF1 acknowledged:", mf1Acknowledged);

  console.log("\n4) Student MF2 tries to acknowledge MF1 announcement...");

  try {
    await acknowledgmentLog.write.acknowledge([0n], {
      account: studentMF2.account,
    });
    console.log("ERROR: Student MF2 should not have been allowed.");
  } catch {
    console.log("Student MF2 rejected correctly because they are not in MF1.");
  }

  console.log("\n5) Professor registers a document hash for all students...");

  const documentHash =
    "0xcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc";

  await documentRegistry.write.register([documentHash, "exam-guide.pdf", "all"], {
    account: professor.account,
  });

  const document = await documentRegistry.read.getDocument([0n]);

  console.log("Document ID:", document.id.toString());
  console.log("File name:", document.fileName);
  console.log("Target group:", document.targetGroup);
  console.log("Stored hash:", document.fileHash);

  console.log("\n6) Verifying document integrity...");

  const correctDocumentCheck = await documentRegistry.read.verifyDocument([
    0n,
    documentHash,
  ]);

  const wrongDocumentCheck = await documentRegistry.read.verifyDocument([
    0n,
    "0xdddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
  ]);

  console.log("Correct document verification:", correctDocumentCheck);
  console.log("Tampered document verification:", wrongDocumentCheck);

  console.log("\n=== DEMO FLOW COMPLETED SUCCESSFULLY ===");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
