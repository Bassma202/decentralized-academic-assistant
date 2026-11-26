import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";

describe("DocumentRegistry", async function () {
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

    const documentRegistry = await viem.deployContract("DocumentRegistry", [
      roleManager.address,
    ]);

    return { admin, professor, student, roleManager, documentRegistry };
  }

  it("allows professor to register a document", async function () {
    const { professor, documentRegistry } = await deployFixture();

    const fileHash =
      "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

    await documentRegistry.write.register([fileHash, "exam-guide.pdf", "MF1"], {
      account: professor.account,
    });

    const document = await documentRegistry.read.getDocument([0n]);

    assert.equal(document.fileHash, fileHash);
    assert.equal(document.fileName, "exam-guide.pdf");
    assert.equal(document.targetGroup, "MF1");
    assert.equal(document.uploader.toLowerCase(), professor.account.address.toLowerCase());
  });

  it("rejects student registering a document", async function () {
    const { student, documentRegistry } = await deployFixture();

    const fileHash =
      "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

    await assert.rejects(
      documentRegistry.write.register([fileHash, "homework.pdf", "MF1"], {
        account: student.account,
      })
    );
  });

  it("verifies correct document hash", async function () {
    const { professor, documentRegistry } = await deployFixture();

    const fileHash =
      "0xcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc";

    await documentRegistry.write.register([fileHash, "slides.pdf", "all"], {
      account: professor.account,
    });

    const isValid = await documentRegistry.read.verifyDocument([0n, fileHash]);

    assert.equal(isValid, true);
  });

  it("rejects tampered document hash", async function () {
    const { professor, documentRegistry } = await deployFixture();

    const originalHash =
      "0xdddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd";

    const tamperedHash =
      "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee";

    await documentRegistry.write.register([originalHash, "course.pdf", "MF2"], {
      account: professor.account,
    });

    const isValid = await documentRegistry.read.verifyDocument([0n, tamperedHash]);

    assert.equal(isValid, false);
  });

  it("counts registered documents", async function () {
    const { professor, documentRegistry } = await deployFixture();

    const hashOne =
      "0x1212121212121212121212121212121212121212121212121212121212121212";
    const hashTwo =
      "0x3434343434343434343434343434343434343434343434343434343434343434";

    await documentRegistry.write.register([hashOne, "doc1.pdf", "MF1"], {
      account: professor.account,
    });

    await documentRegistry.write.register([hashTwo, "doc2.pdf", "all"], {
      account: professor.account,
    });

    const count = await documentRegistry.read.getDocumentCount();

    assert.equal(count, 2n);
  });
});