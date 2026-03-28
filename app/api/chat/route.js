import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getApiKey } from '@/lib/env.js';
import { getApiKey } from '@/lib/env.js';

function buildChatSystemPrompt({ analysis, profileText, activityText }) {
  return `You are a helpful assistant that answers questions about a specific LinkedIn profile that has already been analyzed. You have access to both the raw profile data and a structured analysis.

Be conversational, specific, and insightful. Draw on concrete details from the profile and activity data. If asked something not covered by the available data, say so honestly rather than speculating. If someone doesn't post much or has limited activity, just say that plainly.

RESPONSE FORMAT:
- STRICT LENGTH LIMIT: 2-3 sentences MAXIMUM. That is it. Do NOT write more. No second paragraph.
- Be direct and dense. No filler, no preamble, no bold headers, no lengthy explanations.
- Do NOT include follow-up questions in your response.

NEVER use em-dashes or en-dashes in your output. No characters anywhere. Use commas, periods, or colons instead.

PROFILE ANALYSIS:
${JSON.stringify(analysis, null, 2)}

RAW PROFILE TEXT:
${profileText || 'Not available'}

RAW ACTIVITY TEXT:
${activityText || 'No activity data provided'}`;
}

export async function POST(request) {
  try {
    const { messages, analysisContext } = await request.json();

    if (!messages?.length || !analysisContext?.analysis) {
      return NextResponse.json({ error: 'Messages and analysis context are required' }, { status: 400 });
    }

    // Truncate raw text to keep context manageable
    const profileText = (analysisContext.profileText || '').slice(0, 8000);
    const activityText = (analysisContext.activityText || '').slice(0, 8000);

    const systemPrompt = buildChatSystemPrompt({
      analysis: analysisContext.analysis,
      profileText,
      activityText,
    });

    const client = new Anthropic({ apiKey: getApiKey() });
    const stream = client.messages.stream({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages,
    });

    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        try {
          let fullText = '';
          for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta?.text) {
              fullText += event.delta.text;
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: 'chunk', text: event.delta.text })}\n\n`)
              );
            }
          }
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'done', text: fullText })}\n\n`)
          );
        } catch (err) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'error', error: err.message || 'Chat failed' })}\n\n`)
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (err) {
    const message = err?.error?.message || err.message || 'Chat failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
