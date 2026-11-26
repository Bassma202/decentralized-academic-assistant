import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";

describe("AnnouncementLog", async function () {
  const { viem } = await network.connect();

  async function deployFixture() {
    const [admin, professor, student] = await viem.getWalletClients();

    const roleManager = await viem.deployContract("RoleManager");

    const PROFESSOR_ROLE = await roleManager.read.PROFESSOR_ROLE();
    const STUDENT_ROLE = await roleManager.read.STUDENT_ROLE();

    await roleManager.write.assignRole([professor.account.address, PROFESSOR_ROLE], {
      account: admin.account,
    });

    await roleManager.write.assignGroup([professor.account.address, "teachers"], {
      account: admin.account,
    });

    await roleManager.write.assignRole([student.account.address, STUDENT_ROLE], {
      account: admin.account,
    });

    await roleManager.write.assignGroup([student.account.address, "MF1"], {
      account: admin.account,
    });

    const announcementLog = await viem.deployContract("AnnouncementLog", [
      roleManager.address,
    ]);

    return { admin, professor, student, roleManager, announcementLog };
  }

  it("allows professor to publish an announcement", async function () {
    const { professor, announcementLog } = await deployFixture();

    const contentHash =
      "0x1111111111111111111111111111111111111111111111111111111111111111";

    await announcementLog.write.publish([contentHash, "exam", "MF1"], {
      account: professor.account,
    });

    const announcement = await announcementLog.read.getAnnouncement([0n]);

    assert.equal(announcement.contentHash, contentHash);
    assert.equal(announcement.category, "exam");
    assert.equal(announcement.targetGroup, "MF1");
    assert.equal(announcement.publisher.toLowerCase(), professor.account.address.toLowerCase());
  });

  it("rejects student publishing an announcement", async function () {
    const { student, announcementLog } = await deployFixture();

    const contentHash =
      "0x2222222222222222222222222222222222222222222222222222222222222222";

    await assert.rejects(
      announcementLog.write.publish([contentHash, "homework", "MF1"], {
        account: student.account,
      })
    );
  });

  it("verifies correct announcement hash", async function () {
    const { professor, announcementLog } = await deployFixture();

    const contentHash =
      "0x3333333333333333333333333333333333333333333333333333333333333333";

    await announcementLog.write.publish([contentHash, "schedule", "all"], {
      account: professor.account,
    });

    const isValid = await announcementLog.read.verify([0n, contentHash]);

    assert.equal(isValid, true);
  });

  it("rejects tampered announcement hash", async function () {
    const { professor, announcementLog } = await deployFixture();

    const originalHash =
      "0x4444444444444444444444444444444444444444444444444444444444444444";

    const tamperedHash =
      "0x5555555555555555555555555555555555555555555555555555555555555555";

    await announcementLog.write.publish([originalHash, "exam", "MF1"], {
      account: professor.account,
    });

    const isValid = await announcementLog.read.verify([0n, tamperedHash]);

    assert.equal(isValid, false);
  });

  it("counts published announcements", async function () {
    const { professor, announcementLog } = await deployFixture();

    const hashOne =
      "0x6666666666666666666666666666666666666666666666666666666666666666";
    const hashTwo =
      "0x7777777777777777777777777777777777777777777777777777777777777777";

    await announcementLog.write.publish([hashOne, "exam", "MF1"], {
      account: professor.account,
    });

    await announcementLog.write.publish([hashTwo, "homework", "all"], {
      account: professor.account,
    });

    const count = await announcementLog.read.getAnnouncementCount();

    assert.equal(count, 2n);
  });
});