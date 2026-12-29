import { useState, type ReactNode } from "react";
import { getPlace, getPrice, isCity, moneyWords, saveCity } from "./lib/place";
import { roomFor } from "./lib/room";
import {
  Clock,
  Curtains,
  Envelope,
  Keys,
  MoveInSheet,
  PairSheet,
  Phone,
  Umbrella,
} from "./scenes";
import { Slider } from "./slider";

const Heading = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div className="heading">
    <h2>{title}</h2>
    <p>{children}</p>
  </div>
);

const COMPARE = [
  [
    "Finding them",
    "Somewhere between a birthday and 400 screenshots",
    "Room by room, in one PDF",
  ],
  [
    "Believing them",
    "“How do I know when you took these?”",
    "Sealed on a date anyone can check",
  ],
  [
    "Comparing them",
    "Two albums and a lot of scrolling",
    "Move-in and move-out, side by side",
  ],
  [
    "Your landlord",
    "Sees them for the first time in the argument",
    "Has had a copy since your first day",
  ],
];

const faq = (money: string, price: string) => [
  {
    Drawing: Umbrella,
    ask: `Will I get my ${money} back?`,
    short: "If you didn’t damage anything, you should.",
    long: "It’s your money, and you shouldn’t lose it over marks that were there before you. We can’t make a landlord pay up, but if yours tries to keep it, you’ll have dated photos that show how you found the place.",
  },
  {
    Drawing: Envelope,
    ask: "Can’t I just email myself the photos?",
    short: "You can, and it beats doing nothing.",
    long: "But then it’s sixty loose pictures and your word for which wall is which. Here each photo sits under its room, beside its move-out match, in a file that shows if anyone has changed it.",
  },
  {
    Drawing: Clock,
    ask: "I moved in weeks ago. Too late?",
    short: "No. Go and do it now.",
    long: "The seal shows the day you seal it, not the day you moved in, so sooner is better. It still shows what was there before the rest of your stay.",
  },
  {
    Drawing: Curtains,
    ask: "Who gets to see inside my home?",
    short: "Only the people you send it to.",
    long: "The report is made on your phone or computer. Your photos never reach us, so there’s nothing here for us to look through or lose.",
  },
  {
    Drawing: Phone,
    ask: "What if I lose my phone?",
    short: "You’re fine if you kept the PDF.",
    long: "Email it to yourself the day you make it. Open it here on any device and your home comes back, photos and all.",
  },
  {
    Drawing: Keys,
    ask: "I’m the landlord. Is this against me?",
    short: "No. You should use it too.",
    long: `It shows damage that’s new as clearly as damage that was always there. Both of you can sign it, and it costs the same ${price} for each home.`,
  },
];

export const Landing = ({
  price = getPrice(),
  onStart,
}: {
  price?: string;
  onStart: () => void;
}) => {
  const [{ city, country }, setPlace] = useState(getPlace);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const { short, full } = moneyWords(country);
  const room = roomFor(country);

  const move = () => {
    const next = draft.trim();
    if (isCity(next)) {
      saveCity(next);
      setPlace({ city: next, country });
    }
    setEditing(false);
  };

  const cta = (
    <button className="primary cta" onClick={onStart}>
      Start your report
    </button>
  );

  return (
    <main>
      <section className="hero">
        <h1>
          {room.headline} <span>One year apart.</span>
        </h1>
        <p>
          {city ? `Renting in ${city}?` : "Just got the keys?"} Snap your place
          the day you move in and again when you leave. If your landlord blames
          you for a mark that was always there, you can show them.
        </p>
        {cta}
        <div className="where">
          <p>The draft is free. The sealed report is {price}.</p>
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                move();
              }}
            >
              <input
                autoFocus
                aria-label="Your city"
                value={draft}
                maxLength={40}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Your city"
              />
              <button>Change</button>
            </form>
          ) : (
            <>
              No account needed.{" "}
              <button
                className="text"
                onClick={() => {
                  setDraft("");
                  setEditing(true);
                }}
              >
                {city ? `Not in ${city}?` : "Add your city"}
              </button>
            </>
          )}
        </div>
      </section>

      <Slider room={room} />

      <section className="document">
        <PairSheet room={room} />
        <div>
          <h2>One document that settles it.</h2>
          <p>
            Every photo sits beside its match, under the room it belongs to,
            with the note you wrote at the time.
          </p>
          <p>
            When you’re done we seal the file. If anyone changes a photo, a word
            or the date after that, the check on this site fails. Your landlord
            can run that check for free.
          </p>
        </div>
      </section>

      <section className="versus">
        <Heading title="“It was like that when I moved in.”">
          Everyone says it, so on its own it doesn’t count for much. Photos in
          your camera roll help. A report your landlord has had since day one
          helps a lot more.
        </Heading>
        <table>
          <thead>
            <tr>
              <th>
                <span className="sr">What matters</span>
              </th>
              <th>Photos on your phone</th>
              <th>A sealed report</th>
            </tr>
          </thead>
          <tbody>
            {COMPARE.map(([what, without, with_]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <td data-label="Photos on your phone">{without}</td>
                <td data-label="A sealed report">{with_}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="how">
        <div className="how-photo">
          <img src={room.before} alt="" />
        </div>
        <div>
          <h2>Do it before you unpack.</h2>
          <ol>
            <li>
              <h3>Snap each room</h3>
              <p>
                We set up the list of rooms. You add photos and note anything
                marked, broken or missing.
              </p>
            </li>
            <li>
              <h3>Seal it that day</h3>
              <p>
                You get a PDF with the date locked in. Change one photo or one
                word later and the check fails.
              </p>
            </li>
            <li>
              <h3>Send it to your landlord</h3>
              <p>
                Now they’ve seen it too. On your last day, open the PDF and take
                the same photos again.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section className="pricing">
        <Heading title={`${price} now, or an argument later.`}>
          Think about what you paid as a {full}. Being charged for one repair
          that wasn’t your fault can cost far more than this.
        </Heading>
        <div className="plans">
          <div>
            <div className="papers">
              <MoveInSheet room={room} draft />
            </div>
            <h3>
              The draft <span>{price.charAt(0)}0</span>
            </h3>
            <p>
              Every room, photo and note in one PDF, with “draft” across each
              page. Good for seeing what you’ll get, or for your own records.
            </p>
          </div>
          <div>
            <div className="papers pair-of">
              <MoveInSheet room={room} />
              <PairSheet room={room} small />
            </div>
            <h3>
              The sealed pair <span>{price}</span>
            </h3>
            <p>
              Pay once for the whole time you live there. You get one report for
              the day you get the keys and one for the day you hand them back.
              Forgot a room? Add it and seal again for nothing.
            </p>
            {cta}
          </div>
        </div>
      </section>

      <section className="faq">
        <div>
          <h2>You’re probably wondering.</h2>
          <p>
            The sort of thing you ask yourself on the floor of an empty home,
            eating out of the box because the plates are still packed somewhere.
          </p>
        </div>
        <div className="questions">
          {faq(full, price).map(({ Drawing, ask, short: answer, long }, i) => (
            <details key={ask} name="faq" open={i === 0}>
              <summary>{ask}</summary>
              <div>
                <Drawing />
                <div>
                  <h3>{answer}</h3>
                  <p>{long}</p>
                </div>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="last">
        <img src={room.before} alt="" />
        <h2>
          The rooms are only empty once. <span>Protect your {short}.</span>
        </h2>
        {cta}
      </section>
    </main>
  );
};
