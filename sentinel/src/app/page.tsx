import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

const STEPS = [
  {
    title: "Upload your PDF",
    text: "It is stored privately. Nobody can reach the file except through your link.",
  },
  {
    title: "Send the link",
    text: "Pick a readable address, set a date for it to stop working, or turn it off whenever you like.",
  },
  {
    title: "Check your copy",
    text: "Each time the resume is opened, your dashboard shows when, roughly where, on what device and for how long.",
  },
];

const RECORDED = ["Date and time", "City and country", "Browser, system and type of device", "Time the page was on screen"];
const NOT_RECORDED = ["Who they are", "Their IP address", "Anything they do on other sites", "Anyone whose browser asks not to be tracked"];

const EXAMPLE_OPENS = [
  { place: "Bengaluru, India", device: "Chrome on Windows", time: "2m 14s" },
  { place: "Dublin, Ireland", device: "Safari on iOS", time: "38s" },
  { place: "Pune, India", device: "Edge on Windows", time: "1m 05s" },
];

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main>
        <section className="frame grid items-center gap-12 pb-20 pt-8 lg:grid-cols-[5fr_6fr] lg:gap-10 lg:pb-28 lg:pt-14">
          <div>
            <h1 className="text-[clamp(2.6rem,6.5vw,4.5rem)] leading-[0.98] tracking-[-0.03em]">
              Send your resume. Keep the yellow copy.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
              Sentinel turns your PDF into a link and keeps a record of each time it is opened, so
              you are not left guessing whether anyone looked.
            </p>
            <div className="mt-8">
              <Link href="/login?mode=signup" className="btn btn-primary">Create a free account</Link>
            </div>
          </div>

          <Copies />
        </section>

        <section className="bg-sheet py-16 sm:py-20">
          <div className="frame">
            <h2 className="text-3xl">How it works</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title} className="border-t-2 border-ink pt-4">
                  <h3 className="text-xl">
                    {i + 1}. {step.title}
                  </h3>
                  <p className="mt-2 leading-relaxed text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="frame grid gap-10 py-16 sm:py-20 lg:grid-cols-[5fr_6fr]">
          <div>
            <h2 className="text-3xl">What gets recorded</h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted">
              Enough to know your resume was read, not enough to identify the reader. Everyone who
              opens your link sees a short notice saying so.
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2">
            <FactList title="On your copy" items={RECORDED} />
            <FactList title="Never recorded" items={NOT_RECORDED} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

function FactList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-xl">{title}</h3>
      <ul className="mt-3">
        {items.map((item) => (
          <li key={item} className="border-t border-rule py-2.5 text-muted">{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** The resume you send, with the record you keep sliding out from under it. */
function Copies() {
  return (
    <figure>
      <div className="relative mx-auto flex max-w-xl flex-col sm:block sm:h-[29rem]">
        <div
          aria-hidden="true"
          className="relative z-10 w-[82%] rounded-[3px] bg-white p-6 text-carbon shadow-sheet sm:absolute sm:left-0 sm:top-0 sm:h-[26rem] sm:w-[53%]"
        >
          <p className="text-2xl font-bold leading-none tracking-tight [font-stretch:82%]">Maya Rao</p>
          <p className="mt-1.5 text-sm">Product designer, Bengaluru</p>
          <ResumeBlock title="Experience" lines={["Senior designer, Fieldnote", "Rebuilt onboarding for 40,000 teams", "Designer, Parcel & Co.", "Led the courier app from sketch to launch"]} />
          <ResumeBlock title="Education" lines={["B.Des, NID Ahmedabad"]} />
          <ResumeBlock title="Skills" lines={["Research, prototyping, Figma, HTML"]} />
        </div>

        <div className="pull-copy -mt-6 ml-[10%] rounded-[3px] bg-canary px-5 pb-5 pt-11 text-carbon shadow-sheet [--pull-x:-6%] [--pull-y:-40%] sm:absolute sm:right-0 sm:top-14 sm:ml-0 sm:mt-0 sm:h-[24rem] sm:w-[56%] sm:rotate-[1.5deg] sm:pl-[14%] sm:pt-6 sm:[--pull-x:-60%] sm:[--pull-y:-6%]">
          <p className="text-xl font-bold leading-tight tracking-tight [font-stretch:82%]">Opened 3 times</p>
          <ul className="mt-4">
            {EXAMPLE_OPENS.map((open) => (
              <li key={open.place} className="border-t border-carbon/30 py-3 text-sm leading-snug">
                <span className="flex justify-between gap-3 font-semibold">
                  {open.place}
                  <span className="whitespace-nowrap">{open.time}</span>
                </span>
                {open.device}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-sm text-muted">An example resume and its record</figcaption>
    </figure>
  );
}

function ResumeBlock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="mt-4 border-t border-carbon/25 pt-2 text-[0.8125rem] leading-snug">
      <p className="font-bold">{title}</p>
      {lines.map((line) => (
        <p key={line} className="mt-1">{line}</p>
      ))}
    </div>
  );
}
