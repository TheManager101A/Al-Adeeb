"use client";

import { useActionState } from "react";
import { changeTraderPassword, traderSignIn, type WState } from "@/app/wholesale/actions";

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-[17px] outline-none focus:border-purple";

function Msg({ s }: { s: WState }) {
  if (s.error) return <p role="alert" className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{s.error}</p>;
  return null;
}

export function TraderLoginForm() {
  const [s, action, pending] = useActionState<WState, FormData>(traderSignIn, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-bold">بريد التاجر
        <input name="email" type="email" required dir="ltr" autoComplete="username" className={`${field} text-end`} />
      </label>
      <label className="flex flex-col gap-1.5 font-bold">كلمة السر
        <input name="password" type="password" required dir="ltr" autoComplete="current-password" className={`${field} text-end`} />
      </label>
      <Msg s={s} />
      <button disabled={pending} className="btn btn-purple btn-lg btn-block">{pending ? "..." : "دخول بوابة الجملة"}</button>
      <p className="text-center text-[15px]">ما عندك حساب؟ <a href="/wholesale/apply" className="font-bold text-purple underline">قدّم طلب حساب تاجر</a></p>
    </form>
  );
}

export function TraderPasswordForm() {
  const [s, action, pending] = useActionState<WState, FormData>(changeTraderPassword, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-bold">كلمة السر الجديدة
        <input name="password" type="password" required minLength={10} dir="ltr" autoComplete="new-password" className={`${field} text-end`} />
      </label>
      <label className="flex flex-col gap-1.5 font-bold">أعد كتابتها
        <input name="confirm" type="password" required minLength={10} dir="ltr" autoComplete="new-password" className={`${field} text-end`} />
      </label>
      <p className="text-sm text-muted">10 أحرف على الأقل، فيها أحرف وأرقام، ومختلفة عن كلمة السر المؤقتة.</p>
      <Msg s={s} />
      <button disabled={pending} className="btn btn-purple btn-lg btn-block">{pending ? "..." : "حفظ ومتابعة"}</button>
    </form>
  );
}
