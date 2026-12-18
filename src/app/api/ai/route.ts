import { NextResponse } from 'next/server';
import { AiError, callClaude } from '../../../lib/claude';
import { checkCode, isOpen } from '../../../lib/codes';
import { SYSTEM, userText } from '../../../lib/prompt';

export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { grade?: string; question?: string; lines?: string[]; code?: string };
  if (!isOpen() && !checkCode(body.code || '')?.all) return NextResponse.json({ error: '이용권 코드가 있어야 쓸 수 있습니다.' }, { status: 403 });
  const lines = (body.lines || []).slice(0, 14).map((l) => String(l).slice(0, 300));
  if (!lines.length) return NextResponse.json({ error: '놓은 카드가 없습니다.' }, { status: 400 });
  try {
    const text = await callClaude({ system: SYSTEM, maxTokens: 400, messages: [{ role: 'user', content: userText(body.grade || '', body.question || '', lines) }] });
    return NextResponse.json({ text });
  } catch (e) {
    const err = e as AiError; return NextResponse.json({ error: err.message || 'AI가 답하지 못했습니다.' }, { status: err.status || 500 });
  }
}
