// Middleware redirects "/" to the role-appropriate home page before this
// ever renders for a real request; this is just a safe fallback.
export default function RootPage() {
  return null;
}
