import { useState } from 'react';
import type { Rec } from '../logic/adaptiveEngine';
import { DuoIcon } from './DuoIcon';
import { Button, Card, cx } from './ui';

export interface SmartRecsProps {
  recs: readonly Rec[];
  onApply: (r: Rec) => void;
  onSnooze: (r: Rec) => void;
  onIgnore: (r: Rec) => void;
  /** Only the best two are shown; the rest open on request. */
  max?: number;
  /** In the lab the buttons are real but nothing is saved. */
  demo?: boolean;
}

const KIND_AR: Record<Rec['kind'], string> = {
  progress: 'ترقية',
  plateau: 'ثبات',
  calories: 'سعرات',
  deload: 'تخفيف حمل',
  recovery: 'تعافي',
  volume: 'حجم العضلات',
  mobility: 'مرونة',
  forecast: 'توقّع مبكر',
  pattern: 'اكتشاف من بياناتك',
  sfr: 'كفاءة التمرين',
};

function RecCard({ r, onApply, onSnooze, onIgnore }: { r: Rec } & Pick<SmartRecsProps, 'onApply' | 'onSnooze' | 'onIgnore'>) {
  return (
    <div className="rounded-xl bg-bg p-3" data-rec={r.id} data-kind={r.kind}>
      <p className="text-caption font-semibold text-blue-ink">{KIND_AR[r.kind]}</p>
      <p className="font-bold">{r.title}</p>
      <p className="mt-0.5 text-muted">{r.body}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button icon="check" onClick={() => onApply(r)}>
          {r.actionLabel}
        </Button>
        <Button variant="ghost" onClick={() => onSnooze(r)}>
          تأجيل
        </Button>
        <Button variant="ghost" onClick={() => onIgnore(r)}>
          تجاهل
        </Button>
      </div>
    </div>
  );
}

/** «توصيات خطتي الذكية»: the two most important decisions, one tap each. */
export function SmartRecs({ recs, onApply, onSnooze, onIgnore, max = 2, demo }: SmartRecsProps) {
  const [more, setMore] = useState(false);
  if (recs.length === 0) return null;
  const shown = more ? recs : recs.slice(0, max);
  const rest = recs.length - max;
  return (
    <Card className="mt-3" aria-label="توصيات خطتي الذكية">
      <h2 className="flex items-center gap-2 text-heading">
        <DuoIcon name="sparkle" tone="sun" size={26} className="text-navy" />
        توصيات خطتي الذكية
      </h2>
      {demo && <p className="text-caption text-muted">تجربة: القرارات هنا ما تتحفظ.</p>}
      <div className={cx('mt-2 space-y-2')}>
        {shown.map((r) => (
          <RecCard key={r.id} r={r} onApply={onApply} onSnooze={onSnooze} onIgnore={onIgnore} />
        ))}
      </div>
      {rest > 0 && (
        <Button variant="ghost" className="mt-2" onClick={() => setMore((v) => !v)}>
          {more ? 'أقل' : `باقي ${rest} ${rest === 1 ? 'توصية' : 'توصيات'}`}
        </Button>
      )}
    </Card>
  );
}
