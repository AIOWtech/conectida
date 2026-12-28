import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Globe2,
  Heart,
  MessageCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/server";

const features = [
  {
    icon: Users,
    title: "Find your people",
    description: "Meet people across industries, cultures, and interests—and build connections that go beyond a follow.",
  },
  {
    icon: MessageCircle,
    title: "Make ideas travel",
    description: "Share what you know, join thoughtful conversations, and learn from voices around the world.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Grow together",
    description: "Discover opportunities, collaborate with your community, and turn good connections into what's next.",
  },
];

export default async function LandingPage() {
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect("/home");
  }

  return (
    <main className="min-h-dvh overflow-hidden bg-[#fbfaf6] text-[#183b32]">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Logo className="[&_span]:text-[#183b32]" />
        <nav aria-label="Main navigation" className="flex items-center gap-3 sm:gap-7">
          <a href="#why-conectida" className="hidden text-sm font-semibold text-[#52645d] transition hover:text-[#0f5c4d] sm:inline">Why Conectida</a>
          <Link href="/download" className="hidden text-sm font-bold text-[#0f725b] transition hover:text-[#124d42] sm:inline">Download app</Link>
          <Link href="/sign-in" className="rounded-full px-3 py-2 text-sm font-bold transition hover:bg-[#e9eee8] sm:px-4">Sign in</Link>
          <Link href="/sign-up" className="rounded-full bg-[#0f5c4d] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#124d42] sm:px-5">
            Get started <ArrowRight className="ml-1 inline size-4" />
          </Link>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 sm:pb-24 sm:pt-14 lg:grid-cols-[1fr_0.95fr] lg:gap-8 lg:px-12 lg:pb-28 lg:pt-16">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dce6da] bg-white/80 px-3.5 py-2 text-xs font-bold tracking-wide text-[#386a58] shadow-sm sm:text-sm">
            <Globe2 className="size-4" />
            A world of possibility, in one place
          </div>
          <h1 className="text-[3.35rem] font-extrabold leading-[0.99] tracking-[-0.065em] sm:text-7xl lg:text-[5.5rem]">
            Your world is
            <br />
            <span className="relative inline-block text-[#0f725b]">
              getting closer.
              <svg aria-hidden="true" viewBox="0 0 360 17" className="absolute -bottom-2 left-0 w-full text-[#edb84d]">
                <path d="M4 12C90 3 227 2 355 10" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="7" />
              </svg>
            </span>
          </h1>
          <p className="mt-8 max-w-xl text-base leading-7 text-[#596b63] sm:text-lg sm:leading-8">
            Conectida brings people, communities, ideas, and opportunities together. One place to find your people, share your perspective, and see what you can make happen together.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/sign-up" className="inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-full bg-[#0f5c4d] px-7 py-4 text-base font-bold text-white shadow-[0_12px_30px_-12px_rgba(15,92,77,0.65)] transition hover:-translate-y-0.5 hover:bg-[#124d42]">
              Find your people <ArrowRight className="size-5" />
            </Link>
            <Link href="#why-conectida" className="inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-full border border-[#d7e0d6] bg-white/70 px-7 py-4 text-base font-bold transition hover:border-[#9db6a8] hover:bg-white">
              Explore Conectida <ArrowDownRight className="size-5" />
            </Link>
          </div>
          <div className="mt-9 flex items-center gap-3 text-sm text-[#62736c]">
            <div className="flex -space-x-2" aria-hidden="true">
              {[
                ["#d9aa8d", "M"], ["#9ab5a0", "A"], ["#e8c978", "J"], ["#a9b5d0", "S"],
              ].map(([color, letter]) => (
                <span key={letter} style={{ backgroundColor: color }} className="flex size-8 items-center justify-center rounded-full border-2 border-[#fbfaf6] text-[10px] font-extrabold text-white">{letter}</span>
              ))}
            </div>
            <span><strong className="text-[#24473c]">One identity.</strong> Unlimited ways to connect.</span>
          </div>
        </div>

        <div className="relative mx-auto h-[430px] w-full max-w-[530px] sm:h-[500px]">
          <div aria-hidden="true" className="absolute left-1/2 top-1/2 aspect-square w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e8efe5]" />
          <div aria-hidden="true" className="absolute left-1/2 top-1/2 aspect-square w-[68%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#cbd9ce]" />
          <div aria-hidden="true" className="absolute left-1/2 top-1/2 aspect-square w-[45%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#b8cdbf]" />
          <div className="absolute left-[8%] top-[12%] flex size-14 items-center justify-center rounded-[20px] bg-[#edbd5b] text-[#5a481e] shadow-lg shadow-[#a1844c]/15 sm:left-[12%] sm:size-[66px]">
            <Sparkles className="size-7" />
          </div>
          <div className="absolute right-[5%] top-[24%] flex size-12 items-center justify-center rounded-full bg-[#c4d7c7] text-[#25604b] shadow-md sm:right-[8%] sm:size-[58px]">
            <Users className="size-6" />
          </div>
          <div className="absolute bottom-[13%] right-[12%] flex size-14 items-center justify-center rounded-[20px] bg-[#d7c9e8] text-[#614b7d] shadow-lg shadow-[#806b99]/15 sm:bottom-[12%] sm:right-[15%] sm:size-[66px]">
            <BriefcaseBusiness className="size-7" />
          </div>
          <div className="absolute bottom-[19%] left-[5%] flex size-12 items-center justify-center rounded-full bg-[#f0c7b1] text-[#8d4e38] shadow-md sm:bottom-[18%] sm:left-[8%] sm:size-[58px]">
            <MessageCircle className="size-6" />
          </div>

          <article className="absolute left-1/2 top-1/2 w-[min(84%,360px)] -translate-x-1/2 -translate-y-1/2 rotate-[-2deg] rounded-[26px] border border-white bg-white p-4 shadow-[0_28px_70px_-25px_rgba(35,69,54,0.32)] sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-full bg-[#d7e8d9] text-sm font-extrabold text-[#356a4d]">AM</div>
                <div>
                  <p className="text-sm font-extrabold text-[#243e34]">Amina M.</p>
                  <p className="mt-0.5 text-xs text-[#8a9890]">Designing for good · 2h</p>
                </div>
              </div>
              <span className="rounded-full bg-[#edf4ed] px-2.5 py-1 text-[10px] font-bold text-[#3d755a]">CREATOR</span>
            </div>
            <p className="mt-4 text-[13px] leading-5 text-[#52645b] sm:text-sm sm:leading-6">
              The best ideas happen when different perspectives meet. Today our community brought together designers from 6 countries to rethink access to public spaces. 🌱
            </p>
            <div className="mt-4 flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-[#e7efe4] sm:h-32">
              <div className="relative flex items-center gap-4">
                <span className="size-12 rounded-[18px] bg-[#7aa58a] rotate-[-12deg]" />
                <span className="size-16 rounded-full bg-[#e6bd64]" />
                <span className="size-12 rounded-[18px] bg-[#d69e83] rotate-[12deg]" />
                <span className="absolute -left-7 top-2 size-8 rounded-full border-4 border-[#e7efe4] bg-[#8f9dc2]" />
                <span className="absolute -right-6 -top-3 size-8 rounded-full border-4 border-[#e7efe4] bg-[#b8cda7]" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#718078]">
              <span className="inline-flex items-center gap-1.5"><Heart className="size-4 fill-[#de806c] text-[#de806c]" /> 248</span>
              <span>32 thoughtful replies</span>
              <ArrowUpRight className="size-4" />
            </div>
          </article>
          <div className="absolute right-0 top-[8%] -rotate-6 rounded-2xl bg-[#0f5c4d] px-4 py-3 text-white shadow-xl shadow-[#0f5c4d]/20 sm:right-[2%]">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#b8d7c2]">Your next connection</p>
            <p className="mt-1 text-sm font-bold">is one hello away <span aria-hidden="true">✦</span></p>
          </div>
          <div className="absolute bottom-[5%] right-[3%] rotate-3 rounded-2xl border border-[#e5e9dd] bg-white px-4 py-3 shadow-lg sm:bottom-[6%] sm:right-[1%]">
            <p className="text-[10px] font-semibold text-[#89968e]">COMMUNITY SPOTLIGHT</p>
            <p className="mt-1 text-sm font-extrabold text-[#315445]">Good things grow together</p>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e6e9df] bg-white/65 px-5 py-6 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-center text-xs font-bold uppercase tracking-[0.19em] text-[#849188] sm:text-left">A place for every perspective</p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-[#52645d] sm:gap-x-9">
            <span>Creators</span><span>Professionals</span><span>Students</span><span>Entrepreneurs</span><span>Organisations</span>
          </div>
        </div>
      </section>

      <section id="why-conectida" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[#a2782c]">More than a network</p>
          <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-5xl">
            Connection is where <span className="text-[#0f725b]">possibility begins.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-[#68776f]">
            Bring your whole self. Find the conversations, people, and opportunities that help you move forward.
          </p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-3 sm:mt-16">
          {features.map(({ icon: Icon, title, description }, index) => (
            <article key={title} className="group rounded-[24px] border border-[#e3e8df] bg-white p-6 transition hover:-translate-y-1 hover:border-[#c5d5c7] hover:shadow-[0_18px_45px_-30px_rgba(28,66,47,0.3)] sm:p-8">
              <div className={`flex size-12 items-center justify-center rounded-2xl ${index === 0 ? "bg-[#e6f0e5] text-[#427a58]" : index === 1 ? "bg-[#f8edda] text-[#a27a2d]" : "bg-[#eee8f5] text-[#72578f]"}`}>
                <Icon className="size-6" />
              </div>
              <h3 className="mt-6 text-xl font-extrabold tracking-tight">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#68776f]">{description}</p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#0f725b]">Explore more <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
            </article>
          ))}
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8 sm:pb-20 lg:px-12">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[30px] bg-[#0f5c4d] px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <div aria-hidden="true" className="absolute -right-16 -top-32 size-72 rounded-full border-[35px] border-white/[0.07]" />
          <div aria-hidden="true" className="absolute -bottom-32 -left-16 size-64 rounded-full border-[30px] border-[#edbd5b]/20" />
          <div className="relative mx-auto max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#c5dfc9]">One world. Every voice.</p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-5xl">Your next chapter starts with a connection.</h2>
            <p className="mx-auto mt-5 max-w-lg text-sm leading-6 text-white/75 sm:text-base">Join a global community built for sharing, discovering, and growing—together.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f1c45f] px-7 py-4 text-sm font-extrabold text-[#3d361e] transition hover:-translate-y-0.5 hover:bg-[#f5cf7a]">
                Join Conectida <ArrowRight className="size-4" />
              </Link>
              <Link href="/download" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10">
                Download the app <ArrowDownRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-[#e6e9df] px-5 py-7 text-sm text-[#748178] sm:flex-row sm:px-8 lg:px-12">
        <Logo className="[&_span]:text-[#315445]" />
        <p>One world. Every voice. Unlimited connections.</p>
        <Link href="/download" className="font-semibold text-[#0f725b] hover:underline">Download app</Link>
        <p>© {new Date().getFullYear()} Conectida</p>
      </footer>
    </main>
  );
}
