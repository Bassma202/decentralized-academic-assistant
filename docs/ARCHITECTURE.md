# Smart Contract Architecture & API Reference

## 1. Contract Dependency Graph

1. **`RoleManager`** is deployed first with the deployer granted `DEFAULT_ADMIN_ROLE`.
2. **`AnnouncementLog`** receives `RoleManager` address in its constructor and checks `roleManager.isProfessor(msg.sender)` on `publish(...)`.
3. **`DocumentRegistry`** receives `RoleManager` address in its constructor and checks `roleManager.isProfessor(msg.sender)` on `register(...)`.
4. **`AcknowledgmentLog`** receives both `RoleManager` and `AnnouncementLog` addresses in its constructor and enforces:
   - `roleManager.isStudent(msg.sender)`
   - `!acknowledged[announcementId][msg.sender]`
   - `announcement.targetGroup == "all"` OR `announcement.targetGroup == roleManager.getGroup(msg.sender)`

## 2. Backend REST Endpoints (`backend/server.js`)

| Method & Route | Purpose | On-Chain Interaction |
| :--- | :--- | :--- |
| `POST /api/announcement` | Hash announcement text (`SHA-256 -> bytes32`), publish on-chain, index in group-scoped memory | `AnnouncementLog.publish(...)` |
| `GET /api/announcements` | List all announcements stored on-chain | `AnnouncementLog.getAnnouncementCount()` + `getAnnouncement(i)` |
| `POST /api/document` | Upload file (`multipart/form-data`), compute `SHA-256` digest, register on-chain | `DocumentRegistry.register(...)` |
| `GET /api/verify/:id?type=document\|announcement&hash=0x...` | Verify whether a computed `bytes32` hash matches the on-chain record | `DocumentRegistry.verifyDocument(...)` or `AnnouncementLog.verify(...)` |
| `POST /api/chat` | Retrieve course memory filtered strictly by the student's on-chain group (`RoleManager.getGroup`) | `RoleManager.getGroup(studentAddress)` |
| `POST /api/acknowledge/:id` | Returns `HTTP 501` explaining that student acknowledgments must be signed directly from the student's MetaMask wallet | Intentionally disabled on backend |
