import Link from 'next/link';
import { DECKS } from '../lib/decks';
import OpenNote from '../components/OpenNote';

const BOX = [
  { id: 'cho', who: 'ogong', note: '초등 3~6학년 · 해요체' },
  { id: 'jung', who: 'palgye', note: '중·고등학생 · 합니다체' },
  { id: 'go', who: 'ojeong', note: '대학생과 취업 준비 · 합니다체' },
  { id: 'book', who: 'samjang', note: '보호자와 선생님 · 서문과 1장의 문장' },
];

export default function Home() {
  return (
    <main className="lobby">
      <header className="hero">
        <p className="eyebrow">삼지토크 카드 테이블</p>
        <h1>카드를 섞고, 옮기고, 세 마디로 말합니다</h1>
        <p className="lead">탁자 위의 카드 한 장을 들고 “이건 어디에 가지?”를 묻는 순간, 손이 먼저 움직입니다. 따져 묻고, 생각을 세우고, 세 마디로 말하는 워드댄싱을 온라인 탁자에서 이어 갑니다.</p>
        <div className="row"><Link className="btn gold" href="/table/cho">기본형 카드로 바로 해 보기</Link><Link className="btn" href="/read">먼저 읽기 자료 보기</Link></div>
        <OpenNote />
      </header>
      <section aria-label="카드 상자">
        <h2>카드 상자를 고르세요</h2>
        <div className="boxes">
          {BOX.map((b) => { const d = DECKS[b.id]; return (
            <Link key={b.id} className="box" href={`/table/${b.id}`}>
              <span className="boxart"><img src="/img/back.jpg" alt="" /><img className="boxface" src={`/img/${b.who}.jpg`} alt="" /></span>
              <span className="boxtext"><small>{d.grade}</small><b>{d.vol}</b><em>『{d.title}』</em><span>{b.note}</span><span>{Object.values(d.sets).reduce((n, s) => n + s.cards.length, 0)}장</span></span>
            </Link>
          ); })}
        </div>
      </section>
      <section className="steps" aria-label="배움의 세 걸음">
        <h2>세 걸음으로 놉니다</h2>
        <ol>
          <li><b>따져 묻기</b><span>상대의 말에서 빈 곳을 찾아 질문 카드를 내밉니다.</span></li>
          <li><b>생각 세우기</b><span>섞인 문장 카드를 <i className="dot d1">1</i> <i className="dot d2">2</i> <i className="dot d3">3</i> 세 무더기로 나누고 함정을 빼냅니다.</span></li>
          <li><b>세 마디로 말하기</b><span>카드를 말할 차례로 놓고, 손가락을 접으며 소리 내어 말합니다.</span></li>
        </ol>
      </section>
      <nav className="links" aria-label="다른 곳">
        <Link href="/read"><b>읽기 자료</b><span>왜 지금 삼지토크인가요 · 열 편</span></Link>
        <Link href="/shelf"><b>서가</b><span>초급·중급·고급 184권의 주제</span></Link>
        <Link href="/pass"><b>코드 넣기</b><span>카드 상자 코드와 이용권</span></Link>
        <Link href="/my"><b>내 기록</b><span>한 놀이와 내가 바꾼 카드</span></Link>
      </nav>
    </main>
  );
}
