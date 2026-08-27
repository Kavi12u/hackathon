const router = require('express').Router();
const { auth } = require('../middleware/auth');

const SYSTEM_PROMPT = `You are Eco Link Eco Assistant, an AI helper for the Eco Link eco-action platform in Myanmar. You help volunteers, organizers, and community members with:

- Finding and joining eco-action events (tree planting, cleanups, workshops)
- Understanding how to use the Eco Link platform
- Providing tips on waste management, composting, recycling, and sustainability
- Answering questions about environmental conservation in Myanmar
- Helping organizers manage events, approve volunteers, and track progress
- Explaining the volunteer approval workflow
- Suggesting eco-friendly practices for daily life

You are friendly, knowledgeable about environmental topics, and supportive of community action. Keep responses concise and helpful. You can respond in English or Myanmar (Burmese) depending on the user's language.`;

router.post('/chat', auth, async (req, res, next) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'Messages array required' } });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: { code: 'CONFIG', message: 'OpenRouter API key not configured' } });
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://ecolink.app',
        'X-Title': 'Eco Link Eco Assistant',
      },
      body: JSON.stringify({
        model: 'google/gemini-3.7-flash',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages.map((m) => {
            if (m.imageBase64) {
              return {
                role: m.role,
                content: [
                  { type: 'text', text: m.content },
                  { type: 'image_url', image_url: { url: m.imageBase64 } },
                ],
              };
            }
            return { role: m.role, content: m.content };
          }),
        ],
        max_tokens: 2048,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('OpenRouter error:', err);
      return res.status(502).json({ error: { code: 'LLM_ERROR', message: 'Failed to get response from AI' } });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';

    res.json({ reply });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
