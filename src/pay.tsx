import { useState } from "react";
import type { Config } from "../shared/types";
import { startCheckout } from "./lib/api";
import { Dialog } from "./ui";

export const Pay = ({ homeId, address, config, saved, onClose }: {
  homeId: string; address: string; config: Config; saved: () => Promise<void>; onClose: () => void;
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      const { url } = await startCheckout(homeId);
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
      <p className="amount">{config.price}<span>once, for this home</span></p>
      <p className="muted">Covers your move-in and move-out reports, with the photos side by side. Fix something later and you can seal it again for nothing.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary big" disabled={busy} onClick={pay}>{busy ? "Opening payment…" : `Pay ${config.price}`}</button>
      <p className="hint">You'll pay on Polar's page and come straight back.</p>
    </Dialog>
  );
};
