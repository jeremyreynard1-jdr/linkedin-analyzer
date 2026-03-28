import { NextResponse } from 'next/server';
import { analyzeProfileStream } from '@/lib/analyze';
import { getMyProfile, getMyActivity } from '@/lib/db';

export async function POST(request) {
  try {
    const { profileText, activityText } = await request.json();

    if (!profileText) {
      return NextResponse.json({ error: 'Profile text is required' }, { status: 400 });
    }

    const myProfile = await getMyProfile();
    const myActivity = await getMyActivity();

    // Combine user's profile and activity for richer commonalities
    let myContext = myProfile || '';
    if (myActivity) {
      myContext += `\n\nMY ACTIVITY (posts, comments, likes, reactions):\n${myActivity}`;
    }

    const stream = await analyzeProfileStream({
      profileText,
      activityText: activityText || null,
      myProfile: myContext || null,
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

          // Parse the complete JSON
          const jsonMatch = fullText.match(/\{[\s\S]*\}/);
          if (!jsonMatch) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'error', error: 'Failed to parse analysis' })}\n\n`)
            );
          } else {
            const analysis = JSON.parse(jsonMatch[0]);
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'done', analysis })}\n\n`)
            );
          }
        } catch (err) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'error', error: err.message || 'Analysis failed' })}\n\n`)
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
    const message = err?.error?.message || err.message || 'Analysis failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
