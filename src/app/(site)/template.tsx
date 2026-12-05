/** Re-mounts on navigation, so each page (and its loaded content) bounces in. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="stagger">{children}</div>;
}
