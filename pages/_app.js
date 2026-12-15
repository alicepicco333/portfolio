import "../styles/globals.css";
import "../styles/objects.css";
import "../styles/pages.css";
import "../styles/restyle.css";
import { useMotionOn, usePrefersReducedMotion } from "../utils";

const App = ({ Component, pageProps }) => {
  const motionSetting = useMotionOn();
  const reduced = usePrefersReducedMotion();
  return (
    <div className={`br-page ${motionSetting && !reduced ? "ob-moves" : ""}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Component {...pageProps} />
    </div>
  );
};

export default App;
