import { useNavigate } from 'react-router-dom';
import { Illustration } from '../components/Illustration';
import { Screen } from '../components/TabBar';
import { IconButton, SectionTitle } from '../components/ui';
import { DAYS } from '../data/days';
import { EXERCISES, getExercise } from '../data/exercises';
import type { DayId, ExerciseDef } from '../data/types';

export default function ExerciseLibrary() {
  const nav = useNavigate();
  const Row = ({ ex }: { ex: ExerciseDef }) => (
    <li>
      <button
        type="button"
        onClick={() => nav(`/more/exercises/${ex.id}`)}
        className="pressable flex min-h-tap-lg w-full items-center gap-3 rounded-xl bg-surface p-2 text-start shadow-soft"
      >
        <Illustration name={ex.illustration} className="h-12 w-16 shrink-0" />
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
      {(['A', 'B', 'C', 'D'] as DayId[]).map((d) => (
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
      <SectionTitle>البدائل (لو الجهاز مشغول)</SectionTitle>
      <ul className="stagger-list space-y-2">
        {EXERCISES.filter((e) => e.kind === 'alternative').map((e) => (
          <Row key={e.id} ex={e} />
        ))}
      </ul>
    </Screen>
  );
}
