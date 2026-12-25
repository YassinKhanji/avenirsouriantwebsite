'use client';

import { useFamily } from '@/components/family/FamilyArea';
import { firstName } from '@/lib/family/view';
import { money, monthName, plainDay } from '@/lib/family/words';

export default function PaymentsPage() {
  const { data: { balance, counted, payments }, t, lang } = useFamily();
  const comma = lang === 'ar' ? '، ' : ', ', way = { cash: t.cash, 'e-transfer': t.transfer, other: t.other };
  return (
    <div className="fam-in fam-page">
      <h1>{t.payments}</h1>
      <div className="fam-two mt-6">
        <section className="fam-owe">
          {balance === 0 ? <p className="fam-sum fam-sum-word">{t.nothing}</p> : <><h2>{balance > 0 ? t.toPay : t.advance}</h2><p className="fam-sum">{money(lang, Math.abs(balance))}</p></>}
          <p className="mt-3">{balance > 0 ? t.how : balance < 0 ? t.advanceText : counted.length ? t.nothingText : t.noCounted}</p>
        </section>
        <div className="grid gap-9">
          {counted.length > 0 && <section>
            <h2>{t.counted}</h2>
            <ul className="fam-rows">{counted.map((c) => <li key={c.key}><div className="fam-line"><span>{c.sessions ? t.month(firstName(c.name), monthName(lang, c.month), c.sessions) : <bdi>{c.what || t.extra}</bdi>}</span><strong>{money(lang, c.amount)}</strong></div></li>)}</ul>
          </section>}
          <section>
            <h2>{t.paid}</h2>
            {payments.length ? <ul className="fam-rows">{payments.map((p) => <li key={p.id}><div className="fam-line"><span>{p.method ? way[p.method] : t.other}{comma}{plainDay(lang, p.day)}</span><strong>{money(lang, p.amount)}</strong></div></li>)}</ul> : <p className="fam-empty">{t.noPaid}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
