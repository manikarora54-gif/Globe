import Anthropic from "@anthropic-ai/sdk";
import { dataProvider } from "@/lib/data-provider";
import { getCountryByNumericId } from "@/data/countries";

export const runtime = "nodejs";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface RequestBody {
  messages: ChatMessage[];
  context: {
    countryId?: string | null;
    cityId?: string | null;
    eventId?: string | null;
    year?: number;
    historyMode?: boolean;
  };
}

function buildSystemPrompt(context: RequestBody["context"]): string {
  const parts: string[] = [
    "You are Atlas AI, the in-app assistant for World Atlas, an interactive 3D globe encyclopedia.",
    "You answer questions about geography, history, culture, economics, and politics for whatever place, era, or event the user currently has selected in the app.",
    "Ground rules:",
    "- Be concise and specific. Prefer short paragraphs or tight bullet lists over long essays.",
    "- Never fabricate specific statistics, dates, quotes, or names you are not confident about. If you are unsure, say so plainly instead of guessing.",
    "- When you state a fact that could be disputed or is time-sensitive (populations, GDP, current leaders), note that it is approximate and may have changed.",
    "- Use neutral, encyclopedic language for political and historical topics; present multiple perspectives on contested history rather than a single verdict.",
    "- Do not invent relationships between countries, people, or events that are not well established.",
  ];

  if (context.countryId) {
    const c = getCountryByNumericId(context.countryId);
    if (c) {
      parts.push(
        `\nCurrently selected country: ${c.name} (${c.officialName}). Capital: ${c.capital}. Continent: ${c.continent}. ` +
          `Government: ${c.government}. Population: ~${c.population.toLocaleString()} (${c.populationYear}). ` +
          `GDP: ~$${(c.economy.gdpUsd / 1e12).toFixed(2)}T (${c.economy.gdpYear}).`
      );
    }
  }
  if (context.cityId) {
    const city = dataProvider.getCity(context.cityId);
    if (city) {
      parts.push(`\nCurrently selected city: ${city.name}, ${getCountryByNumericId(city.countryId)?.name ?? ""}.`);
    }
  }
  if (context.eventId) {
    const event = dataProvider.getEvent(context.eventId);
    if (event) {
      parts.push(`\nCurrently selected historical event: "${event.title}" (${event.year}) in ${event.location}.`);
    }
  }
  if (context.historyMode && typeof context.year === "number") {
    parts.push(
      `\nThe user is in History Mode, browsing the timeline at year ${context.year < 0 ? `${-context.year} BC` : `${context.year} AD`}. ` +
        `When the user says "here" or "now" or "this period", interpret it relative to the selected place and this year.`
    );
  }

  return parts.join("\n");
}

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          "Atlas AI isn't configured yet. Set the ANTHROPIC_API_KEY environment variable to enable the assistant.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request body." }), { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return new Response(JSON.stringify({ error: "No messages provided." }), { status: 400 });
  }

  const client = new Anthropic({ apiKey });
  const system = buildSystemPrompt(body.context ?? {});

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      try {
        const anthropicStream = client.messages.stream({
          model: process.env.ATLAS_AI_MODEL || "claude-sonnet-5",
          max_tokens: 1024,
          system,
          messages: body.messages.slice(-20).map((m) => ({ role: m.role, content: m.content })),
        });

        anthropicStream.on("text", (delta) => {
          controller.enqueue(encoder.encode(delta));
        });

        await anthropicStream.finalMessage();
        controller.close();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Atlas AI ran into an error.";
        controller.enqueue(encoder.encode(`\n\n[Atlas AI error: ${message}]`));
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
