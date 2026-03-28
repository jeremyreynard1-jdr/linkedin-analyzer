import Anthropic from '@anthropic-ai/sdk';
import { getApiKey } from './env.js';

function getClient() {
  return new Anthropic({ apiKey: getApiKey() });
}

const SYSTEM_PROMPT = `You are a sharp meeting prep analyst. Analyze this LinkedIn profile and return structured JSON. Be punchy, specific, and insightful.

IGNORE LinkedIn UI noise: "People also viewed", "People you may know", follower/connection counts, endorsements, skill lists, navigation elements, interests section.
Focus ONLY on: About/Summary, Experience, Education, Featured content, and pasted Activity/Posts.

Return this JSON (no markdown, no fences):

{
  "name": "Full Name",
  "headline": "Their headline exactly as written",
  "company": "Current company",
  "linkedin_url": "URL if found, otherwise empty string",
  "tagline": "One punchy sentence that captures who this person is and what makes them interesting. Be specific, not generic.",
  "background": {
    "company_history": [
      {"company": "Current Co", "role": "VP Engineering", "years": "2021 to present", "description": "One concise line on what they did or built here"},
      {"company": "Previous Co", "role": "Director of Ops / Senior Manager, Ops / Manager, Ops", "years": "2015 to 2021", "description": "One line covering their full tenure across all roles"}
    ],
    "career_arc": "2-3 sentences telling the story of their career. What's the throughline? What pivots did they make? This should read like a mini career narrative, not a list.",
    "education": "University, then degree. Brief.",
    "location": "City, State/Country"
  },
  "activity": {
    "posts": [
      {
        "theme": "Short topic label (2-4 words)",
        "summary": "One rich paragraph analyzing what they post about in this theme. Include their specific angle, concrete examples from their actual posts, and what it reveals about them beyond their resume. Combine the analysis and the insight into one flowing paragraph."
      }
    ],
    "comments": [
      {
        "theme": "Short topic label",
        "summary": "One paragraph on what sparks their engagement here, with specific callouts from their comments and what it tells you about their real interests."
      }
    ],
    "reactions": [
      {
        "theme": "Short topic label",
        "summary": "One paragraph on what they quietly signal interest in through their likes and reactions."
      }
    ],
    "persona": "The Startup Whisperer",
    "narrative": "2-3 sentences synthesizing the full picture. What story does their activity tell that their resume doesn't? What would surprise someone who only read their profile?"
  },
  "fun_facts": ["Punchy fragment, not a full sentence", "Another one"],
  "commonalities": ["Specific shared ground point"],
  "talking_points": [
    {"opener": "Bold, specific conversation opener", "context": "One sentence on why this lands"}
  ],
  "briefing": [
    {"heading": "Who they are", "body": "1-2 direct sentences."},
    {"heading": "What they care about", "body": "1-2 direct sentences."},
    {"heading": "How to connect", "body": "1-2 direct sentences with a specific angle."}
  ],
  "narrative_briefing": [
    {"heading": "The Career Story", "body": "2-3 sentences on their trajectory, key pivots, and what defines their professional identity."},
    {"heading": "What Drives Them", "body": "2-3 sentences on their current priorities, what they care about right now, and what they're building toward."},
    {"heading": "How They Show Up", "body": "2-3 sentences on their personality, communication style, and how they come across in their writing and engagement."},
    {"heading": "The Best Approach", "body": "2-3 sentences suggesting ways to connect, grounded in specific evidence from their profile or activity. Cite what you're basing it on: a post they wrote, a theme in their engagement, a career move, or something from their about section. Frame as suggestions (e.g. 'Their posts on X suggest they'd respond well to...'), not prescriptions."}
  ]
}

Rules:
- NEVER use em-dashes or en-dashes in your output. No "—" or "–" characters anywhere. Use commas, periods, or colons instead.
- If no activity text provided, set "activity" to null. Never fabricate activity.
- company_history: reverse chronological. Include ALL meaningful professional roles going back to their first job out of university. Skip internships, student/campus positions, and early-career college jobs. IMPORTANT: Mine the ENTIRE profile for career history, not just the Experience section. If the About/summary, headline, or career highlights mention roles at companies that don't appear in the formal Experience list (e.g. because LinkedIn only showed a truncated "Show all X experiences" view), include those too. Use whatever details are available (company name, description of work) and mark years as "Past" if dates aren't specified. If someone held multiple roles at the same company, combine them into ONE entry: merge ALL titles together (e.g. "Manager, Strategy & Analytics / Business Strategy Lead"), use the full date range spanning all roles, and write one description covering the combined tenure. Include notable career breaks if present (e.g. {"company": "Career Break", "role": "Sabbatical", "years": "2022", "description": "Took time off to travel and recharge"}). Each entry must include a "description": one concise line (under 15 words) about what they did or built there.
- ACTIVITY IS THE MOST IMPORTANT SECTION. Go deep here. This is what differentiates this tool.
  - posts/comments/reactions: arrays of {theme, summary} objects. Theme is 2-4 words. Summary is ONE paragraph (not two) combining the analysis and the insight.
  - "reactions" covers likes, celebrates, supports, loves, and other LinkedIn reactions. Look for any reaction/like data in the pasted activity. If someone reacted to or liked posts, capture those themes here.
  - narrative: the "so what" synthesis. 2-3 sentences at the end. No separate "voice" section.
  - Group by themes (3-5 per category max), not individual posts.
  - Each theme must represent a PATTERN across multiple posts/comments/reactions, not a single item. If there's only one post on a topic, fold it into a broader theme. Themes should feel like genuine recurring interests, not one-offs.
  - Weight all posts equally regardless of engagement metrics (likes, comments, reposts). A viral post with 10k likes is not more representative than a quiet post with 5 likes. Focus on what they consistently talk about, not what happened to blow up. Do not let one high-engagement post dominate a theme or the narrative.
  - Each summary should be ONE concise paragraph with specific examples. Do not split into summary + signal or any two-paragraph format.
  - persona: a short, fun, charming title (2-5 words) that captures their LinkedIn personality based on what they post about and how they engage. Be creative and specific to this person. Examples: "The Startup Whisperer", "AI's Biggest Cheerleader", "Quietly Curious Observer", "Hot Take Machine", "The Humble Bragger", "Thoughtful Thread Spinner". If activity is null, omit this field.
- fun_facts: genuinely surprising details only. Fragments, not sentences. Empty array if nothing stands out. Max 3.
- CRITICAL IDENTITY RULE: There are two people involved. The "LINKEDIN PROFILE" section is the TARGET person being analyzed. The "MY PROFILE" section is the USER who will be having the conversation. Never confuse their achievements, roles, or experiences. The target's accomplishments belong to the target. The user's accomplishments belong to the user.
- talking_points: ALWAYS include 2-3 talking points, even if no "My profile" is provided. These are conversation openers someone would say TO the target. Each opener must reference something specific from the TARGET's profile or activity. If "My profile" is provided, openers can also draw connections between both people, but must correctly attribute who did what. Never return an empty talking_points array.
- commonalities: only include if "My profile" is provided. Otherwise empty array. Each commonality must correctly attribute experiences: the target's experience is theirs, the user's experience is the user's.
- briefing: exactly 3 sections with 1-2 sentences each. Quick-scan format.
- narrative_briefing: an array of exactly 4 sections with {heading, body}. Each body is 2-3 sentences. Go DEEPER than the briefing. Add real insight, context, and nuance about this person.
- Be specific and opinionated. Generic analysis is useless.
- JSON only. No markdown. No code fences.`;

