'use client';
import { useEffect, useState } from 'react';
// 코드가 아직 정해지지 않은 동안에는 모든 기능이 열려 있음을 알립니다.
export default function OpenNote() {
  const [open, setOpen] = useState(false);
  useEffect(() => { fetch('/api/pass').then((r) => r.json()).then((j) => setOpen(!!j.open)).catch(() => {}); }, []);
  return open ? <p className="opennote">지금은 시범 기간이라 모든 카드와 기능이 열려 있습니다.</p> : null;
}
