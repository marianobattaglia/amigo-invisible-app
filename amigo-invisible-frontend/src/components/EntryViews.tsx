import { errorText, useCalendarClock, useResource, useSlowOperation, useOperationSignal } from '../resource';
import { useCallback, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { User } from 'firebase/auth';
import { createGroup, getGroups, getInvitation, joinGroup, type BudgetType } from '../api/groups';
import { ApiError } from '../api/client';
import { currentZone, exchangeLabel, remainingDays, today } from '../exchange';
import { Back, Heading, Hero, Loading, Members, Notice } from './shared';

export type Login = { run: () => Promise<boolean>; busy: boolean; error: string | null };

export function Welcome({ login }: { login: Login }) {
  return <div className="welcome narrow">
    <Hero title="Amigo Invisible" icon="🎄"><p>Organizá el intercambio de regalos con tus personas favoritas.</p></Hero>
    <div className="panel">
      <button className="button white full" disabled={login.busy} onClick={() => void login.run()}>
        {login.busy ? 'Conectando…' : 'Continuar con Google'}
      </button>
      <Notice error={login.error} />
    </div>
  </div>;
}

function invitationCode(input: string) {
  const value = input.trim();
  const codePattern = /^[a-zA-Z0-9_-]{1,128}$/;
  if (codePattern.test(value)) return value;
  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`);
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    const match = url.pathname.match(/^\/(?:unirse|groups)\/([a-zA-Z0-9_-]{1,128})\/?$/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function Home({ user }: { user: User }) {
  const groups = useResource(user.uid, getGroups);
  const now = useCalendarClock();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  function join(event: FormEvent) {
    event.preventDefault();
    const invite = invitationCode(code);
    if (!invite) return setError('Ingresá un código o enlace de invitación válido.');
    navigate(`/unirse/${invite}`);
  }

  const name = user.displayName?.trim().split(/\s+/)[0];
  return <>
    <Hero title={name ? `¡Felices fiestas, ${name}!` : '¡Felices fiestas!'} icon="🎄">
      <p>Organizá tu amigo invisible en pocos pasos.</p>
    </Hero>
    <div className="layout">
      <section aria-labelledby="groups-title">
        <h2 id="groups-title">Tus grupos</h2>
        {!groups?.data ? <Loading error={groups.error} retry={groups.retry} slow={groups.slow} /> : groups.data.length === 0
          ? <div className="panel empty"><span aria-hidden="true">🎁</span><h3>Todavía no tenés grupos</h3><p>Creá un intercambio o usá una invitación para sumarte.</p></div>
          : <ul className="group-list">{groups.data.map((group) => {
            const days = remainingDays(group, now);
            const expired = days !== null && days < 0;
            return <li key={group.id}>
              <Link className={`group-card ${expired ? 'expired' : ''}`} to={`/groups/${group.id}`}>
                <span className="avatar" aria-hidden="true">{expired ? '❄' : '🎁'}</span>
                <span><strong>{group.name}</strong><small>{exchangeLabel(group)}</small></span>
                <span className={`tag ${!expired && !group.isDrawDone ? 'warm' : ''}`}>
                  {expired ? 'Vencido' : group.isDrawDone ? 'Sorteado' : 'Pendiente'}
                </span>
              </Link>
            </li>;
          })}</ul>}
      </section>
      <section className="actions" aria-label="Organizar o unirse">
        <Link className="button full" to="/groups/new">＋ Crear un grupo</Link>
        <form className="panel stack" onSubmit={join}>
          <label htmlFor="invite-code">Unirme con código o enlace</label>
          <div className="inline join-line">
            <input id="invite-code" value={code} onChange={(event) => { setCode(event.target.value); setError(''); }} placeholder="Código o enlace" required />
            <button className="button red">Unirme</button>
          </div>
          <Notice error={error} />
        </form>
      </section>
    </div>
  </>;
}

export function CreateGroup({ user }: { user: User }) {
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const slow = useSlowOperation(pending);
  const startOperation = useOperationSignal();
  const navigate = useNavigate();
  const zone = currentZone();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = {
      name: String(data.get('name') ?? '').trim(),
      ownerName: String(data.get('ownerName') ?? '').trim(),
      budget: Number(data.get('budget')),
      budgetType: data.get('budgetType') as BudgetType,
      exchangeDate: String(data.get('exchangeDate') ?? ''),
      timeZone: zone,
      description: String(data.get('description') ?? ''),
    };
    const invalid: Record<string, string> = {};
    if (!values.name) invalid.name = 'Ingresá un nombre para el grupo.';
    if (!values.ownerName) invalid.ownerName = 'Ingresá tu nombre.';
    if (!Number.isFinite(values.budget) || values.budget <= 0) invalid.budget = 'Ingresá un monto positivo.';
    if (!values.exchangeDate || values.exchangeDate < today(zone)) invalid.exchangeDate = 'Elegí hoy o una fecha futura.';
    setFields(invalid);
    setError('');
    if (Object.keys(invalid).length) {
      document.getElementById(Object.keys(invalid)[0])?.focus();
      return;
    }
    if (pending) return;
    const signal = startOperation();
    setPending(true);
    try {
      const group = await createGroup(values, signal);
      navigate(`/groups/${group.id}`);
    } catch (exception) {
      if (signal.aborted) return;
      if (exception instanceof ApiError) setFields(exception.fields);
      setError(errorText(exception));
    } finally {
      setPending(false);
    }
  }

  const feedback = (id: string) => ({ 'aria-invalid': Boolean(fields[id]), 'aria-describedby': fields[id] ? `${id}-error` : undefined });
  const fieldError = (id: string) => fields[id] && <small id={`${id}-error`} className="field-error" role="alert">{fields[id]}</small>;

  return <div className="narrow">
    <Back to="/" />
    <Heading title="Creá tu grupo"><p>Completá los datos para después invitar a tus amigos.</p></Heading>
    <form className="panel stack" noValidate onSubmit={submit}>
      <label htmlFor="name">Nombre del grupo</label>
      <input id="name" name="name" maxLength={100} required {...feedback('name')} />{fieldError('name')}
      <label htmlFor="ownerName">Tu nombre</label>
      <input id="ownerName" name="ownerName" defaultValue={user.displayName ?? ''} maxLength={100} required {...feedback('ownerName')} />{fieldError('ownerName')}
      <label htmlFor="budget">Monto del regalo</label>
      <div className="inline form-row">
        <select aria-label="Modalidad del monto" name="budgetType" {...feedback('budgetType')}><option value="maximum">Máximo</option><option value="approximate">Aproximado</option></select>
        <input id="budget" name="budget" type="number" placeholder="$" min="0.01" step="any" required {...feedback('budget')} />
      </div>
      {fieldError('budgetType')}{fieldError('budget')}
      <label htmlFor="exchangeDate">Fecha del intercambio</label>
      <input id="exchangeDate" name="exchangeDate" type="date" min={today(zone)} required {...feedback('exchangeDate')} />{fieldError('exchangeDate')}
      <label htmlFor="description">Descripción <small>(opcional)</small></label>
      <textarea id="description" name="description" rows={3} maxLength={2000} {...feedback('description')} />{fieldError('description')}
      <Notice error={error} />
      <button className="button" aria-live="polite" disabled={pending}>{slow ? 'Cargando… Esto puede tardar un poco.' : pending ? 'Creando…' : 'Crear grupo'}</button>
    </form>
  </div>;
}

export function InvitationView({ user, login }: { user: User | null; login: Login }) {
  const { code = '' } = useParams();
  const load = useCallback((signal: AbortSignal) => getInvitation(code, signal), [code]);
  const preview = useResource(`${code}:${user?.uid ?? ''}`, load);
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const slow = useSlowOperation(pending);
  const startOperation = useOperationSignal();
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (pending) return;
    const signal = startOperation();
    setPending(true);
    try {
      if (!user && !(await login.run())) return;
      signal.throwIfAborted();
      await joinGroup(code, name, signal);
      navigate(`/groups/${code}`, { replace: true });
    } catch (exception) {
      if (signal.aborted) return;
      setError(errorText(exception));
    } finally {
      setPending(false);
    }
  }

  return <div className="narrow">
    <Back to="/" />
    {!preview?.data ? <Loading error={preview.error} retry={preview.retry} slow={preview.slow} /> : <>
      <Hero title={preview.data.name} icon="🎁"><p>Te invitaron a un amigo invisible.</p></Hero>
      <section className="section"><h2>Ya están dentro <span className="tag">{preview.data.names.length}</span></h2><Members names={preview.data.names} /></section>
      {preview.data.alreadyMember ? <Link className="button full" to={`/groups/${code}`}>Abrir grupo</Link>
        : preview.data.closed ? <p className="panel">{preview.data.closed}{!user && <> <button className="back" disabled={login.busy} onClick={() => void login.run()}>Iniciar sesión</button></>}</p>
        : <form className="panel stack" onSubmit={submit}>
          <label htmlFor="invite-name">Tu nombre <small>(opcional)</small></label>
          <input id="invite-name" value={name} onChange={(event) => setName(event.target.value)} placeholder={user?.displayName ?? 'Nombre visible'} maxLength={100} />
          <button className="button" aria-live="polite" disabled={pending || login.busy}>{slow ? 'Cargando… Esto puede tardar un poco.' : pending ? 'Uniéndote…' : 'Unirme al grupo'}</button>
        </form>}
      <Notice error={error || login.error} />
    </>}
  </div>;
}
