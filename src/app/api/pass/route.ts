import { NextResponse } from 'next/server';
import { checkCode, isOpen } from '../../../lib/codes';

export const dynamic = 'force-dynamic';
export async function GET() { return NextResponse.json({ open: isOpen(), ai: !!process.env.ANTHROPIC_API_KEY }); }
export async function POST(req: Request) {
  const { code } = (await req.json().catch(() => ({}))) as { code?: string };
  if (isOpen()) return NextResponse.json({ open: true });
  const r = checkCode(code || '');
  if (!r) return NextResponse.json({ error: '맞는 코드가 없습니다. 글자를 다시 확인해 주세요.' }, { status: 404 });
  return NextResponse.json(r);
}
