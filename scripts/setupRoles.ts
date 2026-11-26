import { network } from "hardhat";

const ROLE_MANAGER_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

async function main() {
  const { viem } = await network.connect();

  const [admin, professor, studentMF1, studentMF2] = await viem.getWalletClients();

  const roleManager = await viem.getContractAt("RoleManager", ROLE_MANAGER_ADDRESS);

  const PROFESSOR_ROLE = await roleManager.read.PROFESSOR_ROLE();
  const STUDENT_ROLE = await roleManager.read.STUDENT_ROLE();

  console.log("Admin:", admin.account.address);
  console.log("Professor:", professor.account.address);
  console.log("Student MF1:", studentMF1.account.address);
  console.log("Student MF2:", studentMF2.account.address);

  console.log("\nAssigning professor role...");
  await roleManager.write.assignRole([professor.account.address, PROFESSOR_ROLE], {
    account: admin.account,
  });
  await roleManager.write.assignGroup([professor.account.address, "teachers"], {
    account: admin.account,
  });

  console.log("Assigning student MF1 role...");
  await roleManager.write.assignRole([studentMF1.account.address, STUDENT_ROLE], {
    account: admin.account,
  });
  await roleManager.write.assignGroup([studentMF1.account.address, "MF1"], {
    account: admin.account,
  });

  console.log("Assigning student MF2 role...");
  await roleManager.write.assignRole([studentMF2.account.address, STUDENT_ROLE], {
    account: admin.account,
  });
  await roleManager.write.assignGroup([studentMF2.account.address, "MF2"], {
    account: admin.account,
  });

  console.log("\nVerifying assignments...");

  console.log("Professor group:", await roleManager.read.getGroup([professor.account.address]));
  console.log("Student MF1 group:", await roleManager.read.getGroup([studentMF1.account.address]));
  console.log("Student MF2 group:", await roleManager.read.getGroup([studentMF2.account.address]));

  console.log("\nRoles and groups configured successfully.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