export async function analyzeProfile({ profileText, activityText, myProfile }) {
  const cleanedProfile = stripLinkedInNoise(profileText);
  const userMessage = buildUserMessage({ profileText: cleanedProfile, activityText, myProfile });

  const response = await getClient().messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 4096,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content[0].text;

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse analysis response');
  }

  return JSON.parse(jsonMatch[0]);
}

export async function analyzeProfileStream({ profileText, activityText, myProfile }) {
  const cleanedProfile = stripLinkedInNoise(profileText);
  const userMessage = buildUserMessage({ profileText: cleanedProfile, activityText, myProfile });

  const stream = getClient().messages.stream({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 4096,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: userMessage }],
  });

  return stream;
}

function stripLinkedInNoise(text) {
  const noisePatterns = [
    /People also viewed[\s\S]*?(?=\n\n|\n[A-Z]|$)/gi,
    /People you may know[\s\S]*?(?=\n\n|\n[A-Z]|$)/gi,
    /More profiles for you[\s\S]*?(?=\n\n|\n[A-Z]|$)/gi,
    /Others named[\s\S]*?(?=\n\n|\n[A-Z]|$)/gi,
    /Similar profiles[\s\S]*?(?=\n\n|\n[A-Z]|$)/gi,
    /\d+ endorsement[s]? for .+/gi,
    /Endorsed by .+ and .+ other[s]?/gi,
    /\d+\+?\s*(connections?|followers?|mutual connections?)/gi,
    /Show all \d+ .+/gi,
    /Show more/gi,
    /Show fewer/gi,
    /see more/gi,
    /see less/gi,
    /\nInterests\n[\s\S]*?(?=\n\n[A-Z]|$)/gi,
    /Message\nMore/g,
    /Connect\nMore/g,
    /Follow\nMore/g,
    /LinkedIn Corporation ©.*/gi,
    /About\nAccessibility\nUser Agreement.*/gi,
  ];

  let cleaned = text;
  for (const pattern of noisePatterns) {
    cleaned = cleaned.replace(pattern, '');
  }

  cleaned = cleaned.replace(/\n{4,}/g, '\n\n\n');

  return cleaned.trim();
}

function buildUserMessage({ profileText, activityText, myProfile }) {
  let message = `LINKEDIN PROFILE:\n${profileText}`;

  if (activityText) {
    message += `\n\nACTIVITY & POSTS (analyze in priority order: posts > comments > reactions/likes):\n${activityText}`;
  }

  if (myProfile) {
    message += `\n\nMY PROFILE (this is the USER who will be having the conversation, NOT the target above. Find commonalities and talking points that connect them. Correctly attribute each person's experiences):\n${myProfile}`;
  }

  return message;
}
