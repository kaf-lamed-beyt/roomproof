import { HouseLineIcon, PlusIcon, SealCheckIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { BRAND } from "../shared/brand";
import type { Config } from "../shared/types";
import { Check } from "./check";
import { CountCard } from "./count-card";
import { FinePrint } from "./fine-print";
import { HomePage } from "./home";
import { Homes, NewHome } from "./homes";
import { Landing } from "./landing";
import { getConfig } from "./lib/api";
import { listHomes, loadHome, saveHome } from "./lib/store";
import { countVisit, isCounting, isPrivate } from "./lib/visits";
import { Overlays, toast } from "./ui";

export const go = (to: string) => {
  if (isCounting() && isPrivate(to)) return location.assign(to);
  history.pushState(null, "", to);
  dispatchEvent(new PopStateEvent("popstate"));
  scrollTo(0, 0);
};

export const Link = ({ to, ...rest }: { to: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    {...rest}
    href={to}
    onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      go(to);
    }}
  />
);

const HOME = /^\/home\/([\w-]+)$/;

// Polar sends buyers back to /home/<id>?checkout_id=…
const takePayment = async () => {
  const query = new URLSearchParams(location.search);
  const id = HOME.exec(location.pathname)?.[1];
  const checkoutId = query.get("checkout_id");
  if (!id || !checkoutId) return;
  const home = await loadHome(id);
  if (home) {
    await saveHome({ ...home, payment: checkoutId });
    toast("Thanks. Your report is ready to seal.");
  }
  history.replaceState(null, "", `/home/${id}`);
};

// someone with a home already saved wants their homes, not the pitch. /welcome still shows it
const skipPitch = async () => {
  if (location.pathname === "/" && !location.search && (await listHomes()).length) history.replaceState(null, "", "/homes");
};

export const App = () => {
  const [path, setPath] = useState<string | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const sync = () => setPath(location.pathname);
    void takePayment().then(skipPitch).catch(() => {}).finally(() => {
      sync();
      countVisit();
    });
    getConfig().then(setConfig, () => {});
    addEventListener("popstate", sync);
    return () => removeEventListener("popstate", sync);
  }, []);

  const homeId = path && HOME.exec(path)?.[1];
  const pitch = path !== null && !homeId && !["/homes", "/check", "/fine-print"].includes(path);
  const start = () => setCreating(true);

  const footer = (
    <footer>
      <span>{BRAND}</span>
      {!pitch && <Link to="/welcome">How it works</Link>}
      <a href="/move-in-checklist">Move-in checklist</a>
      <Link to="/fine-print">Privacy and refunds</Link>
      {config?.supportEmail && <a href={`mailto:${config.supportEmail}`}>{config.supportEmail}</a>}
    </footer>
  );

  return (
    <>
      <Overlays />
      {path !== null && !isPrivate(path) && <CountCard key={String(path === "/fine-print")} always={path === "/fine-print"} />}
      {creating && <NewHome onClose={() => setCreating(false)} />}
      {path === null ? null : pitch ? (
        <div className="pitch">
          <header className="top">
            <Link to="/welcome" className="brand"><img src="/icon.svg" alt="" width="26" height="26" />{BRAND}</Link>
            <nav>
              <Link to="/check">Check a report</Link>
              <Link to="/homes" className="button">My homes</Link>
            </nav>
          </header>
          <Landing price={config?.price} onStart={start} />
          {footer}
        </div>
      ) : (
        <div className="product">
          <header className="top">
            <Link to="/homes" className="brand"><img src="/icon.svg" alt="" width="26" height="26" />{BRAND}</Link>
            <nav className="tabs" aria-label="Main">
              <Link to="/homes" aria-current={path === "/homes" || homeId ? "page" : undefined}><HouseLineIcon size={20} />Homes</Link>
              <button onClick={start}><PlusIcon size={20} />New home</button>
              <Link to="/check" aria-current={path === "/check" ? "page" : undefined}><SealCheckIcon size={20} />Check</Link>
            </nav>
          </header>
          <main>
            {homeId ? <HomePage key={homeId} id={homeId} config={config} />
              : path === "/check" ? <Check />
              : path === "/fine-print" ? <FinePrint email={config?.supportEmail} />
              : <Homes onStart={start} />}
          </main>
          {footer}
        </div>
      )}
    </>
  );
};
