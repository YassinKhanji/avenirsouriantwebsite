'use client';

import { useFamily } from '@/components/family/FamilyArea';
import { firstName } from '@/lib/family/view';
import { money, monthName, plainDay } from '@/lib/family/words';

export default function PaymentsPage() {
  const { data: { balance, counted, payments }, t, lang } = useFamily();
  const comma = lang === 'ar' ? '، ' : ', ', way = { cash: t.cash, 'e-transfer': t.transfer, other: t.other };
  return (
    <div className="fam-page">
      <div className="fam-head"><h1>{t.payments}</h1></div>
      <div className="fam-grid fam-calendar">
        <div>
          <section className="fam-deep">
            {balance === 0 ? <h2 className="fam-sum fam-sum-word">{t.nothing}</h2> : <><small>{balance > 0 ? t.toPay : t.advance}</small><p className="fam-sum">{money(lang, Math.abs(balance))}</p></>}
            <p className="mt-2 text-[#dcebe5]">{balance > 0 ? t.how : balance < 0 ? t.advanceText : counted.length ? t.nothingText : t.noCounted}</p>
          </section>
        </div>
        <div>
          {counted.length > 0 && <section className="fam-card">
            <header><h2>{t.counted}</h2></header>
            <ul className="fam-rows">{counted.map((c) => <li key={c.key}><div><span>{c.sessions ? t.month(firstName(c.name), monthName(lang, c.month), c.sessions) : <bdi>{c.what || t.extra}</bdi>}</span><strong>{money(lang, c.amount)}</strong></div></li>)}</ul>
          </section>}
          <section className="fam-card">
            <header><h2>{t.payments2}</h2></header>
            {payments.length ? <ul className="fam-rows">{payments.map((p) => <li key={p.id}><div><span>{p.method ? way[p.method] : t.other}{comma}{plainDay(lang, p.day)}</span><strong>{money(lang, p.amount)}</strong></div></li>)}</ul> : <p className="fam-empty">{t.noPaid}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
