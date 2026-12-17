import { notFound } from 'next/navigation';
import Play from '../../../components/Play';
import { DECKS, DECK_IDS } from '../../../lib/decks';

export function generateStaticParams() { return DECK_IDS.map((deck) => ({ deck })); }
export default async function Page({ params }: { params: Promise<{ deck: string }> }) {
  const { deck } = await params;
  if (!DECKS[deck]) notFound();
  return <Play deckId={deck} />;
}
