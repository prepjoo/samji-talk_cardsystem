// Claude를 부르는 단 하나의 창구. AI 열쇠는 서버(Vercel의 비밀 값)에만 둡니다.
// 필요한 값: ANTHROPIC_API_KEY
// 고를 수 있는 값: CLAUDE_MODEL, ANTHROPIC_VERSION, ANTHROPIC_WORKSPACE_ID, AI_PASSCODE

export type Msg = { role: 'user' | 'assistant'; content: string };

export class AiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

export async function callClaude(opts: { system: string; messages: Msg[]; maxTokens?: number }): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new AiError('AI 열쇠가 아직 연결되지 않았습니다. (ANTHROPIC_API_KEY)', 503);

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    authorization: `Bearer ${key}`,
    'anthropic-version': process.env.ANTHROPIC_VERSION || '2026-10-21',
  };
  if (process.env.ANTHROPIC_WORKSPACE_ID) headers['anthropic-workspace-id'] = process.env.ANTHROPIC_WORKSPACE_ID;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
      max_tokens: opts.maxTokens ?? 1500,
      system: opts.system,
      messages: opts.messages,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('[claude]', res.status, detail.slice(0, 500));
    if (res.status === 401 || res.status === 403) throw new AiError('AI 열쇠가 맞지 않습니다. Vercel의 비밀 값을 확인해 주세요.', 502);
    if (res.status === 429) throw new AiError('지금 AI를 쓰는 사람이 많습니다. 잠시 뒤에 다시 해 주세요.', 429);
    throw new AiError('AI가 답하지 못했습니다. 잠시 뒤에 다시 해 주세요.', 502);
  }

  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text || '').join('');
  if (!text) throw new AiError('AI가 빈 답을 보냈습니다. 다시 해 주세요.', 502);
  return text;
}
