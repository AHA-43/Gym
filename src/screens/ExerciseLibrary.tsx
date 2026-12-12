import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { Screen } from '../components/TabBar';
import { IconButton, SectionTitle } from '../components/ui';
import { DAYS } from '../data/days';
import { EXERCISES, getExercise } from '../data/exercises';
import type { DayId, ExerciseDef } from '../data/types';
import { normalizeAr } from '../logic/mealParser';

/** Pure: does an exercise match the search text (Arabic/English name or muscles)? */
export function matchesExercise(e: ExerciseDef, q: string): boolean {
  const t = normalizeAr(q.trim());
  if (!t) return true;
  return [e.nameAr, e.nameEn, e.muscles].some((x) => normalizeAr(x).includes(t) || x.toLowerCase().includes(t));
}

export default function ExerciseLibrary() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'all' | 'main' | 'alternative'>('all');
  const results = useMemo(
    () =>
      EXERCISES.filter(
        (e) => matchesExercise(e, q) && (kind === 'all' || (kind === 'alternative' ? e.kind === 'alternative' : e.kind !== 'alternative')),
      ),
    [q, kind],
  );
  const searching = q.trim() !== '' || kind !== 'all';
  const Row = ({ ex }: { ex: ExerciseDef }) => (
    <li>
      <button
        type="button"
        onClick={() => nav(`/more/exercises/${ex.id}`)}
        className="pressable flex min-h-tap-lg w-full items-center gap-3 rounded-xl bg-surface p-2 text-start shadow-soft"
      >
        <ExerciseMedia id={ex.id} name={ex.illustration} className="h-12 w-16 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{ex.nameAr}</span>
          <span className="block text-caption text-muted">{ex.muscles}</span>
        </span>
      </button>
    </li>
  );
  return (
    <Screen>
      <div className="mt-2 flex items-center gap-2">
        <IconButton icon="back" label="رجوع" onClick={() => nav(-1)} />
        <h1 className="text-title">التمارين</h1>
      </div>
      <div className="mt-3 flex gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحثي عن تمرين أو عضلة"
          aria-label="بحث في التمارين"
          className="min-h-tap w-full rounded-lg border border-line bg-surface px-3"
        />
        <select
          aria-label="النوع"
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
          className="min-h-tap rounded-lg border border-line bg-surface px-2"
        >
          <option value="all">الكل</option>
          <option value="main">أساسية</option>
          <option value="alternative">بدائل</option>
        </select>
      </div>
      {searching ? (
        <ul className="mt-3 space-y-2" data-testid="library-results">
          {results.map((e) => (
            <Row key={e.id} ex={e} />
          ))}
          {results.length === 0 && <li className="p-4 text-center text-muted">ما لقينا تمرين بهالاسم.</li>}
        </ul>
      ) : null}
      {!searching &&
        (['A', 'B', 'C', 'D'] as DayId[]).map((d) => (
          <section key={d}>
            <SectionTitle>
              {DAYS[d].ordinalAr} — {DAYS[d].nameAr}
            </SectionTitle>
            <ul className="stagger-list space-y-2">
              {DAYS[d].exercises.map((t) => (
                <Row key={t.exerciseId} ex={getExercise(t.exerciseId)} />
              ))}
            </ul>
          </section>
        ))}
      {!searching && (
        <>
          <SectionTitle>البدائل (لو الجهاز مشغول)</SectionTitle>
          <ul className="stagger-list space-y-2">
            {EXERCISES.filter((e) => e.kind === 'alternative').map((e) => (
              <Row key={e.id} ex={e} />
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}
