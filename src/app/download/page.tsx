"use client";

import Link from "next/link";
import { ArrowDownToLine, ArrowLeft, CheckCircle2, ShieldCheck, Smartphone } from "lucide-react";

const apkUrl = "https://github.com/AIOWtech/conectida/releases/download/v1.0.0/application-d802b1ab-d564-4a05-b973-163966e7640f.apk";

export default function DownloadPage() {
  return (
    <main className="min-h-dvh bg-[#fbfaf6] px-5 py-8 text-[#183b32] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#527064] transition hover:text-[#0f725b]">
          <ArrowLeft className="size-4" /> Back to Conectida
        </Link>

        <section className="mt-10 overflow-hidden rounded-[30px] border border-[#e2e9df] bg-white shadow-[0_24px_70px_-38px_rgba(24,59,50,0.3)] sm:mt-14">
          <div className="bg-[#0f5c4d] px-6 py-10 text-white sm:px-10 sm:py-14">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-white/15">
              <Smartphone className="size-7" />
            </div>
            <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.2em] text-[#c5dfc9]">Conectida for Android</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">Your connections, on the go.</h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/80 sm:text-base">
              Get the Conectida Android app and stay close to your people, communities, conversations, and opportunities.
            </p>
            <a
              href={apkUrl}
              className="mt-8 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-[#f1c45f] px-7 py-4 text-base font-extrabold text-[#3d361e] transition hover:-translate-y-0.5 hover:bg-[#f5cf7a] sm:w-auto"
            >
              <ArrowDownToLine className="size-5" /> Download APK
            </a>
            <p className="mt-3 text-xs text-white/70">Android · APK · 63.3 MB · Version 1.0.0</p>
          </div>

          <div className="grid gap-6 px-6 py-8 sm:grid-cols-2 sm:px-10 sm:py-10">
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <CheckCircle2 className="size-5 text-[#0f725b]" /> How to install
              </div>
              <ol className="mt-4 space-y-3 text-sm leading-6 text-[#617168]">
                <li>1. Tap “Download APK” above.</li>
                <li>2. Open the downloaded APK file.</li>
                <li>3. If Android asks, allow your browser to install this app.</li>
                <li>4. Continue with Install, then open Conectida.</li>
              </ol>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <ShieldCheck className="size-5 text-[#0f725b]" /> Download safely
              </div>
              <p className="mt-4 text-sm leading-6 text-[#617168]">
                Download Conectida only from this official page or the AIOWtech GitHub release. Android may show a security confirmation when installing an app downloaded outside Google Play.
              </p>
              <a href="https://github.com/AIOWtech/conectida/releases/tag/v1.0.0" target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-[#0f725b] underline underline-offset-4">
                View release details
              </a>
            </div>
          </div>
        </section>

        <p className="mt-7 text-center text-xs leading-6 text-[#87938b]">
          Having trouble installing? Check that your Android device has enough free storage, then try downloading the APK again.
        </p>
      </div>
    </main>
  );
}
