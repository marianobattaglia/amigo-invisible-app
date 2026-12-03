type OnboardingViewProps = {
  onGoogleLogin: () => void;
  error: string | null;
  firebaseInitError: string | null;
};

export function OnboardingView({ onGoogleLogin, error, firebaseInitError }: OnboardingViewProps) {
  return (
    <div className="centered-page">
      <div className="card-onboarding centered-card">
        <div className="brand-emoji" aria-hidden>
          🎁
        </div>
        <h1 className="title">Amigo Invisible</h1>
        <p className="subtitle">Organiza tu intercambio de regalos sin complicaciones</p>

        <div className="benefits">
          <div className="benefit-item">
            <span className="benefit-dot" />Crea grupos y añade participantes
          </div>
          <div className="benefit-item">
            <span className="benefit-dot" />Realiza el sorteo en un clic
          </div>
          <div className="benefit-item">
            <span className="benefit-dot" />Comparte resultados de forma segura
          </div>
        </div>

        {firebaseInitError ? (
          <>
            <p style={{ color: 'crimson' }}>{firebaseInitError}</p>
            <p className="footnote">Revisa `env.example` y crea tu `.env` con VITE_FIREBASE_*</p>
          </>
        ) : (
          <div>
            <button className="google-btn" onClick={onGoogleLogin} aria-label="Continuar con Google">
              <span className="google-icon">G</span>
              Crear cuenta o iniciar sesión con Google
            </button>
            {error && <p style={{ color: 'crimson', marginTop: 10 }}>{error}</p>}
            <p className="footnote">Continuando aceptas nuestras condiciones y política de privacidad</p>
          </div>
        )}
      </div>
    </div>
  );
}


