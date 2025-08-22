import fetch from "node-fetch";

export async function transcribeWithGemini(base64Audio) {
  const res = await fetch("https://generativelanguage.googleapis.com/v1/audio:transcribe", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.GOOGLE_GEMINI_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      audio: base64Audio,
      model: "gemini-2.5-flash",
      config: {
        languageCode: "en-US",
        enableAutomaticPunctuation: true
      }
    })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini API request failed: ${text}`);
  }

  const data = await res.json();
  return data.transcript || "";
}