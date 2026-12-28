// the server writes the reader's rough location into the page. ?city= wins over it, so an
// advert for one city always opens a page about that city
const CITY = /^\p{L}[\p{L}\p{M} .'’-]{1,39}$/u;
const SAVED = "city";

export const isCity = (text: string) => CITY.test(text);

const read = () => {
  try {
    const { city, country, price } = JSON.parse(document.querySelector<HTMLMetaElement>('meta[name="place"]')?.content || "{}");
    return { city: String(city ?? ""), country: String(country ?? ""), price: String(price ?? "") };
  } catch {
    return { city: "", country: "", price: "" };
  }
};

export const getPlace = () => {
  const { city, country } = read();
  const chosen = [new URLSearchParams(location.search).get("city"), localStorage.getItem(SAVED), city];
  return { city: chosen.find((c): c is string => Boolean(c && isCity(c))) ?? "", country };
};
// the price where the reader is, so the page opens on the right one before the config arrives
export const getPrice = () => read().price || "$9";
export const saveCity = (city: string) => localStorage.setItem(SAVED, city);

// what people there call the money. `short` is for the headline
const WORDS: Record<string, { short: string; full: string }> = {
  AU: { short: "bond", full: "bond" },
  NZ: { short: "bond", full: "bond" },
  NG: { short: "caution fee", full: "caution fee" },
  US: { short: "deposit", full: "security deposit" },
  CA: { short: "deposit", full: "security deposit" },
  IN: { short: "deposit", full: "security deposit" },
};
export const moneyWords = (country: string) => WORDS[country] ?? { short: "deposit", full: "deposit" };
