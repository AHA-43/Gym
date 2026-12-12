import { useState } from 'react';
import { updateSettings } from '../db/repo';
import type { Settings } from '../db/schema';
import { AUTH_ERROR_AR, signIn, signUp, type AuthError } from '../lib/cloudSync';
import { Button, Callout, Card, SegmentedControl } from './ui';
import { DuoIcon } from './DuoIcon';
import { useToast } from './Toast';
import { useSync } from '../hooks/SyncContext';

/** Optional account: data syncs to the database so deleting the app never loses it. */
export function AccountCard({ settings, initialMode = 'up' }: { settings: Settings; initialMode?: 'up' | 'in' }) {
  const toast = useToast();
  const { status, run, signOut } = useSync();
  const acc = settings.account;
  const [mode, setMode] = useState<'up' | 'in'>(initialMode);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    const e = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) return setErr('اكتبي إيميل صحيح.');
    if (pw.length < 8) return setErr(AUTH_ERROR_AR.weak);
    setBusy(true);
    const r = await (mode === 'up' ? signUp(e, pw) : signIn(e, pw));
    setBusy(false);
    if (typeof r === 'string') return setErr(AUTH_ERROR_AR[r as AuthError]);
    setPw('');
    await updateSettings({ account: r });
    toast({ message: 'تم! بياناتك صارت تنحفظ في حسابك ☁️', icon: 'check' });
  };

  if (acc) {
    return (
      <Card>
        <p className="flex items-center gap-2 text-heading">
          <DuoIcon name="lock" tone="mint" size={28} className="text-navy" />
          حسابك
        </p>
        <p className="mt-1 text-muted" dir="ltr" style={{ textAlign: 'right' }}>
          {acc.email}
        </p>
        <p className="mt-1" data-testid="sync-status">
          {status === 'signed-out'
            ? 'انتهت جلسة الدخول. سجّلي دخول من جديد.'
            : status === 'error'
              ? 'ما قدرنا نزامن الحين. بنعيد المحاولة.'
              : acc.lastSyncAt
                ? `بياناتك محفوظة في حسابك ✓ آخر مزامنة ${acc.lastSyncAt.slice(0, 10)}`
                : 'نزامن بياناتك…'}
        </p>
        <p className="mt-1 text-caption text-muted">التزامن تلقائي. الصور تبقى في جوالك بس.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={status === 'busy'} onClick={() => void run()}>
            زامني الحين
          </Button>
          <Button variant="ghost" onClick={() => void signOut()}>
            تسجيل خروج
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <p className="flex items-center gap-2 text-heading">
        <DuoIcon name="lock" tone="mint" size={28} className="text-navy" />
        حساب يحفظ بياناتك
      </p>
      <p className="mt-1 text-muted">
        سجّلي بإيميلك مرة وحدة، وبياناتك تنحفظ في قاعدة بيانات وتنزل لجوالك الجديد. حتى لو انحذف التطبيق ما يضيع شي.
      </p>
      <div className="mt-3">
        <SegmentedControl
          label="نوع الدخول"
          value={mode}
          onChange={(v) => setMode(v)}
          options={[
            { value: 'up', label: 'حساب جديد' },
            { value: 'in', label: 'دخول' },
          ]}
        />
      </div>
      <label className="mt-3 block font-semibold">
        الإيميل
        <input
          type="email"
          dir="ltr"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 block min-h-tap w-full rounded-lg border-2 border-line bg-surface px-3"
        />
      </label>
      <label className="mt-3 block font-semibold">
        كلمة السر (8 أحرف أو أكثر)
        <input
          type="password"
          dir="ltr"
          autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          className="mt-1 block min-h-tap w-full rounded-lg border-2 border-line bg-surface px-3"
        />
      </label>
      {mode === 'up' && (
        <label className="mt-3 flex items-start gap-2 text-caption text-muted">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5" />
          <span>
            أوافق إن بياناتي (التمارين والأوزان والتغذية والدورة والإعدادات، بدون الصور) تنحفظ في قاعدة بيانات خاصة بحسابي، ما يشوفها غيري،
            وتنحذف لو حذفت الحساب.
          </span>
        </label>
      )}
      {err && (
        <Callout tone="pink" className="mt-3 text-navy" role="alert">
          {err}
        </Callout>
      )}
      <Button size="lg" className="mt-3 w-full" disabled={busy || (mode === 'up' && !agree) || !email || !pw} onClick={() => void submit()}>
        {busy ? 'ثواني…' : mode === 'up' ? 'سوّي الحساب' : 'دخول'}
      </Button>
      <p className="mt-2 text-caption text-muted">
        اختاري كلمة سر تتذكرينها. ما نقدر نسترجعها بالإيميل، لكن بياناتك تبقى محفوظة وتقدرين تسوين حساب جديد وتنقلينها بنسخة احتياطية.
      </p>
    </Card>
  );
}
