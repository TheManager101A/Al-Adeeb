/** Arabic wording for Supabase Auth errors shown when someone changes their password. */
export function passwordChangeError(e: { code?: string; message?: string } | null): string {
  const code = e?.code ?? "";
  const msg = e?.message ?? "";
  if (code === "same_password" || /different from the old password/i.test(msg)) {
    return "كلمة السر الجديدة لازم تكون غير كلمة السر المؤقتة اللي استلمتها. اختر كلمة سر جديدة.";
  }
  if (code === "weak_password" || /weak|pwned|leaked/i.test(msg)) {
    return "كلمة السر ضعيفة أو منتشرة. اختر كلمة سر أقوى فيها أحرف وأرقام.";
  }
  if (code === "session_not_found" || /session/i.test(msg)) {
    return "انتهت الجلسة. سجّل دخولك من جديد وبعدين غيّر كلمة السر.";
  }
  return "ما قدرت أغيّر كلمة السر، جرّب مرة ثانية.";
}
