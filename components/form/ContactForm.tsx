'use client';

import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { contact } from '@/content/site';
import { formSchema, type FormValues } from '@/lib/formSchema';

type Status = 'idle' | 'sending' | 'success' | 'error';
const f = contact.form;

export function ContactForm() {
  const uid = useId();
  const [status, setStatus] = useState<Status>('idle');
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', email: '', topic: '', message: '', consent: undefined as unknown as true },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  async function onSubmit(data: FormValues) {
    setStatus('sending');
    const endpoint = process.env.NEXT_PUBLIC_FORM_ENDPOINT;
    const payload = { name: data.name, email: data.email, topic: data.topic, message: data.message, consent: data.consent };
    try {
      if (endpoint) {
        const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } else {
        console.log('[ShortStar] NEXT_PUBLIC_FORM_ENDPOINT is not set; payload not sent:', payload);
        await new Promise((r) => setTimeout(r, 500));
      }
      setStatus('success');
      reset();
    } catch {
      setStatus('error');
    }
  }

  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;
  const describe = (k: keyof FormValues) => (errors[k] ? `${uid}-${k}-err` : undefined);

  if (status === 'success') {
    return (
      <div className="form" role="status">
        <h3>{f.success.title}</h3>
        <p>{f.success.body}</p>
        <button type="button" className="btn ghost" onClick={() => setStatus('idle')}>{f.submit}</button>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate aria-label={contact.filmmakersTitle}>
      <div className="field">
        <label htmlFor={`${uid}-name`}>{f.name.label}</label>
        <input id={`${uid}-name`} type="text" autoComplete="name" placeholder={f.name.placeholder} aria-invalid={!!errors.name} aria-describedby={describe('name')} {...register('name')} />
        {err('name') && <p id={`${uid}-name-err`} className="err" role="alert">{err('name')}</p>}
      </div>
      <div className="field">
        <label htmlFor={`${uid}-email`}>{f.email.label}</label>
        <input id={`${uid}-email`} type="email" autoComplete="email" placeholder={f.email.placeholder} aria-invalid={!!errors.email} aria-describedby={describe('email')} {...register('email')} />
        {err('email') && <p id={`${uid}-email-err`} className="err" role="alert">{err('email')}</p>}
      </div>
      <div className="field">
        <label htmlFor={`${uid}-topic`}>{f.topic.label}</label>
        <select id={`${uid}-topic`} required aria-required="true" aria-invalid={!!errors.topic} aria-describedby={describe('topic')} {...register('topic')}>
          <option value="">{f.topic.placeholder}</option>
          {f.topic.options.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
        {err('topic') && <p id={`${uid}-topic-err`} className="err" role="alert">{err('topic')}</p>}
      </div>
      <div className="field">
        <label htmlFor={`${uid}-message`}>{f.message.label}</label>
        <textarea id={`${uid}-message`} rows={4} placeholder={f.message.placeholder} aria-invalid={!!errors.message} aria-describedby={describe('message')} {...register('message')} />
        {err('message') && <p id={`${uid}-message-err`} className="err" role="alert">{err('message')}</p>}
      </div>
      <div className="field">
        <label className="consent" htmlFor={`${uid}-consent`} style={{ textTransform: 'none', letterSpacing: 0, font: 'inherit', color: 'inherit' }}>
          <input id={`${uid}-consent`} type="checkbox" role="switch" aria-invalid={!!errors.consent} aria-describedby={describe('consent')} {...register('consent')} />
          <span>{f.consent}</span>
        </label>
        {err('consent') && <p id={`${uid}-consent-err`} className="err" role="alert">{err('consent')}</p>}
      </div>
      <div className="form-foot">
        <p>{f.reassurance[0]}<br />{f.reassurance[1]}</p>
        <button type="submit" className="btn" disabled={status === 'sending'}>{status === 'sending' ? f.sending : f.submit}</button>
      </div>
      {status === 'error' && <p className="err" role="alert">{f.failure}</p>}
    </form>
  );
}
