import { NextResponse } from 'next/server';
import { getProfile, updateProfile, deleteProfile } from '@/lib/db';

export async function GET(request, { params }) {
  const { id } = await params;
  const profile = await getProfile(parseInt(id));

  if (!profile) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  }

  // Parse JSON fields
  return NextResponse.json({
    ...profile,
    analysis: profile.analysis ? JSON.parse(profile.analysis) : null,
    topics: profile.topics ? JSON.parse(profile.topics) : null,
  });
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const data = await request.json();
  const result = await updateProfile(parseInt(id), data);
  return NextResponse.json(result);
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  const result = await deleteProfile(parseInt(id));
  return NextResponse.json(result);
}
