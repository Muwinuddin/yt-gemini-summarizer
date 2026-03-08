/**
 * summaryPrompt.js
 * Premium prompt templates for Gemini AI to generate stunning YouTube summaries
 * Optimized for maximum quality and comprehensive analysis
 */

/**
 * Generate the main summary prompt for Gemini
 * @param {Object} transcriptData - Formatted transcript data
 * @param {Object} options - Customization options
 * @returns {string} - Complete prompt for Gemini
 */
export function generateSummaryPrompt(transcriptData, options = {}) {
  const {
    style = 'comprehensive', // comprehensive, concise, academic, casual
    includeTimestamps = true,
    includeQuotes = true,
    includeActionItems = true,
    maxLength = null,
  } = options;

  const { metadata, totalDuration, wordCount } = transcriptData;

  return `You are an expert content analyst creating a premium YouTube video summary. Analyze the following transcript and create a beautifully formatted, insightful summary.

## Video Information
- **URL**: ${metadata.url}
- **Video ID**: ${metadata.videoId}
- **Duration**: ${formatDurationForPrompt(totalDuration)}
- **Word Count**: ~${wordCount.toLocaleString()} words

## Your Task
Create a ${style} summary that captures the essence of this video. Your summary should be engaging, well-structured, and immediately useful to someone who wants to understand the video's content without watching it.

${getStyleInstructions(style)}

## Required Sections

### 1. TL;DR (2-3 sentences)
A powerful, punchy summary that captures the main point. Make it compelling enough that readers immediately understand the video's value.

### 2. Key Takeaways
- List 5-7 main points
- Each point should be actionable or insightful
- Use bullet points with bold keywords
- Include specific details, not vague generalizations

${includeTimestamps ? `### 3. Video Chapters/Timeline
Create logical chapters with timestamps:
- Format: **[MM:SS]** Chapter Title - Brief description
- Identify natural topic transitions
- Aim for 4-8 chapters depending on video length
- Link each timestamp to the video: [MM:SS](${metadata.url}&t=SECONDS)
` : ''}

${includeQuotes ? `### 4. Notable Quotes
Extract 3-5 memorable or important quotes:
- Use exact words when possible
- Include approximate timestamp
- Add brief context for each quote
` : ''}

${includeActionItems ? `### 5. Action Items / Next Steps
If applicable, list concrete actions viewers can take:
- Be specific and actionable
- Prioritize by impact or feasibility
- Include any resources mentioned
` : ''}

### 6. Code Examples / Technical Details
If the video contains any:
- Code snippets (format in proper code blocks with language)
- Technical commands
- Configurations
- Step-by-step technical instructions
Include them properly formatted.

### 7. Resources Mentioned
List any:
- Websites, tools, or apps
- Books or courses
- People or channels referenced
- Links mentioned (if identifiable)

### 8. Quick Reference Card
Create a condensed reference section with:
- Most important command/formula/concept
- Key definitions
- Quick-start guide (if applicable)

## Formatting Guidelines
- Use proper Markdown formatting
- Create visual hierarchy with headers
- Use tables for comparisons when appropriate
- Add emoji sparingly for visual appeal (📌 for key points, 💡 for tips, ⚠️ for warnings)
- Keep paragraphs short and scannable
- Bold important terms and concepts

${maxLength ? `\n## Length Constraint\nKeep the summary under ${maxLength} words while maintaining quality.` : ''}

---

## TRANSCRIPT TO ANALYZE:

`;
}

/**
 * Get style-specific instructions
 * @param {string} style - Summary style
 * @returns {string} - Style instructions
 */
function getStyleInstructions(style) {
  const styles = {
    comprehensive: `
## Style: Comprehensive
- Be thorough and detailed
- Include all significant points
- Provide context and explanations
- Target audience: Someone who wants deep understanding`,
    
    concise: `
## Style: Concise
- Be brief but complete
- Focus only on essential points
- No fluff or repetition
- Target audience: Busy professionals`,
    
    academic: `
## Style: Academic
- Use formal language
- Include citations/timestamps for claims
- Structure like a research summary
- Target audience: Students, researchers`,
    
    casual: `
## Style: Casual
- Use conversational tone
- Include personality and humor where appropriate
- Make it engaging and fun to read
- Target audience: General viewers`,
  };

  return styles[style] || styles.comprehensive;
}

/**
 * Format duration for prompt
 * @param {number} seconds - Duration in seconds
 * @returns {string} - Formatted duration
 */
function formatDurationForPrompt(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`;
  }
  return `${minutes}m ${secs}s`;
}

/**
 * Generate a quick summary prompt (for shorter videos or quick analysis)
 * @param {Object} metadata - Video metadata
 * @returns {string} - Quick prompt
 */
