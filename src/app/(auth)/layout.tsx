import { Logo } from "@/components/logo";
import { SupportContact } from "@/components/auth/support-contact";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        <Logo className="[&_span]:text-primary-foreground" />
        <div className="max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">One world. Every voice. Unlimited connections.</h1>
          <p className="mt-4 text-base/7 opacity-85">
            Connect with people from every profession and country, join communities, share what you know and find your next opportunity.
          </p>
        </div>
        <p className="text-sm opacity-70">A product of AIOWtech</p>
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full border-[28px] border-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 right-16 size-40 rounded-full bg-accent/90" />
      </aside>
      <main className="flex items-center justify-center px-5 py-10 safe-top">
        <div className="w-full max-w-sm">
          <Logo className="mb-8 lg:hidden" />
          {children}
          <SupportContact />
        </div>
      </main>
    </div>
  );
}
