import { useState } from 'react';
import { getExerciseInfo } from '../data/exerciseInfo';
import { Badge, Card, SectionTitle, cx } from './ui';

type Lang = 'ar' | 'en';
const L = {
  ar: {
    muscles: 'العضلات المستهدفة',
    primary: 'الأساسية',
    secondary: 'المساندة',
    equipment: 'الأداة',
    level: 'المستوى',
    steps: 'الخطوات',
    tips: 'نصائح',
    breathing: 'التنفس',
    tempo: 'الإيقاع',
    mistakes: 'أخطاء شائعة',
  },
  en: {
    muscles: 'Target muscles',
    primary: 'Primary',
    secondary: 'Secondary',
    equipment: 'Equipment',
    level: 'Level',
    steps: 'Steps',
    tips: 'Tips (Arabic only)',
    breathing: 'Breathing',
    tempo: 'Tempo',
    mistakes: 'Common mistakes',
  },
} as const;

/** Photo-based details (from free-exercise-db) with an Arabic / English switch. Renders nothing for SVG-only exercises. */
export function ExerciseInfoPanel({ id }: { id: string }) {
  const info = getExerciseInfo(id);
  const [lang, setLang] = useState<Lang>('ar');
  if (info.media !== 'photo' || info.photoOnly) return null;
  const t = L[lang];
  const en = lang === 'en';
  const steps = en || info.instructionsAr.length === 0 ? info.instructionsEn : info.instructionsAr;
  return (
    <section data-testid="exercise-info" dir={en ? 'ltr' : 'rtl'} lang={lang}>
      <div className="mt-4 flex items-center justify-between" dir="rtl">
        <SectionTitle>{L.ar.muscles}</SectionTitle>
        <div
          role="group"
          aria-label="اللغة / Language"
          className="flex overflow-hidden rounded-full border border-line text-caption font-semibold"
        >
          {(['ar', 'en'] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
              className={cx('min-h-9 px-3', lang === l ? 'bg-navy text-white' : 'bg-surface text-muted')}
            >
              {l === 'ar' ? 'عربي' : 'EN'}
            </button>
          ))}
        </div>
      </div>
      <Card>
        <p className="text-caption text-muted">{t.primary}</p>
        <div className="mb-2 mt-1 flex flex-wrap gap-2" data-testid="muscles-primary">
          {info.primary.map((m) => (
            <Badge key={m.en} tone="pink">
              {en ? m.en : m.ar}
            </Badge>
          ))}
        </div>
        {info.secondary.length > 0 && (
          <>
            <p className="text-caption text-muted">{t.secondary}</p>
            <div className="mt-1 flex flex-wrap gap-2 opacity-70" data-testid="muscles-secondary">
              {info.secondary.map((m) => (
                <Badge key={m.en} tone="neutral">
                  {en ? m.en : m.ar}
                </Badge>
              ))}
            </div>
          </>
        )}
        <dl className="mt-3 grid grid-cols-2 gap-2 text-caption">
          {info.equipment && (
            <div className="rounded-lg bg-surface p-2 shadow-soft">
              <dt className="text-muted">{t.equipment}</dt>
              <dd className="font-semibold">{en ? info.equipment.en : info.equipment.ar}</dd>
            </div>
          )}
          {info.level && (
            <div className="rounded-lg bg-surface p-2 shadow-soft">
              <dt className="text-muted">{t.level}</dt>
              <dd className="font-semibold">{en ? info.level.en : info.level.ar}</dd>
            </div>
          )}
        </dl>
      </Card>
      <SectionTitle>{t.steps}</SectionTitle>
      <Card>
        <ol className="space-y-2" data-testid="steps">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-2">
              <span className="num mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-100 text-caption font-bold text-blue-ink">
                {i + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </Card>
      {info.tips && (
        <>
          <SectionTitle>{t.tips}</SectionTitle>
          <div dir="rtl" lang="ar">
            <Card>
              <p>
                <b>{L.ar.breathing}:</b> {info.tips.breathing}
              </p>
              <p className="mt-1">
                <b>{L.ar.tempo}:</b> {info.tips.tempo}
              </p>
              <p className="mt-2 font-semibold">{L.ar.mistakes}</p>
              <ul className="list-disc ps-5">
                {info.tips.mistakes.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </section>
  );
}
