import { network } from "hardhat";
import { parseEther } from "viem";

const ROLE_MANAGER_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const browserStudentAddress = process.env.BROWSER_STUDENT_ADDRESS;

if (!browserStudentAddress) {
  throw new Error("Missing BROWSER_STUDENT_ADDRESS environment variable");
}

async function main() {
  const { viem } = await network.connect();

  const [admin] = await viem.getWalletClients();

  const roleManager = await viem.getContractAt("RoleManager", ROLE_MANAGER_ADDRESS);

  const STUDENT_ROLE = await roleManager.read.STUDENT_ROLE();

  console.log("Browser MetaMask student:", browserStudentAddress);

  console.log("Funding browser student with local test ETH...");
  await admin.sendTransaction({
    to: browserStudentAddress as `0x${string}`,
    value: parseEther("10"),
  });

  console.log("Assigning STUDENT_ROLE...");
  await roleManager.write.assignRole([browserStudentAddress as `0x${string}`, STUDENT_ROLE], {
    account: admin.account,
  });

  console.log("Assigning group MF1...");
  await roleManager.write.assignGroup([browserStudentAddress as `0x${string}`, "MF1"], {
    account: admin.account,
  });

  console.log("Verifying group...");
  const group = await roleManager.read.getGroup([browserStudentAddress as `0x${string}`]);

  console.log("Browser student group:", group);
  console.log("Browser MetaMask student configured successfully.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
