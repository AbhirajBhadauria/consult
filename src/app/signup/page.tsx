
import Link from "next/link";
import OTPForm from "@/components/OTPForm";

const benefits = [
  {
    number: "01",
    title: "Ask without hesitation.",
    description:
      "Get practical answers from sellers who understand your business challenges.",
  },
  {
    number: "02",
    title: "Learn from experience.",
    description:
      "Discover useful strategies, business insights and real seller experiences.",
  },
  {
    number: "03",
    title: "Grow with confidence.",
    description:
      "Make better decisions and build your business alongside a supportive community.",
  },
];

export default function SignupPage() {
  return (
    <main className="min-h-screen bg-[#f3f5ee] p-3 text-[#102e25] sm:p-5">

      <div className="mx-auto grid max-w-400 gap-5 lg:grid-cols-2">

        {/* =========================
            LEFT BRANDING SECTION
        ========================= */}

        <section className="relative isolate hidden min-h-screen overflow-hidden rounded-3xl bg-[#102e25] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">

          {/* Background effects */}

          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-lime-400/25 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />

          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(#ffffff20 1px, transparent 1px), linear-gradient(90deg, #ffffff20 1px, transparent 1px)",
              backgroundSize: "45px 45px",
            }}
          />

          <div className="pointer-events-none absolute -right-40 top-1/4 h-96 w-96 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -right-32 top-1/4 h-80 w-80 rounded-full border border-white/10" />

          {/* Consult Logo */}

          <Link
            href="/"
            className="relative flex w-fit items-center gap-3"
          >

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d6f77b] text-2xl font-black text-[#102e25]">
              C.
            </div>

            <span className="text-3xl font-black tracking-tighter">
              consult<span className="text-[#d6f77b]">.</span>
            </span>

          </Link>

          {/* Main Content */}

          <div className="relative py-12">

            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold tracking-widest text-[#d6f77b]">

              <span className="h-2 w-2 animate-pulse rounded-full bg-[#d6f77b]" />

              BUILT FOR ENTREPRENEURS

            </span>

            <h1 className="mt-8 text-5xl font-black leading-tight tracking-tighter xl:text-7xl">

              Your ambition.

              <span className="mt-2 block text-[#d6f77b]">
                Our community.
              </span>

            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-[#bfd2c5] xl:text-lg">

              Every successful seller starts somewhere.
              Join a community where knowledge is shared,
              challenges are solved and businesses grow together.

            </p>

            {/* Benefits Cards */}

            <div className="mt-10 space-y-4">

              {benefits.map((item) => (

                <div
                  key={item.number}
                  className="group flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 transition-all duration-300 hover:translate-x-1 hover:border-[#d6f77b]/40 hover:bg-white/10"
                >

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#d6f77b]/15 text-sm font-black text-[#d6f77b] transition-colors group-hover:bg-[#d6f77b] group-hover:text-[#102e25]">

                    {item.number}

                  </div>

                  <div>

                    <h2 className="font-bold text-white">
                      {item.title}
                    </h2>

                    <p className="mt-2 text-xs leading-relaxed text-[#bfd2c5] sm:text-sm">
                      {item.description}
                    </p>

                  </div>

                </div>

              ))}

            </div>

            {/* Community Philosophy */}

            <div className="relative mt-10 overflow-hidden rounded-3xl border border-[#d6f77b]/20 bg-[#d6f77b]/10 p-7">

              <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-lime-300/10 blur-2xl" />

              <div className="relative">

                <span className="text-4xl text-[#d6f77b]">
                  ✦
                </span>

                <p className="mt-4 text-2xl font-black leading-relaxed tracking-tight text-[#d6f77b]">

                  Better questions.
                  <br />
                  Better decisions.
                  <br />
                  Better businesses.

                </p>

                <p className="mt-4 text-xs font-medium text-[#bfd2c5]">

                  THE CONSULT PHILOSOPHY

                </p>

              </div>

            </div>

          </div>

          {/* Branding Footer */}

          <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#bfd2c5]">

            <span>© Consult</span>

            <span>Built for sellers. Designed for growth.</span>

          </div>

        </section>

        {/* =========================
            RIGHT SIGNUP SECTION
        ========================= */}

        <section className="flex min-w-0 flex-col rounded-3xl border border-[#dce4d8] bg-white p-4 sm:p-8 xl:p-10">

          {/* Top Navigation */}

          <header className="flex items-center justify-between gap-3">

            <Link
              href="/"
              className="group flex items-center gap-2 text-xs font-semibold text-[#64756a] transition-colors hover:text-[#102e25] sm:text-sm"
            >

              <span className="transition-transform group-hover:-translate-x-1">
                ←
              </span>

              Back to home

            </Link>

            <Link
              href="/login"
              className="rounded-full border border-[#dce4d8] px-4 py-2 text-xs font-bold transition-colors hover:border-[#80a94a] hover:bg-[#edf8d5]"
            >

              Sign in →

            </Link>

          </header>

          {/* Signup Content */}

          <div className="flex flex-1 flex-col items-center justify-center py-10 sm:py-14">

            <div className="mb-7 w-full max-w-md">

              <div className="inline-flex items-center gap-2 rounded-full bg-[#edf8d5] px-4 py-2 text-xs font-bold text-[#416c20]">

                <span>✦</span>

                START YOUR JOURNEY

              </div>

              <h2 className="mt-4 text-3xl font-black tracking-tighter sm:text-4xl">

                Create your account
                <span className="text-[#80a94a]">.</span>

              </h2>

              <p className="mt-3 text-sm leading-relaxed text-[#64756a]">

                Take the first step towards smarter selling
                and meaningful community connections.

              </p>

            </div>

            {/* Real Supabase OTP Verification */}

            <div className="w-full">

              <OTPForm mode="signup" />

            </div>

            {/* Existing User */}

            <div className="mt-7 w-full max-w-md rounded-2xl border border-[#dce4d8] bg-[#f7f9f5] p-5 text-center">

              <p className="text-sm text-[#64756a]">

                Already part of the community?

              </p>

              <Link
                href="/login"
                className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#34785a] hover:underline"
              >

                Sign in to your account →

              </Link>

            </div>

            {/* Account Setup Steps */}

            <div className="mt-7 grid w-full max-w-md grid-cols-3 gap-2">

              {[
                {
                  number: "01",
                  title: "Verify mobile",
                },
                {
                  number: "02",
                  title: "Set password",
                },
                {
                  number: "03",
                  title: "Build profile",
                },
              ].map((item) => (

                <div
                  key={item.number}
                  className="rounded-xl border border-[#dce4d8] p-3 text-center transition-all duration-300 hover:-translate-y-1 hover:border-[#80a94a] hover:shadow-md"
                >

                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf8d5] text-xs font-black text-[#102e25]">

                    {item.number}

                  </div>

                  <p className="mt-2 text-xs font-semibold">

                    {item.title}

                  </p>

                </div>

              ))}

            </div>

          </div>

          {/* Footer */}

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dce4d8] pt-5 text-xs text-[#64756a]">

            <span>© Consult</span>

            <span>Authentication powered by Supabase</span>

          </footer>

        </section>

      </div>

    </main>
  );
}
