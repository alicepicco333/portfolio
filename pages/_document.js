import { Html, Head, Main, NextScript } from "next/document";

const B = process.env.NEXT_PUBLIC_BASE_PATH || "";
const FONT = `@font-face{font-family:"Inter Tight";font-style:normal;font-weight:400 800;font-display:swap;src:url(${B}/fonts/inter-tight-latin.woff2) format("woff2");unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}@font-face{font-family:"Inter Tight";font-style:normal;font-weight:400 800;font-display:swap;src:url(${B}/fonts/inter-tight-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF}@font-face{font-family:"Newsreader";font-style:normal;font-weight:200 700;font-display:swap;src:url(${B}/fonts/newsreader-latin.woff2) format("woff2");unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}@font-face{font-family:"Newsreader";font-style:normal;font-weight:200 700;font-display:swap;src:url(${B}/fonts/newsreader-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF}@font-face{font-family:"JetBrains Mono";font-style:normal;font-weight:400 500;font-display:swap;src:url(${B}/fonts/jetbrains-mono-latin.woff2) format("woff2");unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}@font-face{font-family:"JetBrains Mono";font-style:normal;font-weight:400 500;font-display:swap;src:url(${B}/fonts/jetbrains-mono-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF}`;

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link rel="icon" type="image/svg+xml" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/favicon.svg`} />
        <link rel="icon" type="image/png" sizes="32x32" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/favicon-32.png`} />
        <link rel="apple-touch-icon" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/apple-touch-icon.png`} />
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href={`${B}/fonts/inter-tight-latin.woff2`} />
        <style dangerouslySetInnerHTML={{ __html: FONT }} />
        {/* the browser bar takes the page colour; the script below switches it with the theme */}
        <meta name="theme-color" content="#D5D6DB" />
        {/* the visitor's settings before paint. The colour shuffle is gone: forget any palette saved earlier.
            Theme: the visitor's own pick, otherwise the device's light or dark setting. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{localStorage.removeItem("fu-palette");var h=document.documentElement,m=localStorage.getItem("ap-motion"),c=localStorage.getItem("ap-contrast");' +
              'if(!m&&window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)m="off";if(m)h.dataset.motion=m;if(c)h.dataset.contrast=c;' +
              'var st=localStorage.getItem("ap-theme"),t=st==="dark"||st==="light"?st:(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");h.dataset.theme=t;' +
              'var tc=document.querySelector(\'meta[name="theme-color"]\');if(tc)tc.content=t==="dark"?"#0E0E10":"#D5D6DB";' +
              '}catch(e){}',
          }}
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
