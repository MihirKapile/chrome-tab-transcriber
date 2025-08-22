const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const status = document.getElementById("status");
const transcriptContainer = document.getElementById("transcriptContainer");
const copyBtn = document.getElementById("copyBtn");

startBtn.onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    chrome.runtime.sendMessage({ action: "startRecording", tabId: tabs[0].id });
    status.textContent = "Starting...";
  });
};

stopBtn.onclick = () => {
  chrome.runtime.sendMessage({ action: "stopRecording" });
  status.textContent = "Stopping...";
};

copyBtn.onclick = async () => {
  const result = await chrome.storage.local.get("lastTranscript");
  if (result.lastTranscript) {
    navigator.clipboard.writeText(result.lastTranscript);
    alert("Transcript copied!");
  }
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "updateTranscript") {
    const p = document.createElement("p");
    p.textContent = msg.transcript;
    transcriptContainer.appendChild(p);
    transcriptContainer.scrollTop = transcriptContainer.scrollHeight;
  } else if (msg.action === "status") {
    status.textContent = msg.message;
  } else if (msg.action === "error") {
    status.textContent = `Error: ${msg.message}`;
  }
});