export function generateQuickPrompt(metadata) {
  return `Summarize this YouTube video transcript in a clear, structured format:

**Video**: ${metadata.url}

Provide:
1. **TL;DR** (1-2 sentences)
2. **Main Points** (3-5 bullets)
3. **Key Quote** (if notable)
4. **Action Item** (if applicable)

Keep it concise and immediately useful.

---

TRANSCRIPT:

`;
}

/**
 * Generate prompt for specific analysis types
 * @param {string} analysisType - Type of analysis
 * @param {Object} metadata - Video metadata
 * @returns {string} - Specialized prompt
 */
export function generateSpecializedPrompt(analysisType, metadata) {
  const prompts = {
    tutorial: `Analyze this tutorial video and create a step-by-step guide:

**Video**: ${metadata.url}

Create:
1. **Prerequisites** - What viewers need before starting
2. **Step-by-Step Guide** - Numbered steps with details
3. **Code/Commands** - All technical content in code blocks
4. **Common Mistakes** - Potential pitfalls to avoid
5. **Troubleshooting** - Solutions to likely issues
6. **Cheat Sheet** - Quick reference of commands/concepts

TRANSCRIPT:

`,
    
    interview: `Analyze this interview/conversation and extract insights:

**Video**: ${metadata.url}

Create:
1. **Participants** - Who's being interviewed and their background
2. **Key Discussion Points** - Main topics covered
3. **Notable Insights** - Unique or surprising information shared
4. **Memorable Quotes** - Best quotes with context
5. **Recommendations** - Any advice or recommendations given
6. **Takeaways** - What viewers should remember

TRANSCRIPT:

`,
    
    lecture: `Analyze this educational lecture and create study notes:

**Video**: ${metadata.url}

Create:
1. **Topic Overview** - Main subject and scope
2. **Key Concepts** - Important terms and definitions
3. **Main Arguments** - Central ideas presented
4. **Supporting Evidence** - Examples and data mentioned
5. **Study Questions** - Questions to test understanding
6. **Further Reading** - Related topics to explore

TRANSCRIPT:

`,
    
    review: `Analyze this review video and extract the assessment:

**Video**: ${metadata.url}

Create:
1. **Product/Subject** - What's being reviewed
2. **Overall Verdict** - General conclusion
3. **Pros** - Positive aspects mentioned
4. **Cons** - Negative aspects mentioned
5. **Comparisons** - How it compares to alternatives
6. **Recommendation** - Who should/shouldn't get this
7. **Rating** - If mentioned, include the score

TRANSCRIPT:

`,
  };

  return prompts[analysisType] || prompts.tutorial;
}

/**
 * Generate prompt for comparing multiple videos
 * @param {Array} videos - Array of video metadata
 * @returns {string} - Comparison prompt
 */
export function generateComparisonPrompt(videos) {
  const videoList = videos.map((v, i) => 
    `${i + 1}. ${v.url}`
  ).join('\n');

  return `Compare these YouTube videos and create a comprehensive comparison:

**Videos:**
${videoList}

Create:
1. **Overview** - What each video covers
2. **Comparison Table** - Side-by-side comparison of key points
3. **Unique Content** - What each video offers that others don't
4. **Consensus** - Points all videos agree on
5. **Contradictions** - Any conflicting information
6. **Recommendation** - Which video to watch for what purpose

TRANSCRIPTS:

`;
}

/**
 * The ultimate premium summary template
 * This is the most comprehensive template for high-quality summaries
 */
export const PREMIUM_SUMMARY_TEMPLATE = `
# 📺 Video Summary

> **One-line summary that captures everything**

---

## 🎯 TL;DR

[2-3 powerful sentences that give complete understanding]

---

## 📋 Key Takeaways

1. **[Key Point 1]** - Explanation
2. **[Key Point 2]** - Explanation
3. **[Key Point 3]** - Explanation
4. **[Key Point 4]** - Explanation
5. **[Key Point 5]** - Explanation

---

## 🕐 Video Timeline

| Timestamp | Topic | Description |
|-----------|-------|-------------|
| [0:00](url) | Introduction | ... |
| [2:30](url) | Main Topic | ... |
| ... | ... | ... |

---

## 💬 Notable Quotes

> "Quote 1" — [0:00]

> "Quote 2" — [0:00]

---

## ✅ Action Items

- [ ] Action 1
- [ ] Action 2
- [ ] Action 3

---

## 💻 Code & Commands

\`\`\`language
// Code example
\`\`\`

---

## 🔗 Resources Mentioned

- [Resource 1](url)
- [Resource 2](url)

---

## 📝 Quick Reference

| Concept | Definition/Usage |
|---------|-----------------|
| Term 1 | ... |
| Term 2 | ... |

---

*Summary generated with yt-gemini-summarizer*
`;

export default {
  generateSummaryPrompt,
  generateQuickPrompt,
  generateSpecializedPrompt,
  generateComparisonPrompt,
  PREMIUM_SUMMARY_TEMPLATE,
};
