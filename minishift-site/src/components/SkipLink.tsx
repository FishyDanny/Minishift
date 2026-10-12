/**
 * The first stop for a keyboard user on every page: it stays out of sight
 * until focused, then jumps past the header to the page's `<main id="main">`.
 */
export default function SkipLink() {
  return (
    <a className="skip-link" href="#main">
      Skip to content
    </a>
  );
}
