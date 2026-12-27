import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/newsreader/opsz.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { App } from "./app";

createRoot(document.getElementById("root")!).render(<App />);
