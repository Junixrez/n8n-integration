/**
 * Next.js App wrapper
 * Imports global styles
 */
import '../styles/globals.css';

export default function App({ Component, pageProps }) {
  return <Component {...pageProps} />;
}
