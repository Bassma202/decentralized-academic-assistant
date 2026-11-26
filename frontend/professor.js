import { API_BASE_URL } from "./config.js";

const backendOutput = document.getElementById("backendOutput");
const announcementOutput = document.getElementById("announcementOutput");
const documentOutput = document.getElementById("documentOutput");
const announcementList = document.getElementById("announcementList");

function showJson(element, data) {
  element.textContent = JSON.stringify(data, null, 2);
}

document.getElementById("checkBackend").addEventListener("click", async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/`);
    const data = await res.json();
    showJson(backendOutput, data);
  } catch (error) {
    backendOutput.textContent = error.message;
  }
});

document.getElementById("publishAnnouncement").addEventListener("click", async () => {
  try {
    announcementOutput.textContent = "Publishing announcement on-chain...";

    const payload = {
      title: document.getElementById("announcementTitle").value,
      content: document.getElementById("announcementContent").value,
      category: document.getElementById("announcementCategory").value,
      targetGroup: document.getElementById("announcementGroup").value,
    };

    const res = await fetch(`${API_BASE_URL}/api/announcement`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    showJson(announcementOutput, data);
  } catch (error) {
    announcementOutput.textContent = error.message;
  }
});

document.getElementById("uploadDocument").addEventListener("click", async () => {
  try {
    const fileInput = document.getElementById("documentFile");

    if (!fileInput.files.length) {
      documentOutput.textContent = "Please choose a file first.";
      return;
    }

    documentOutput.textContent = "Uploading document and registering hash...";

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);
    formData.append("title", document.getElementById("documentTitle").value);
    formData.append("targetGroup", document.getElementById("documentGroup").value);

    const res = await fetch(`${API_BASE_URL}/api/document`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    showJson(documentOutput, data);
  } catch (error) {
    documentOutput.textContent = error.message;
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
      `;
      announcementList.appendChild(div);
    }
  } catch (error) {
    announcementList.textContent = error.message;
  }
});
