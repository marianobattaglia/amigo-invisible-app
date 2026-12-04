import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { wishParts } from '../wishLinks';

export function LinkedText({ text }: { text: string }) {
  return <p className="preserve linked-text">{wishParts(text).map((part, index) => part.href
    ? <a key={index} href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>
    : part.text)}</p>;
}

export function Notice({ error }: { error?: string | null }) {
  return error ? <p className="error" role="alert">{error}</p> : null;
}

export function Loading({ error, retry, slow }: { error?: string; retry?: () => void; slow?: boolean }) {
  return error ? <>
    <Notice error={error} />
    {retry && <button type="button" className="button white" onClick={retry}>Reintentar</button>}
  </> : <p role="status">{slow ? 'Cargando… Esto puede tardar un poco.' : 'Cargando…'}</p>;
}

export function Hero({ title, children, icon }: { title: string; children?: ReactNode; icon?: string }) {
  return <section className="hero">
    {icon && <span aria-hidden="true" className="hero-icon">{icon}</span>}
    <h1>{title}</h1>
    {children}
  </section>;
}

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="page-heading"><h1>{title}</h1>{children}</header>;
}

export function Back({ to, children = 'Volver' }: { to: string; children?: ReactNode }) {
  return <Link className="back" to={to}>← {children}</Link>;
}

export function Members({ names, current, owner }: { names: string[]; current?: number; owner?: number }) {
  return <ul className="members">
    {names.map((name, index) => <li key={index}>
      <span className="avatar" aria-hidden="true">{Array.from(name.trim())[0]?.toUpperCase()}</span>
      <span>{name}{index === owner && <small>Organiza el grupo</small>}</span>
      {index === current && <span className="tag">Vos</span>}
    </li>)}
  </ul>;
}
