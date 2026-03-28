import { NextResponse } from 'next/server';
import { getAllProfiles, searchProfiles, saveProfile } from '@/lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    const profiles = query ? await searchProfiles(query) : await getAllProfiles();

    // Parse JSON fields for the response
    const parsed = profiles.map(p => ({
      ...p,
      topics: p.topics ? JSON.parse(p.topics) : null,
      analysis: p.analysis ? JSON.parse(p.analysis) : null,
    }));

    return NextResponse.json(parsed);
  } catch (err) {
    return NextResponse.json({ error: err.message, stack: err.stack }, { status: 500 });
  }
}

export async function POST(request) {
  const data = await request.json();

  if (!data.name) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  const result = await saveProfile(data);
  return NextResponse.json(result, { status: 201 });
}
