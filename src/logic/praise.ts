/**
 * Praise after a workout. Lists approved by the user (feminine, Gulf, motivating).
 * Never the same line twice in a row: callers pass the lines shown recently.
 */

/** Title after a normal workout (instead of a fixed «أحسنتي»). */
export const PRAISE: readonly string[] = [
  'شطورة!',
  'على القوة!',
  'كفو!',
  'عافية عليك!',
  'كسرتي الحديد!',
  'ما شاء الله عليك!',
  'ما قصرتي!',
  'قوية والله!',
  'فخورين فيك!',
  'شغل نظيف!',
  'غلبتي الكسل!',
  'الله يقويك!',
  'تستاهلين!',
  'هنيئًا لك!',
  'ثابتة وقوية!',
  'عزيمتك حلوة!',
];

/** Title / badge when the workout (or set) broke a personal record. */
export const PRAISE_PR: readonly string[] = [
  'بطلة!',
  'جبّارة!',
  'كسرتي رقمك القديم!',
  'تخطيتي نفسك!',
  'قوتك تزيد!',
  'رفعتي سقفك!',
  'تفوقتي على نفسك!',
  'رقم جديد باسمك!',
];

/** Sub-line under the title. */
export const CLOSERS: readonly string[] = [
  'جسمك يشكرك على هالحصة.',
  'عضلاتك اليوم أقوى من أمس.',
  'جسمك يتغير حتى لو ما شفتيه الحين.',
  'كل جولة سويتيها تبني نسخة أقوى منك.',
  'تعبك اليوم يتحول لقوة بكرة.',
  'خطوة جديدة في رحلتك. كمّلي!',
  'كل حصة تقربك من هدفك.',
  'الاستمرار أهم من الكمال، وأنتِ مستمرة.',
  'اللي يداوم يوصل، وأنتِ ماشية صح.',
  'اليوم حصة، وبعد ١٢ أسبوع فرق ما تتخيلينه.',
  'جيتي وانتِ ما تبين، وهذا هو الانتصار.',
  'أصعب خطوة هي إنك تجين، وجيتي.',
  'القوة مو بس عضل، القوة إنك جيتي.',
  'غلبتي الكسل اليوم، وبكرة أسهل.',
  'اللي سويتيه اليوم ما راح يروح.',
  'ارتاحي وكلي بروتين، عضلاتك تبني وانتِ نايمة.',
  'موية وراحة، وجسمك يكمل الشغل.',
  'فخورين فيك، خذي راحتك.',
  'كل مرة تجين فيها، تثبتين لنفسك إنك تقدرين.',
  'جسمك يحس بكل جولة، وراح يكافئك.',
  'هالحصة ضمنتيها لنفسك، وما أحد يسلبها منك.',
  'ثباتك أقوى من أي وزن رفعتيه.',
  'أنتِ اليوم أقوى من أمس، وبكرة أقوى من اليوم.',
  'تعبتي بس خلصتي، وهذا اللي يفرق.',
  'جسمك يتعلم الحركة، وكل مرة أسهل.',
  'كل جولة صغيرة، لكن مجموعها يغيّر.',
];

/**
 * A line not shown in the last `avoid` picks (default: as many as possible,
 * up to 8). `recent` is most-recent-first; `seed` keeps the choice stable.
 */
export function pickFresh(list: readonly string[], recent: readonly string[], seed: number, avoid = 8): string {
  const n = Math.min(avoid, list.length - 1);
  const banned = new Set(recent.slice(0, Math.max(0, n)));
  const fresh = list.filter((x) => !banned.has(x));
  const pool = fresh.length > 0 ? fresh : list;
  return pool[Math.abs(Math.floor(seed)) % pool.length]!;
}
