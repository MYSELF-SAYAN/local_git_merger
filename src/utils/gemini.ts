import OpenAI from "openai";

const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

const MODEL_ID = "gemini-3-flash-preview";

// const openai = new OpenAI({
//   apiKey: apiKey || "",
//   baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
//   dangerouslyAllowBrowser:true
// });

// simple retry wrapper for SDK calls
const withRetry = async <T>(
  fn: () => Promise<T>,
  retries = 5
): Promise<T> => {
  const delays = [1000, 2000, 4000, 8000, 16000];

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((res) => setTimeout(res, delays[i]));
    }
  }

  throw new Error("Retry failed");
};

export const callGemini = async (userPrompt: string, systemPrompt?: string): Promise<string> => {
  const res = await fetch("/api/gemini", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt: userPrompt, systemPrompt }),
  });

  const data = await res.json();
  return data.text || "";
};