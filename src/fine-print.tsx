import { useState } from "react";
import { BRAND } from "../shared/brand";
import { isCounted, setCounted } from "./lib/visits";

const CountMe = () => {
  const [on, setOn] = useState(isCounted);
  return (
    <label className="agree">
      <input type="checkbox" checked={on} onChange={(e) => { setCounted(e.target.checked); setOn(e.target.checked); }} />
      <span>Count my visits. Untick this and we'll stop, from the next page you open in this browser.</span>
    </label>
  );
};

export const FinePrint = ({ email }: { email?: string }) => (
  <article className="prose">
    <h1>The fine print, in plain words</h1>
    <h2>What a seal proves</h2>
    <p>That this exact file existed at the time shown, and that nothing in it has changed since. That's all.</p>
    <p>It doesn't prove who took the photos, where, or when. The time under a photo comes from the camera, and a camera's clock can be wrong. Sealing on the day you move in, and sending the other side a copy that day, is what makes a report hard to argue with.</p>
    <p>A report is evidence, not a ruling. Whoever settles your dispute decides how much weight it gets. {BRAND} isn't legal advice.</p>
    <h2>Your photos and details</h2>
    <p>Photos, addresses, names and notes stay in your browser. They're never sent to us. To seal a report we receive a fingerprint of the file, which can't be turned back into the file, plus a random code for the home and your payment's reference.</p>
    <p>The PDF itself contains your report, the photos, the home's code and the payment reference, so anyone you send it to can open and read it.</p>
    <p>Payments are handled by <a href="https://polar.sh" target="_blank" rel="noreferrer">Polar</a>. It collects what it needs to take the payment. We never see your card number.</p>
    <p>The start page names your city by guessing it from your internet connection. We don't store it, and we don't ask your device where it is.</p>
    <h2 id="visits">Counting visits</h2>
    <p>We count visits with <a href="https://www.cloudflare.com/web-analytics/" target="_blank" rel="noreferrer">Cloudflare Web Analytics</a>, so we know how many people use the site. It sees which page you opened, the site you came from, your country, your type of browser and device, and how fast the page loaded. It doesn't use cookies or follow you to other sites, and it never runs on your report pages.</p>
    <CountMe />
    <h2 id="refunds">Refunds</h2>
    <p>Make the free draft first. It has every room, photo and note, so you can see what you'd be paying for. Once you've sealed a report, we only refund you if something went wrong on our side.</p>
    <p>You'll get your money back if:</p>
    <ul>
      <li>your report won't seal and we can't fix it</li>
      <li>the PDF we sealed won't open, or fails our check when nobody has changed it</li>
      <li>you were charged twice for the same home, in which case we refund the extra payment</li>
      <li>you haven't sealed anything yet and the law where you live lets you cancel. In the EU and UK, that's within 14 days of paying.</li>
    </ul>
    <p>We don't refund you for changing your mind after sealing, losing the PDF or your photos, or a dispute that didn't go your way.</p>
    <p>To ask, email {email ? <a href={`mailto:${email}`}>{email}</a> : "us"} from the address you paid with. Tell us what happened and attach the PDF or a screenshot of the problem. We'll check it against your payment and try to fix it first.</p>
    <p>None of this takes away any rights the law gives you.</p>
    <p>Once a payment is refunded it no longer covers the home, so new reports can't be sealed with it. A PDF you sealed before the refund still checks out.</p>
    <h2>Keeping it safe</h2>
    <p>Browsers can clear stored data, especially if you don't come back for a while. Download your report once you've made it, and keep it with your original photos.</p>
  </article>
);
