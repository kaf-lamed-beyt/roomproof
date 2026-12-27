import { useState } from "react";
import type { Config, Method } from "../shared/types";
import { startCheckout } from "./lib/api";
import { Dialog } from "./ui";

const METHODS: Record<Method, { name: string; how: string }> = {
  polar: { name: "Polar", how: "Card, billed in dollars" },
  bachs_card: { name: "Bachs", how: "Card, billed in dollars" },
  bachs_transfer: { name: "Bachs", how: "Bank transfer in naira" },
};

export const Pay = ({ homeId, address, config, saved, onClose }: {
  homeId: string; address: string; config: Config; saved: () => Promise<void>; onClose: () => void;
}) => {
  const [method, setMethod] = useState<Method>(config.methods[0].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const chosen = config.methods.find((m) => m.id === method)!;

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      const { url } = await startCheckout(homeId, method);
      await saved();
      location.assign(url);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Dialog title="Seal this home's reports" onClose={onClose}>
      <p className="muted clip">{address}</p>
      <p className="amount">{chosen.price}<span>once, for this home</span></p>
      <p className="muted">Covers your move-in and move-out reports, with the photos side by side. Fix something later and you can seal it again for nothing.</p>
      {config.methods.length > 1 && (
        <fieldset className="methods">
          <legend>Pay with</legend>
          {config.methods.map((m) => (
            <label key={m.id}>
              <input type="radio" name="method" checked={method === m.id} onChange={() => setMethod(m.id)} />
              <span><strong>{METHODS[m.id].name}</strong><small>{METHODS[m.id].how}</small></span>
              <b>{m.price}</b>
            </label>
          ))}
        </fieldset>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary big" disabled={busy} onClick={pay}>{busy ? "Opening payment…" : `Pay ${chosen.price}`}</button>
      <p className="hint">You'll pay on {METHODS[method].name}'s page and come straight back.</p>
    </Dialog>
  );
};
