// An error message that screen readers announce.
export function Notice({ children }: { children: string }) {
  return children ? (
    <p className="notice" role="alert">
      {children}
    </p>
  ) : null;
}
