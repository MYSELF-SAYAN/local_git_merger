import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY!,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

export async function POST(req: Request) {
  try {
    const { prompt, systemPrompt } = await req.json();

    const response = await openai.chat.completions.create({
      model: "gemini-3-flash-preview",
      messages: [
        {
          role: "system",
          content: systemPrompt || "You are a helpful AI assistant.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    return Response.json({
      text: response.choices?.[0]?.message?.content || "",
    });
  } catch (err: any) {
    return Response.json(
      { error: err.message || "Something went wrong" },
      { status: 500 }
    );
  }
}