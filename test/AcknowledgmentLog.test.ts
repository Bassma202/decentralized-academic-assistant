import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";

describe("AcknowledgmentLog", async function () {
  const { viem } = await network.connect();

  async function deployFixture() {
    const [admin, professor, studentMF1, studentMF2] = await viem.getWalletClients();

    const roleManager = await viem.deployContract("RoleManager");

    const PROFESSOR_ROLE = await roleManager.read.PROFESSOR_ROLE();
    const STUDENT_ROLE = await roleManager.read.STUDENT_ROLE();

    await roleManager.write.assignRole([professor.account.address, PROFESSOR_ROLE], {
      account: admin.account,
    });
    await roleManager.write.assignGroup([professor.account.address, "teachers"], {
      account: admin.account,
    });

    await roleManager.write.assignRole([studentMF1.account.address, STUDENT_ROLE], {
      account: admin.account,
    });
    await roleManager.write.assignGroup([studentMF1.account.address, "MF1"], {
      account: admin.account,
    });

    await roleManager.write.assignRole([studentMF2.account.address, STUDENT_ROLE], {
      account: admin.account,
    });
    await roleManager.write.assignGroup([studentMF2.account.address, "MF2"], {
      account: admin.account,
    });

    const announcementLog = await viem.deployContract("AnnouncementLog", [
      roleManager.address,
    ]);

    const acknowledgmentLog = await viem.deployContract("AcknowledgmentLog", [
      roleManager.address,
      announcementLog.address,
    ]);

    return {
      admin,
      professor,
      studentMF1,
      studentMF2,
      roleManager,
      announcementLog,
      acknowledgmentLog,
    };
  }

  it("allows target-group student to acknowledge announcement", async function () {
    const { professor, studentMF1, announcementLog, acknowledgmentLog } =
      await deployFixture();

    const contentHash =
      "0x9999999999999999999999999999999999999999999999999999999999999999";

    await announcementLog.write.publish([contentHash, "exam", "MF1"], {
      account: professor.account,
    });

    await acknowledgmentLog.write.acknowledge([0n], {
      account: studentMF1.account,
    });

    const hasAcknowledged = await acknowledgmentLog.read.hasAcknowledged([
      0n,
      studentMF1.account.address,
    ]);

    const acknowledgmentTime = await acknowledgmentLog.read.getAcknowledgmentTime([
      0n,
      studentMF1.account.address,
    ]);

    assert.equal(hasAcknowledged, true);
    assert.equal(acknowledgmentTime > 0n, true);
  });

  it("allows student to acknowledge announcement targeted to all", async function () {
    const { professor, studentMF2, announcementLog, acknowledgmentLog } =
      await deployFixture();

    const contentHash =
      "0x8888888888888888888888888888888888888888888888888888888888888888";

    await announcementLog.write.publish([contentHash, "schedule", "all"], {
      account: professor.account,
    });

    await acknowledgmentLog.write.acknowledge([0n], {
      account: studentMF2.account,
    });

    const hasAcknowledged = await acknowledgmentLog.read.hasAcknowledged([
      0n,
      studentMF2.account.address,
    ]);

    assert.equal(hasAcknowledged, true);
  });

  it("rejects acknowledgment from wrong group", async function () {
    const { professor, studentMF2, announcementLog, acknowledgmentLog } =
      await deployFixture();

    const contentHash =
      "0x7777777777777777777777777777777777777777777777777777777777777777";

    await announcementLog.write.publish([contentHash, "homework", "MF1"], {
      account: professor.account,
    });

    await assert.rejects(
      acknowledgmentLog.write.acknowledge([0n], {
        account: studentMF2.account,
      })
    );
  });

  it("rejects duplicate acknowledgment", async function () {
    const { professor, studentMF1, announcementLog, acknowledgmentLog } =
      await deployFixture();

    const contentHash =
      "0x6666666666666666666666666666666666666666666666666666666666666666";

    await announcementLog.write.publish([contentHash, "exam", "MF1"], {
      account: professor.account,
    });

    await acknowledgmentLog.write.acknowledge([0n], {
      account: studentMF1.account,
    });

    await assert.rejects(
      acknowledgmentLog.write.acknowledge([0n], {
        account: studentMF1.account,
      })
    );
  });

  it("rejects professor acknowledgment because professor is not student", async function () {
    const { professor, announcementLog, acknowledgmentLog } = await deployFixture();

    const contentHash =
      "0x5555555555555555555555555555555555555555555555555555555555555555";

    await announcementLog.write.publish([contentHash, "exam", "all"], {
      account: professor.account,
    });

    await assert.rejects(
      acknowledgmentLog.write.acknowledge([0n], {
        account: professor.account,
      })
    );
  });
});