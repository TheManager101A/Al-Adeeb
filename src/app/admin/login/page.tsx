import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/forms";
import { Logo } from "@/components/store/brand";

export const metadata: Metadata = { title: "دخول الإدارة | معرض الأديب", robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-mist p-4">
      <div className="w-full max-w-md rounded-[28px] bg-white p-8 shadow-xl">
        <div className="mb-6 flex justify-center"><Logo rounded /></div>
        <h1 className="mb-6 text-center font-display text-3xl font-extrabold text-navy">دخول الإدارة</h1>
        <LoginForm />
      </div>
    </div>
  );
}
