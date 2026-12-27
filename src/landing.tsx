import { ArrowRightIcon, CameraIcon, EnvelopeSimpleIcon, SealCheckIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Clock, Curtains, DraftPaper, Envelope, Keys, Phone, SealedPapers, Umbrella } from "./scenes";
import { getPlace, isCity, moneyWords, saveCity } from "./lib/place";

const Heading = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="heading"><h2>{title}</h2><p>{children}</p></div>
);

// a front door that opens as you scroll, until the light behind it fills the page
const Door = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = ref.current!;
    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -top / (height - innerHeight)));
      section.style.setProperty("--swing", String(Math.min(1, p / 0.4)));
      section.style.setProperty("--fill", String(Math.min(1, Math.max(0, (p - 0.3) / 0.4))));
    };
    const onScroll = () => { frame ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <section className="door" ref={ref}>
      <div className="stage">
        <p className="dusk">Day one. Before the boxes come in.</p>
        <div className="light">{children}</div>
        <div className="leaf" aria-hidden="true"><i /><i /><b /></div>
        <div className="floor" aria-hidden="true" />
      </div>
    </section>
  );
};

const Shot = ({ phase, title, note }: { phase: "in" | "out"; title: string; note: string }) => (
  <figure className={`shot ${phase}`}>
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <path d="M0 168H320M40 168V52H212V168M126 52V168M40 88H212M112 118V136M140 118V136" />
      {phase === "in"
        ? <path d="M240 168V128H296V168M240 142H296M268 128V168" />
        : <path d="M252 168V132H288V168M270 132V104M270 112C254 110 250 98 252 88C266 90 270 100 270 112C270 98 278 88 290 86C290 100 284 110 270 112" />}
      <path className="scratch" d="M158 106L190 132M168 104L196 126" />
    </svg>
    <figcaption><strong>{title}</strong>{note}</figcaption>
  </figure>
);

const COMPARE = [
  ["Finding them", "Somewhere between a birthday and 400 screenshots", "Room by room, in one PDF"],
  ["Believing them", "“How do I know when you took these?”", "Sealed on a date anyone can check"],
  ["Comparing them", "Two albums and a lot of scrolling", "Move-in and move-out, side by side"],
  ["Your landlord", "Sees them for the first time in the argument", "Has had a copy since your first day"],
];

const faq = (money: string, price: string) => [
  { Drawing: Umbrella, ask: `So I’ll definitely get my ${money} back?`, short: "No. Nobody honest can promise that.",
    long: "What you’ll have is clear, dated evidence, and that’s what you’ll be asked for if you and your landlord disagree." },
  { Drawing: Envelope, ask: "Can’t I just email myself the photos?", short: "You can, and it beats doing nothing.",
    long: "But then it’s sixty loose pictures and your word for which wall is which. Here each photo sits under its room, beside its move-out match, in a file that shows if anyone has changed it." },
  { Drawing: Clock, ask: "I moved in weeks ago. Too late?", short: "No. Go and do it now.",
    long: "The seal shows the day you seal it, not the day you moved in, so sooner is better. It still shows what was there before the rest of your stay." },
  { Drawing: Curtains, ask: "Who gets to see inside my home?", short: "Only the people you send it to.",
    long: "The report is made on your phone or computer. Your photos never reach us, so there’s nothing here for us to look through or lose." },
  { Drawing: Phone, ask: "What if I lose my phone?", short: "You’re fine if you kept the PDF.",
    long: "Email it to yourself the day you make it. Open it here on any device and your home comes back, photos and all." },
  { Drawing: Keys, ask: "I’m the landlord. Is this against me?", short: "No. You should use it too.",
    long: `It shows damage that’s new as clearly as damage that was always there. Both of you can sign it, and it costs the same ${price} for each home.` },
];

