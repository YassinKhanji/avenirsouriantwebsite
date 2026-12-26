'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon, Picture, Sun } from '@/components/family/drawings';
import { useFamily } from '@/components/family/FamilyArea';
import { calculateAge } from '@/lib/coursesConfig';
import { familyApi } from '@/lib/family/api';
import { courseName, coursePrice, coursesFor, courseWhen } from '@/lib/family/courses';
import type { Gender } from '@/lib/family/types';

type Step = 'you' | 'who' | 'course' | 'check' | 'sent';
const digits = (s: string) => s.replace(/\D/g, '');

/** One question on each screen, from "who are you" to "sent". The phone's own back button goes one question back. */
export default function RegisterPage() {
  const { data, reload, failed, openMeeting, t, lang } = useFamily();
  const f = t.form, router = useRouter();
  const [first] = useState(!data.person.name || !data.person.phone);
  const steps: Step[] = [...(first ? ['you' as const] : []), 'who', 'course', 'check'];
  const [step, setStep] = useState<Step>(steps[0]);
  const [you, setYou] = useState({ name: data.person.name, phone: data.person.phone });
  const [known, setKnown] = useState<string | null>(null);
  const [fresh, setFresh] = useState<{ me: boolean | null; name: string; born: string; gender: Gender | null }>({ me: null, name: '', born: '', gender: null });
  const [course, setCourse] = useState('');
  const [wrong, setWrong] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), moved = useRef(false);

  useEffect(() => { const back = (e: PopStateEvent) => setStep((e.state?.ask as Step) ?? steps[0]); addEventListener('popstate', back); return () => removeEventListener('popstate', back); });
  useEffect(() => { if (moved.current) { title.current?.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }); } moved.current = true; }, [step]);
  const go = (to: Step) => { setWrong({}); history.pushState({ ...history.state, ask: to }, ''); setStep(to); };

  const learner = data.children.find((c) => c.id === known);
  const age = learner?.age ?? calculateAge(fresh.born, new Date(data.today + 'T12:00:00')) ?? -1;
  const who = learner ?? (fresh.gender && fresh.me !== null ? { name: fresh.name.trim(), age, gender: fresh.gender, me: fresh.me } : null);
  const fits = who ? coursesFor({ ...who, age }) : [];
  const taken = new Set(learner?.courses.filter((r) => r.status !== 'withdrawn' && r.status !== 'declined').map((r) => r.courseId));

  const saveYou = async (e: FormEvent) => {
    e.preventDefault();
    const bad = { ...(you.name.trim().length < 2 && { name: f.needName }), ...(![10, 11].includes(digits(you.phone).length) && { phone: f.needPhone }) };
    setWrong(bad); if (Object.keys(bad).length) return;
    setBusy(true);
    try { await familyApi.savePerson({ name: you.name.trim(), phone: you.phone.trim(), language: lang }); await reload(); go('who'); } catch (x) { failed(x); } finally { setBusy(false); }
  };
  const saveFresh = (e: FormEvent) => {
    e.preventDefault();
    const bad = { ...(fresh.name.trim().length < 2 && { name: f.needName }), ...((age < 0 || age > 110) && { born: f.needBorn }), ...(!fresh.gender && { gender: f.needGender }) };
    setWrong(bad); if (!Object.keys(bad).length) go('course');
  };
  const send = async () => {
    setBusy(true);
    try { 
      // the learner is kept even if the course then says no, so that a second try does not add them twice
      let id = learner?.id;
      if (!id) { id = await familyApi.addLearner({ me: fresh.me!, name: fresh.name.trim(), born: fresh.born, gender: fresh.gender! }); setKnown(id); }
      await familyApi.register(id, course); await reload(); go('sent');
    } catch (x) { failed(x); void reload().catch(() => {}); } finally { setBusy(false); }
  };
  const field = (id: string) => ({ id, 'aria-invalid': wrong[id] ? true : undefined, 'aria-describedby': wrong[id] ? id + '-wrong' : undefined, className: 'fam-field' });
  const oops = (id: string) => wrong[id] && <p id={id + '-wrong'} role="alert" className="field-error">{wrong[id]}</p>;
  // a message goes as soon as its field is touched again
  const tell = (id: string, change: () => void) => { change(); if (wrong[id]) setWrong({ ...wrong, [id]: '' }); };
  const at = steps.indexOf(step);

  return (
    <div className="fam-in fam-page fam-ask">
      {step !== 'sent' && <div className="flex min-h-11 items-center justify-between">
        {at > 0 ? <button type="button" className="fam-back mb-0" onClick={() => history.back()}><Icon name="back" />{f.back}</button> : first ? <span /> : <Link href="/family" className="fam-back mb-0">{f.cancel}</Link>}
        <p className="fam-steps"><span className="sr-only">{f.step(at + 1, steps.length)}</span>{steps.map((s, i) => <span key={s} aria-hidden data-on={i <= at || undefined} />)}</p>
      </div>}
      {step === 'you' && <form noValidate onSubmit={(e) => void saveYou(e)}>
        <h1 ref={title} tabIndex={-1}>{f.about}</h1><p className="mt-2">{f.aboutText}</p>
        <label htmlFor="name">{f.name}</label><input {...field('name')} autoComplete="name" value={you.name} onChange={(e) => tell('name', () => setYou({ ...you, name: e.target.value }))} />{oops('name')}
        <label htmlFor="phone">{f.phone}</label><input {...field('phone')} type="tel" dir="ltr" autoComplete="tel" value={you.phone} onChange={(e) => tell('phone', () => setYou({ ...you, phone: e.target.value }))} />{oops('phone')}
        <button className="btn btn-ink mt-8 w-full" disabled={busy}>{f.next}</button>
      </form>}
      {step === 'who' && <>
        <h1 ref={title} tabIndex={-1}>{f.who}</h1>
        {data.children.length > 0 && <ul className="fam-rows mt-4">{data.children.map((c) => <li key={c.id}><button type="button" onClick={() => { if (known !== c.id) setCourse(''); setKnown(c.id); go('course'); }}><Picture of={c.picture} /><span><b><bdi>{c.me ? t.you : c.name}</bdi></b><small>{c.age === null ? '' : t.age(c.age)}</small></span><Icon name="next" /></button></li>)}</ul>}
        {data.children.length > 0 && <h2 className="mt-8">{f.someone}</h2>}
        <div className="fam-pick fam-pick-2" role="group" aria-label={f.who}>{([[false, f.child], [true, f.me]] as const).filter(([me]) => !me || !data.children.some((c) => c.me)).map(([me, n]) => <button key={n} type="button" aria-pressed={fresh.me === me} onClick={() => { setKnown(null); setCourse(''); setWrong({}); setFresh({ ...fresh, me, name: me ? data.person.name || you.name : fresh.me ? '' : fresh.name, gender: null }); }}>{n}</button>)}</div>
        {fresh.me !== null && <form noValidate onSubmit={saveFresh} onChange={() => setKnown(null)}>
          <label htmlFor="name">{fresh.me ? f.meName : f.childName}</label><input {...field('name')} autoComplete={fresh.me ? 'name' : 'off'} value={fresh.name} onChange={(e) => tell('name', () => setFresh({ ...fresh, name: e.target.value }))} />{oops('name')}
          <label htmlFor="born">{f.born}</label><input {...field('born')} type="date" max={data.today} min="1920-01-01" autoComplete={fresh.me ? 'bday' : 'off'} value={fresh.born} onChange={(e) => { tell('born', () => { setCourse(''); setFresh({ ...fresh, born: e.target.value }); }); }} />{oops('born')}
          <p className="fam-label" id="gender">{fresh.me ? f.genderMe : f.gender}</p>
          <div className="fam-pick fam-pick-2" role="group" aria-labelledby="gender">{(['female', 'male'] as const).map((g) => <button key={g} type="button" aria-pressed={fresh.gender === g} onClick={() => { tell('gender', () => { setCourse(''); setFresh({ ...fresh, gender: g }); }); }}>{fresh.me ? (g === 'female' ? f.woman : f.man) : g === 'female' ? f.girl : f.boy}</button>)}</div>{oops('gender')}
          <button className="btn btn-ink mt-8 w-full">{f.next}</button>
        </form>}
      </>}
      {step === 'course' && who && (fits.length ? <>
        <h1 ref={title} tabIndex={-1}>{f.course}</h1><p className="mt-2">{f.fits(who.name.split(' ')[0], age)}</p>
        <ul className="fam-choices">{fits.map((id) => <li key={id}><button type="button" disabled={taken.has(id)} aria-pressed={course === id} onClick={() => { setCourse(id); go('check'); }}><b>{courseName(id, lang)}</b><span>{courseWhen(id, lang, who.gender)}</span><span>{taken.has(id) ? f.already : coursePrice(id, lang)}</span></button></li>)}</ul>
      </> : <><h1 ref={title} tabIndex={-1}>{f.none}</h1><p className="mt-2">{who.me && age < 18 ? f.young : f.noneText}</p><a href="tel:+15145815305" className="btn btn-ink mt-6">{t.call}&nbsp;<bdi dir="ltr">(514) 581-5305</bdi></a></>)}
      {step === 'check' && who && <>
        <h1 ref={title} tabIndex={-1}>{f.check}</h1>
        <dl className="fam-facts"><dt>{f.learner}</dt><dd><bdi>{who.name}</bdi>{lang === 'ar' ? '، ' : ', '}{t.age(age)}</dd><dt>{f.courseLabel}</dt><dd>{courseName(course, lang)}<br />{courseWhen(course, lang, who.gender)}</dd><dt>{t.price}</dt><dd>{coursePrice(course, lang)}</dd></dl>
        <button type="button" className="btn btn-ink mt-8 w-full" disabled={busy} onClick={() => void send()}>{f.send}</button><p className="mt-3"><small>{f.free}</small></p>
      </>}
      {step === 'sent' && <div className="fam-sent" role="status">
        <Sun up /><h1 ref={title} tabIndex={-1}>{f.sent}</h1><p className="mt-2">{f.sentText}</p>
        <div className="mt-7 grid gap-3">{!data.meeting && <button type="button" className="btn btn-ink" onClick={() => { router.push('/family'); openMeeting(); }}>{f.meet}</button>}<Link href="/family" className={`btn ${!data.meeting ? 'fam-soft' : 'btn-ink'}`}>{f.home}</Link></div>
      </div>}
    </div>
  );
}
