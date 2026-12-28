// counts visits with Cloudflare Web Analytics, on the live site only. a home's address holds its
// private code, and the script reports whichever address is showing when the page closes. so it
// never loads on a home, and once it has loaded, homes open as a fresh page (see `go` in app.tsx)
const TOKEN = "b9e3885b37594a4884a1039777e76db4"; // not a secret: it's in the page
const OFF = "no-count";

export const isPrivate = (path: string) => path.startsWith("/home/");

export const isCounted = () => localStorage.getItem(OFF) === null;
export const setCounted = (on: boolean) => (on ? localStorage.removeItem(OFF) : localStorage.setItem(OFF, "1"));

let counting = false;
export const isCounting = () => counting;

export const countVisit = () => {
  if (counting || location.hostname !== "howifoundit.com" || !isCounted()) return;
  // the page someone came from is reported too, and that can be a home opened in another tab
  if (isPrivate(location.pathname) || document.referrer.includes("/home/")) return;
  counting = true;
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.dataset.cfBeacon = JSON.stringify({ token: TOKEN, spa: false });
  document.head.appendChild(script);
};
