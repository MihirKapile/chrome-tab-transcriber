import { blobToBase64, mergeOverlap, retryWithBackoff } from "./utils.js";

let mediaRecorder = null;
let audioChunks = [];
let last3Seconds = null;
let recordingTabId = null;
let chunkInterval = null;

const BACKEND_URL = "http://localhost:5000/transcribe";

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id });
});


chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "startRecording") {
    startRecording(msg.tabId);
  } else if (msg.action === "stopRecording") {
    stopRecording();
  }
});

function startRecording(tabId) {
  recordingTabId = tabId;

  chrome.tabCapture.capture({ audio: true, video: false }, stream => {
    if (!stream) {
      console.error("Failed to capture tab audio");
      chrome.runtime.sendMessage({ action: "error", message: "Failed to capture tab audio" });
      return;
    }

    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.ondataavailable = e => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      if (audioChunks.length === 0) return;

      const blob = new Blob(audioChunks, { type: "audio/webm" });
      audioChunks = [];

      const combinedBlob = await mergeOverlap(last3Seconds, blob, 3000);
      last3Seconds = blob.slice(blob.size - 3 * 1000, blob.size);

      try {
        await retryWithBackoff(async () => {
          const base64Audio = await blobToBase64(combinedBlob);
          const res = await fetch(BACKEND_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audio: base64Audio })
          });
          if (!res.ok) throw new Error("Backend API failed");
          const data = await res.json();
          chrome.storage.local.set({ lastTranscript: data.transcript });
          chrome.runtime.sendMessage({ action: "updateTranscript", transcript: data.transcript });
        });
      } catch (err) {
        console.error("Transcription error:", err);
        chrome.runtime.sendMessage({ action: "error", message: "Transcription failed. Will retry automatically." });
      }
    };

    mediaRecorder.start();

    chunkInterval = setInterval(() => {
      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
        mediaRecorder.start();
      }
    }, 30000);

    chrome.runtime.sendMessage({ action: "status", message: "Recording started" });
  });
}

function stopRecording() {
  if (chunkInterval) clearInterval(chunkInterval);
  if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
  mediaRecorder = null;
  recordingTabId = null;
  chrome.runtime.sendMessage({ action: "status", message: "Recording stopped" });
}
