# LinkedIn Profile Analyzer

A Claude Code-native tool for analyzing LinkedIn profiles before calls, interviews, and meetings. You are the analysis engine — use this framework to deliver consistent, actionable insights.

## Quick Start

1. **First time?** Ask the user to paste their own LinkedIn profile, then save it to `my-profile.md`
2. **Analyzing someone?** Get their profile text (Chrome or paste), run the analysis, save to the database
3. **Pre-meeting lookup?** Query the database with `node db.js get --name "Name"`

## Getting Profile Data

### Method 1: Chrome MCP (preferred if available)
Try to read the LinkedIn profile directly from the user's browser:
1. Call `tabs_context_mcp` to check for available tabs
2. Look for a LinkedIn tab (URL contains `linkedin.com/in/`)
3. Use `get_page_text` to extract the profile content
4. If no LinkedIn tab is open, fall back to Method 2

### Method 2: Copy/Paste (default)
Ask the user to paste the profile text. Accept two types of content:
- **Profile page**: The main LinkedIn profile (experience, education, skills, about)
- **Activity/posts**: Their recent posts, comments, and engagement (paste separately if available)

## Analysis Framework

When analyzing a profile, extract and organize the following. Always read `my-profile.md` first for comparison context.

### 1. Profile Summary
- Current role, company, and tenure
- Career trajectory (where they came from, pattern of moves)
- Education and notable credentials
- Geographic location

### 2. Key Interests & Themes
Based on their About section, experience descriptions, skills, and activity:
- What topics do they write/post about?
- What do they reshare or comment on?
- What causes or initiatives do they champion?

### 3. Topic Clusters
Group their interests into weighted categories, e.g.:
- AI & Technology: 40%
- Leadership & Management: 30%
- Sustainability: 20%
- Industry News: 10%

### 4. Communication Style
Analyze their posts/activity for:
- **Format preference**: Long-form thought pieces vs. quick takes vs. reshares
- **Tone**: Formal/corporate vs. casual/personal vs. data-driven
- **Engagement pattern**: Do they start conversations or amplify others?

### 5. Commonalities With You
Compare against `my-profile.md` to find:
- Shared connections, groups, or communities
- Overlapping industries or companies
- Similar education background
- Common interests or causes
- Shared career trajectory patterns

### 6. Suggested Talking Points
Based on their interests + your background, suggest:
- 3-5 specific conversation starters
- Topics where you can add genuine value
- Questions that show you've done your homework

### 7. Sensitivities & Watch-outs
- Topics they're strongly opinionated about (tread carefully if you disagree)
- Potential hot-button issues based on their public positions
- Things to avoid bringing up unless they do first

### 8. News & Influence Map
- Thought leaders they follow or engage with
- Publications and sources they reshare
- Industry voices they amplify

## Output Formats

Ask the user which format they want. Default to **Briefing Doc** if they don't specify.

### Briefing Doc Format
A structured, scannable one-pager:

```
# [Name] — Meeting Brief
## At a Glance
- Role: [current position]
- Company: [company] | Industry: [industry]
- Location: [location]
- Connected since: [if applicable]

## Background
[2-3 sentence career summary]

## What They Care About
[Topic clusters with percentages]

## What You Have in Common
[Bullet list of shared ground]

## Talking Points
1. [Specific starter based on shared interest]
2. [Question about their recent post/activity]
3. [Connection to your work/experience]

## Communication Style
[How to approach them — formal? casual? data-driven?]

## Watch-outs
[Anything to be careful about]

## Their Influence Map
[Who they follow, what they read]
```

### Conversational Format
A natural narrative:
> "Sarah is a VP of Engineering at Acme who's been in the enterprise SaaS space for 15 years. She started as an IC at Google, moved into management at Stripe, and has been at Acme for 3 years. She posts frequently about engineering culture and remote team management — that's clearly her passion area. You both have the Google connection and share an interest in developer experience. I'd open with her recent post about async communication..."

## Database Operations

All profile data is stored in SQLite via `db.js`. Run commands from the `linkedin-analyzer/` directory.

### Save a new profile
```bash
node db.js save \
  --name "John Doe" \
  --headline "VP Engineering at Acme" \
  --company "Acme" \
  --url "linkedin.com/in/johndoe" \
  --raw "full pasted profile text" \
  --activity "pasted activity text" \
  --analysis '{"summary": "...", "topics": {...}, ...}' \
  --topics '{"AI": 40, "Leadership": 30}' \
  --style "formal, long-form, data-driven"
```

### Look up a profile
```bash
node db.js get --name "John"      # fuzzy match
node db.js get --id 3             # exact ID
```

### List all profiles
```bash
node db.js list
```

### Update a profile (e.g., add activity data later)
```bash
node db.js update --id 3 --activity "new activity text" --analysis '{"updated": "..."}'
```

### Search across all profiles
```bash
node db.js search --query "AI"
```

### Delete a profile
```bash
node db.js delete --id 3
```

## Workflow Guidelines

### When saving analysis to the database
- Store the raw pasted text in `--raw` so it can be re-analyzed later
- Store activity text separately in `--activity`
- Store the structured analysis as JSON in `--analysis`
- Always include name, headline, and company at minimum

### When retrieving a profile
- Check the `updated_at` timestamp — if older than 30 days, suggest the user update it
- If activity data is missing, suggest adding it for a richer analysis

### Batch analysis
When the user has multiple meetings:
- Analyze each person individually
- Then provide cross-person insights: "All three of your meetings tomorrow are focused on AI governance"
- Note any connections between the people (same company, shared interests)

### Updating the user's profile
If the user changes roles or updates their LinkedIn, remind them to update `my-profile.md` so comparisons stay accurate.
