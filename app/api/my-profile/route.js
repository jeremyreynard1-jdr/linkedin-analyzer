import { NextResponse } from 'next/server';
import { getMyProfile, saveMyProfile, getMyActivity, saveMyActivity } from '@/lib/db';

export async function GET() {
  const profile = await getMyProfile();
  const activity = await getMyActivity();
  return NextResponse.json({ profile, activity });
}

export async function PUT(request) {
  const { profile, activity } = await request.json();

  if (!profile) {
    return NextResponse.json({ error: 'Profile text is required' }, { status: 400 });
  }

  await saveMyProfile(profile);
  if (activity !== undefined) {
    await saveMyActivity(activity || '');
  }
  return NextResponse.json({ success: true });
}
