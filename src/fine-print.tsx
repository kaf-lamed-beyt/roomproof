import { BRAND } from "../shared/brand";

export const FinePrint = () => (
  <article className="prose">
    <h1>The fine print, in plain words</h1>
    <h2>What a seal proves</h2>
    <p>That this exact file existed at the time shown, and that nothing in it has changed since. That's all.</p>
    <p>It doesn't prove who took the photos, where, or when. The time under a photo comes from the camera, and a camera's clock can be wrong. Sealing on the day you move in, and sending the other side a copy that day, is what makes a report hard to argue with.</p>
    <p>A report is evidence, not a ruling. Whoever settles your dispute decides how much weight it gets. {BRAND} isn't legal advice.</p>
    <h2>Your photos and details</h2>
    <p>Photos, addresses, names and notes stay in your browser. They're never sent to us. To seal a report we receive a fingerprint of the file, which can't be turned back into the file, plus a random code for the home and your payment's reference.</p>
    <p>Payments are handled by <a href="https://polar.sh" target="_blank" rel="noreferrer">Polar</a> or <a href="https://bachs.io" target="_blank" rel="noreferrer">BACHS</a>, whichever you choose. They collect what they need to take the payment. We never see your card number.</p>
    <p>The start page names your city by guessing it from your internet connection. We don't store it, and we don't ask your device where it is.</p>
    <h2>Refunds</h2>
    <p>Once a payment is refunded it no longer covers the home, so new reports can't be sealed with it. A PDF you sealed before the refund still checks out.</p>
    <p>The PDF itself contains your report, the photos, the home's code and the payment reference, so anyone you send it to can open and read it.</p>
    <h2>Keeping it safe</h2>
    <p>Browsers can clear stored data, especially if you don't come back for a while. Download your report once you've made it, and keep it with your original photos.</p>
  </article>
);
