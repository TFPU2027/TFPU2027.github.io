import { Component, type ReactNode } from 'react';
import { Button } from './ui/button';
export function Loading() {
  return (
    <div role="status" className="loading">
      Učitavanje<span> · · ·</span>
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function ErrorNotice({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="notice error">
      {message}
      {retry && (
        <Button variant="outline" onClick={retry}>
          Pokušaj ponovno
        </Button>
      )}
    </div>
  );
}
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="empty">
        <h2>Prikaz nije dostupan</h2>
        <p>Osvježite stranicu za ponovni pokušaj.</p>
        <Button onClick={() => location.reload()}>Osvježi</Button>
      </div>
    ) : (
      this.props.children
    );
  }
}
