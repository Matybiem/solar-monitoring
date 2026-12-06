export function NotFoundPage() {
  return (
    <div className="empty-state">
      <h1 className="error-title">404</h1>
      <p className="error-subtitle">Página no encontrada</p>
      <button
        onClick={() => window.location.href = '/'}
        className="empty-state-action btn-primary"
      >
        Volver al inicio
      </button>
    </div>
  );
}
