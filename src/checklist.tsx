import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/newsreader/opsz.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { CountCard } from "./count-card";
import { countVisit } from "./lib/visits";

// the words are in shared/checklist.ts and arrive as plain HTML, so search engines can read them without running this
document.getElementById("print")!.addEventListener("click", () => print());
createRoot(document.getElementById("count")!).render(<CountCard />);
countVisit();
