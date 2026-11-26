import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";

describe("RoleManager", async function () {
  const { viem } = await network.connect();

  it("deploys with the deployer as admin", async function () {
    const [admin] = await viem.getWalletClients();

    const roleManager = await viem.deployContract("RoleManager");

    const ADMIN_ROLE = await roleManager.read.ADMIN_ROLE();
    const storedRole = await roleManager.read.getRole([admin.account.address]);
    const storedGroup = await roleManager.read.getGroup([admin.account.address]);
    const isAdmin = await roleManager.read.isAdmin([admin.account.address]);

    assert.equal(storedRole, ADMIN_ROLE);
    assert.equal(storedGroup, "admin");
    assert.equal(isAdmin, true);
  });

  it("allows admin to assign professor role and group", async function () {
    const [admin, professor] = await viem.getWalletClients();

    const roleManager = await viem.deployContract("RoleManager");

    const PROFESSOR_ROLE = await roleManager.read.PROFESSOR_ROLE();

    await roleManager.write.assignRole([professor.account.address, PROFESSOR_ROLE], {
      account: admin.account,
    });

    await roleManager.write.assignGroup([professor.account.address, "teachers"], {
      account: admin.account,
    });

    const storedRole = await roleManager.read.getRole([professor.account.address]);
    const storedGroup = await roleManager.read.getGroup([professor.account.address]);
    const isProfessor = await roleManager.read.isProfessor([professor.account.address]);

    assert.equal(storedRole, PROFESSOR_ROLE);
    assert.equal(storedGroup, "teachers");
    assert.equal(isProfessor, true);
  });

  it("allows admin to assign student role and group", async function () {
    const [admin, , student] = await viem.getWalletClients();

    const roleManager = await viem.deployContract("RoleManager");

    const STUDENT_ROLE = await roleManager.read.STUDENT_ROLE();

    await roleManager.write.assignRole([student.account.address, STUDENT_ROLE], {
      account: admin.account,
    });

    await roleManager.write.assignGroup([student.account.address, "MF1"], {
      account: admin.account,
    });

    const storedRole = await roleManager.read.getRole([student.account.address]);
    const storedGroup = await roleManager.read.getGroup([student.account.address]);
    const isStudent = await roleManager.read.isStudent([student.account.address]);

    assert.equal(storedRole, STUDENT_ROLE);
    assert.equal(storedGroup, "MF1");
    assert.equal(isStudent, true);
  });

  it("rejects non-admin role assignment", async function () {
    const [, professor, student] = await viem.getWalletClients();

    const roleManager = await viem.deployContract("RoleManager");

    const STUDENT_ROLE = await roleManager.read.STUDENT_ROLE();

    await assert.rejects(
      roleManager.write.assignRole([student.account.address, STUDENT_ROLE], {
        account: professor.account,
      })
    );
  });

  it("rejects invalid empty group", async function () {
    const [admin, , student] = await viem.getWalletClients();

    const roleManager = await viem.deployContract("RoleManager");

    await assert.rejects(
      roleManager.write.assignGroup([student.account.address, ""], {
        account: admin.account,
      })
    );
  });
});