export const Landing = ({ price = "$9", onStart }: { price?: string; onStart: () => void }) => {
  const [{ city, country }, setPlace] = useState(getPlace);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const { short, full } = moneyWords(country);

  const move = () => {
    const next = draft.trim();
    if (isCity(next)) {
      saveCity(next);
      setPlace({ city: next, country });
    }
    setEditing(false);
  };

  const cta = (
    <button className="cta" onClick={onStart}>Start your report<ArrowRightIcon size={20} weight="bold" /></button>
  );

  return (
    <main>
      <section className="hero">
        <div>
          <h1>
            <span>{city ? `Renting in ${city}?` : "Just got the keys?"}</span>{" "}
            <span>Protect your {short}.</span>
          </h1>
          <div className="under">
            <p>
              Photograph every room before you unpack. When you move out and your landlord points at a
              scratch, you can show it was there on day one, and that nobody has touched the photos since.
            </p>
            {cta}
            <div className="where">
              {editing ? (
                <form onSubmit={(e) => { e.preventDefault(); move(); }}>
                  <input autoFocus aria-label="Your city" value={draft} maxLength={40} onChange={(e) => setDraft(e.target.value)} placeholder="Your city" />
                  <button>Change</button>
                </form>
              ) : (
                <>Free to make, no account.{" "}
                  <button className="text" onClick={() => { setDraft(""); setEditing(true); }}>{city ? `Not in ${city}?` : "Add your city"}</button>
                </>
              )}
            </div>
          </div>
        </div>
        <SealedPapers />
      </section>

      <Door>
        <h2>Same scratch. A year apart.</h2>
        <div className="shots">
          <Shot phase="in" title="The day you moved in" note="Scratch on the right cupboard door." />
          <Shot phase="out" title="The day you moved out" note="Same door, same scratch. Not yours to pay for." />
        </div>
        <p>Your report puts them next to each other, so anyone can see what changed and what didn’t.</p>
      </Door>

      <section className="compare">
        <Heading title="“It was like that when I moved in.”">
          Everyone says it, so on its own it doesn’t count for much. Photos in your camera roll help. A
          report your landlord has had since day one helps a lot more.
        </Heading>
        <table>
          <thead><tr><th><span className="sr">What matters</span></th><th>Photos on your phone</th><th>A sealed report</th></tr></thead>
          <tbody>
            {COMPARE.map(([what, without, with_]) => (
              <tr key={what}><th scope="row">{what}</th><td data-label="Photos on your phone">{without}</td><td data-label="A sealed report">{with_}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="how">
        <Heading title="Do it before you unpack.">
          An empty room is the easiest it will ever be to photograph. Walk through once with your phone and you’re done until you leave.
        </Heading>
        <ol className="steps">
          <li><CameraIcon size={26} /><h3>Photograph each room</h3><p>We set up the list of rooms. You add photos and note anything marked, broken or missing.</p></li>
          <li><SealCheckIcon size={26} /><h3>Seal it that day</h3><p>You get a PDF with the date locked in. Change one photo or one word later and the check fails.</p></li>
          <li><EnvelopeSimpleIcon size={26} /><h3>Send it to your landlord</h3><p>Now they’ve seen it too. On your last day, open the PDF and take the same photos again.</p></li>
        </ol>
      </section>

      <section className="pricing">
        <Heading title={`${price} now, or an argument later.`}>
          Think about what you paid as a {full}. Being charged for one repair that wasn’t your fault can cost far more than this.
        </Heading>
        <div className="plans">
          <div>
            <DraftPaper />
            <h3>The draft</h3>
            <p className="figure">$0</p>
            <p>Every room, photo and note in one PDF, with “draft” across each page. Good for seeing what you’ll get, or for your own records.</p>
          </div>
          <div>
            <SealedPapers />
            <h3>The sealed pair</h3>
            <p className="figure">{price}<span>once, for the whole time you live there</span></p>
            <p>One report for the day you get the keys and one for the day you hand them back, old and new photos side by side. Forgot a room? Add it and seal again for nothing. Your landlord can check it for free.</p>
            {cta}
          </div>
        </div>
      </section>

      <section className="faq">
        <Heading title="You’re probably wondering.">
          The sort of thing you ask yourself on the floor of an empty home, eating out of the box because the plates are still packed somewhere.
        </Heading>
        <div className="questions">
          {faq(full, price).map(({ Drawing, ask, short, long }, i) => (
            <details key={ask} name="faq" open={i === 0}>
              <summary><Drawing /><span>{ask}</span></summary>
              <div><h3>{short}</h3><p>{long}</p></div>
            </details>
          ))}
        </div>
      </section>

      <section className="last">
        <h2>The rooms are empty once.</h2>
        {cta}
      </section>
    </main>
  );
};
