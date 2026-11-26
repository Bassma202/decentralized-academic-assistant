import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const AcademicAssistantModule = buildModule("AcademicAssistantModule", (m) => {
  const roleManager = m.contract("RoleManager");

  const announcementLog = m.contract("AnnouncementLog", [roleManager]);

  const documentRegistry = m.contract("DocumentRegistry", [roleManager]);

  const acknowledgmentLog = m.contract("AcknowledgmentLog", [
    roleManager,
    announcementLog,
  ]);

  return {
    roleManager,
    announcementLog,
    documentRegistry,
    acknowledgmentLog,
  };
});

export default AcademicAssistantModule;
