import { errorText, useCalendarClock, useResource, useSlowOperation, useOperationSignal } from '../resource';
import { useCallback, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { User } from 'firebase/auth';
import { ApiError } from '../api/client';
import { drawGroup, getChats, getGroup, getWishes, saveWish, updateGroup, type Chat, type GroupDetail, type Participant, type GroupUpdateBody } from '../api/groups';
import { IncognitoIcon } from './IncognitoIcon';
import { useNotifications } from '../notificationContext';
import { budgetLabel, exchangeLabel, remainingDays, currentZone, today } from '../exchange';
import { Back, Heading, Hero, LinkedText, Loading, Members, Notice } from './shared';

export function GroupView({ user, draw = false }: { user: User; draw?: boolean }) {
  const { groupId = '' } = useParams();
  const { state } = useLocation();
  const now = useCalendarClock();
  const [revision, setRevision] = useState(0);
  const load = useCallback((signal: AbortSignal) => getGroup(groupId, signal), [groupId]);
  const group = useResource(`${user.uid}:${groupId}:${revision}`, load);
  if (!group?.data) return <><Back to="/" /><Loading error={group.error} retry={group.retry} slow={group.slow} /></>;
  const data = group.data;
  const ended = (remainingDays(data, now) ?? 0) < 0;
  if (draw) {
    if (data.isDrawDone || ended || data.ownerId !== (data.viewerId ?? user.uid)) return <Navigate to={`/groups/${groupId}`} replace />;
    return <DrawView key={groupId} group={data} user={user} />;
  }
  const feedback = typeof state?.operationError === 'string' ? state.operationError : undefined;
  return <>
    <Notice error={feedback} />
    <div className="group-navigation"><Back to="/" />{data.ownerId === (data.viewerId ?? user.uid) && <EditGroup key={`${groupId}:${revision}`} group={data} refresh={() => setRevision((value) => value + 1)} />}</div>
    {data.isDrawDone
      ? <DrawnGroup key={groupId} group={data} user={user} now={now} />
      : <WaitingGroup key={groupId} group={data} user={user} ended={ended} refresh={() => setRevision((value) => value + 1)} />}
  </>;
}

function EditGroup({ group, refresh }: { group: GroupDetail; refresh: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const startOperation = useOperationSignal();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const changes: GroupUpdateBody = {};
    const name = String(form.get('name') ?? '').trim();
    const description = String(form.get('description') ?? '').trim();
    const budgetText = String(form.get('budget') ?? '');
    const budget = budgetText ? Number(budgetText) : null;
    const budgetType = form.get('budgetType');
    const date = String(form.get('exchangeDate') ?? '');
    if (!name || (budget !== null && (!Number.isFinite(budget) || budget <= 0))) return setError('Ingresá un nombre y un monto positivo.');
    if (name !== group.name) changes.name = name;
    if (description !== group.description) changes.description = description;
    if (budget !== null && budget !== group.budget) changes.budget = budget;
    if ((budgetType === 'maximum' || budgetType === 'approximate') && budgetType !== group.budgetType) changes.budgetType = budgetType;
    const showTime = form.has('showChatMessageTime');
    if (showTime !== (group.showChatMessageTime !== false)) changes.showChatMessageTime = showTime;
    if (date !== (group.exchangeDate ?? '')) {
      const zone = group.timeZone || currentZone();
      if (!date || date < today(zone)) return setError('Elegí hoy o una fecha futura.');
      changes.exchangeDate = date;
      if (!group.timeZone) changes.timeZone = zone;
    }
    if (!Object.keys(changes).length) { dialog.current?.close(); return; }
    const signal = startOperation();
    setPending(true); setError('');
    try {
      await updateGroup(group.id, changes, signal);
      if (!signal.aborted) { dialog.current?.close(); refresh(); }
    } catch (exception) { if (!signal.aborted) setError(errorText(exception)); }
    finally { if (!signal.aborted) setPending(false); }
  }
  return <><button type="button" className="edit-group-button" aria-label="Editar grupo" title="Editar grupo" onClick={() => { setError(''); dialog.current?.showModal(); }}><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4Z" /></svg></button>
    <dialog ref={dialog} aria-labelledby="edit-group-title" onCancel={(event) => { if (pending) event.preventDefault(); }}>
      <form className="stack" onSubmit={submit}>
        <h2 id="edit-group-title">Editar grupo</h2>
        <label htmlFor="edit-name">Nombre del grupo</label><input id="edit-name" name="name" defaultValue={group.name} maxLength={100} required />
        <label htmlFor="edit-budget">Monto</label><input id="edit-budget" name="budget" type="number" min="0.01" step="any" defaultValue={group.budget ?? ''} required={group.budget !== null} />
        <label htmlFor="edit-type">Modalidad</label><select id="edit-type" name="budgetType" defaultValue={group.budgetType ?? ''}>{group.budgetType === null && <option value="">Sin modalidad</option>}<option value="maximum">Máximo</option><option value="approximate">Aproximado</option></select>
        <label htmlFor="edit-date">Fecha de entrega</label><input id="edit-date" name="exchangeDate" type="date" defaultValue={group.exchangeDate ?? ''} />
        <label htmlFor="edit-description">Descripción</label><textarea id="edit-description" name="description" maxLength={2000} defaultValue={group.description} />
        <fieldset className="group-chat-settings">
          <legend>Chats</legend>
          <label className="inline"><input type="checkbox" name="showChatMessageTime" defaultChecked={group.showChatMessageTime !== false} /> Mostrar hora de los mensajes</label>
        </fieldset>
        <Notice error={error} /><div className="inline"><button type="button" className="button white" disabled={pending} onClick={() => dialog.current?.close()}>Cancelar</button><button className="button" disabled={pending}>{pending ? 'Guardando…' : 'Guardar'}</button></div>
      </form>
    </dialog></>;
}

function WaitingGroup({ group, user, ended, refresh }: { group: GroupDetail; user: User; ended: boolean; refresh: () => void }) {
  const [message, setMessage] = useState('');
  const url = `${window.location.origin}/unirse/${group.id}`;
  const isOrganizer = group.ownerId === (group.viewerId ?? user.uid);
  const canDraw = isOrganizer && !ended;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Enlace copiado.');
    } catch {
      setMessage('No se pudo copiar. Podés seleccionar el enlace y copiarlo.');
    }
  }
  return <>
    <Hero title={group.name}>
      <GroupMetadata group={group} />
      {group.description && <p className="group-description">{group.description}</p>}
    </Hero>
    <div className="layout">
      {ended ? <section className="panel"><p>El intercambio ya finalizó.</p></section>
        : isOrganizer ? <section className="invite-panel panel stack" aria-labelledby="invite-title">
          <h2 id="invite-title">Invitá a tus amigos</h2>
          <div className="inline">
            <label className="sr-only" htmlFor="invite-link">Enlace de invitación</label>
            <input id="invite-link" readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
            <button type="button" className="button gold copy-invite" aria-label="Copiar enlace de invitación" onClick={() => void copy()}>Copiar</button>
          </div>
          <p className="copy-status" role="status">{message}</p>
        </section>
        : <section className="panel stack">
          <h2>El sorteo está pendiente</h2>
          <p>Cuando el organizador lo haga, vas a ver a quién te toca regalarle.</p>
        </section>}
      <section>
        <div className="list-heading"><h2>Integrantes <span className="tag">{group.participants.length}</span></h2><button className="button white" onClick={refresh}>Actualizar</button></div>
        <Members names={group.participants.map(({ name }) => name)}
          current={group.participants.findIndex(({ uid }) => uid === (group.viewerId ?? user.uid))}
          owner={group.participants.findIndex(({ uid }) => uid === group.ownerId)} />
        {canDraw && <div className="section">
          <Link className="button full" to={`/groups/${group.id}/draw`}>Continuar al sorteo →</Link>
          {group.participants.length < 2 && <p className="muted">Necesitás al menos dos integrantes para sortear.</p>}
        </div>}
      </section>
    </div>
  </>;
}

function GroupMetadata({ group }: { group: GroupDetail }) {
  const budget = budgetLabel(group);
  const count = group.participants.length;
  return <p className="group-metadata">
    <span>{exchangeLabel(group)} ·</span>{' '}
    {budget && <><span>{budget} ·</span>{' '}</>}
    <span>{count} {count === 1 ? 'integrante' : 'integrantes'}</span>
  </p>;
}

function DrawView({ group, user }: { group: GroupDetail; user: User }) {
  const [restricted, setRestricted] = useState(false);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const slow = useSlowOperation(pending);
  const startOperation = useOperationSignal();
  const navigate = useNavigate();

  function pairKey(first: string, second: string) {
    return JSON.stringify([first, second].sort());
  }

  function toggle(first: Participant, second: Participant) {
    const key = pairKey(first.uid, second.uid);
    setPairs((previous) => previous.some(([a, b]) => pairKey(a, b) === key)
      ? previous.filter(([a, b]) => pairKey(a, b) !== key)
      : [...previous, [first.uid, second.uid]]);
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError('');
    const signal = startOperation();
    setPending(true);
    try {
      await drawGroup(group.id, restricted ? pairs : [], signal);
      navigate(`/groups/${group.id}`, { replace: true });
    } catch (exception) {
      if (signal.aborted) return;
      if (exception instanceof ApiError && exception.status === 409) {
        navigate(`/groups/${group.id}`, { replace: true, state: { operationError: exception.message } });
        return;
      }
      setError(errorText(exception));
    } finally {
      setPending(false);
    }
  }

  const checked = new Set(pairs.map(([a, b]) => pairKey(a, b)));
  return <>
    <Back to={`/groups/${group.id}`}>Volver al grupo</Back>
    <Heading title="Hora del sorteo"><p>{group.participants.length} participantes en {group.name}.</p></Heading>
    <form className="layout" onSubmit={submit}>
      <div className="stack">
        <div className="panel">
          <fieldset className="stack draw-modes">
            <legend>Modalidad del sorteo</legend>
            <label className={`option ${restricted ? '' : 'selected'}`}>
              <input type="radio" name="mode" checked={!restricted} onChange={() => { setRestricted(false); setError(''); }} /> Sorteo directo
            </label>
            <label className={`option ${restricted ? 'selected' : ''}`}>
              <input type="radio" name="mode" checked={restricted} onChange={() => { setRestricted(true); setError(''); }} /> Con exclusiones
            </label>
          </fieldset>
        </div>
        {restricted && <details className="panel">
          <summary>¿Cómo funcionan las exclusiones?</summary>
          <p>Elegí dos personas que no deban regalarse entre sí. Cada exclusión funciona en ambos sentidos. Si el sorteo queda sin solución, podés quitar una exclusión y volver a intentar.</p>
        </details>}
      </div>
      <section className="stack">
        <h2>Participantes {restricted && <span className="tag">{pairs.length} exclusiones</span>}</h2>
        {restricted ? <div className="stack">{group.participants.map((person) => (
          <details className="panel" key={person.uid}>
            <summary>{person.name}{person.uid === (group.viewerId ?? user.uid) ? ' (vos)' : ''}</summary>
            <p>Excluir intercambios con</p>
            <div className="chips">{group.participants.filter(({ uid }) => uid !== person.uid).map((other) => (
              <label className="option chip" key={other.uid}>
                <input type="checkbox" checked={checked.has(pairKey(person.uid, other.uid))} onChange={() => toggle(person, other)} />
                {other.name}
              </label>
            ))}</div>
          </details>
        ))}</div> : <Members names={group.participants.map(({ name }) => name)} current={group.participants.findIndex(({ uid }) => uid === (group.viewerId ?? user.uid))} />}
        {group.participants.length < 2 && <p>Necesitás al menos dos integrantes.</p>}
        <Notice error={error} />
        <button className="button red" aria-live="polite" disabled={pending || group.participants.length < 2}>
          {slow ? 'Cargando… Esto puede tardar un poco.' : pending ? 'Sorteando…' : 'Realizar sorteo'}
        </button>
      </section>
    </form>
  </>;
}

function DrawnGroup({ group, user, now }: { group: GroupDetail; user: User; now: Date }) {
  const { notices, failed, refresh } = useNotifications();
  const loadChats = useCallback((signal: AbortSignal) => getChats(group.id, signal), [group.id]);
  const loadWishes = useCallback((signal: AbortSignal) => getWishes(group.id, signal), [group.id]);
  const chats = useResource(group.id, loadChats);
  const wishes = useResource(group.id, loadWishes);
  const [own, setOwn] = useState<string>();
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const slow = useSlowOperation(pending);
  const startOperation = useOperationSignal();
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const days = remainingDays(group, now);
  const current = group.participants.find(({ uid }) => uid === (group.viewerId ?? user.uid));
  const recipient = chats.data?.find(({ role }) => role === 'recipient');
  const secret = chats.data?.find(({ role }) => role === 'secret');
  const archives = chats.data?.filter(({ role }) => role === 'archive') ?? [];
  const ownText = own ?? wishes?.data?.own ?? '';

  function chatAction(chat: Chat, label: string) {
    const unread = notices.some((notice) => notice.groupId === group.id && notice.chatId === chat.id);
    return <Link className="button gift-chat" to={`/groups/${group.id}/chats/${chat.id}`}>
      <span>{label}</span>
      {unread && <><span className="gift-chat-unread" aria-hidden="true" /><span className="sr-only">, mensaje sin leer</span></>}
    </Link>;
  }

  function openWish() {
    setDraft(ownText);
    setError('');
    dialog.current?.showModal();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const signal = startOperation();
    setPending(true);
    setError('');
    try {
      const updated = await saveWish(group.id, draft, signal);
      setOwn(updated.text);
      dialog.current?.close();
    } catch (exception) {
      if (signal.aborted) return;
      setError(errorText(exception));
    } finally {
      setPending(false);
    }
  }

  return <>
    <Hero title={group.name}>
      <p className="welcome-label">{current ? <>¡Qué bueno que estés acá, <strong>{current.name}</strong>!</> : '¡Bienvenido al grupo!'}</p>
      <GroupMetadata group={group} />
    </Hero>
    <div className="stack">
      <div className="gift-cards">
        <section className="panel stack gift-card recipient-wish">
          <svg className="gift-ornament" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M7 33h21v24H13a6 6 0 0 1-6-6zm29 0h21v18a6 6 0 0 1-6 6H36zM4 23a4 4 0 0 1 4-4h20v10H4zm32-4h20a4 4 0 0 1 4 4v6H36z" />
            <path fill="none" stroke="currentColor" strokeWidth="6" d="M32 20c-5 0-17 0-17-8a6 6 0 0 1 6-6c6 0 11 9 11 14Zm0 0c5 0 17 0 17-8a6 6 0 0 0-6-6c-6 0-11 9-11 14Z" />
          </svg>
          <h2 className="gift-label">Te tocó regalarle a</h2>
          {!chats.data ? <Loading error={chats.error} retry={chats.retry} slow={chats.slow} />
            : recipient ? <div className="gift-recipient">
              <span className="avatar gift-avatar" aria-hidden="true">{Array.from(recipient.name)[0]?.toLocaleUpperCase('es-AR')}</span>
              <p className="recipient-name" title={recipient.name}>{recipient.name}</p>
            </div> : <p className="muted">No hay un destinatario disponible.</p>}
          <div className="stack wish-content">
            <h3><span className="wish-star" aria-hidden="true">★</span> Sus deseos</h3>
            {wishes.data ? wishes.data.recipient
              ? <LinkedText text={wishes.data.recipient} />
              : <p className="muted">Tu destinatario todavía no eligió su deseo.</p>
              : <Loading error={wishes.error} retry={wishes.retry} slow={wishes.slow} />}
          </div>
          {recipient && chatAction(recipient, `Chatear con ${recipient.name}`)}
        </section>
        <section className="panel stack gift-card wish">
          <IncognitoIcon className="gift-ornament" />
          <p className="gift-label">Quiere conocer tus deseos</p>
          <div className="gift-recipient">
            <span className="avatar gift-avatar" aria-hidden="true"><IncognitoIcon /></span>
            <h2>Tu Amigo Invisible</h2>
          </div>
          <div className="stack wish-content">
            <h3><span aria-hidden="true">♥</span> Mis deseos</h3>
            {wishes.data ? <>
              <LinkedText text={ownText || 'Contale a tu Amigo Invisible qué te gustaría recibir.'} />
              <button type="button" className="wish-edit" onClick={openWish}>
                <span aria-hidden="true">✎</span> {ownText ? 'Editar mis deseos' : 'Agregar mis deseos'}
              </button>
            </> : <Loading error={wishes.error} retry={wishes.retry} slow={wishes.slow} />}
          </div>
          {secret && chatAction(secret, 'Chatear con mi Amigo Invisible')}
          {chats.data && !secret && <p className="muted">No hay un chat con tu Amigo Invisible disponible.</p>}
        </section>
      </div>
      {failed && <p role="status">No se pudieron actualizar los mensajes sin leer. <button type="button" onClick={refresh}>Reintentar</button></p>}
      {archives.length > 0 && <section className="stack">
        <h2>Conversaciones anteriores</h2>
        {archives.map((chat) => <Link className="group-card" key={chat.id} to={`/groups/${group.id}/chats/${chat.id}`}>
          <span className="avatar" aria-hidden="true">↶</span>
          <strong>{chat.name}</strong>
          <span aria-hidden="true">›</span>
        </Link>)}
      </section>}
      <section className="panel countdown">
        <h2>Entrega de regalos</h2>
        {days !== null && days > 0 ? <><strong>{days}</strong><p>{days === 1 ? 'día restante' : 'días restantes'}</p></>
          : <p className="countdown-state">{days === null ? 'Fecha de intercambio sin definir' : days === 0 ? '¡El intercambio es hoy!' : 'Finalizado'}</p>}
      </section>
    </div>
    <dialog ref={dialog} onCancel={(event) => { if (pending) event.preventDefault(); }} aria-labelledby="wish-title">
      <form className="stack" onSubmit={submit}>
        <h2 id="wish-title">Mi regalo / deseo</h2>
        <label htmlFor="wish-text">¿Qué te gustaría recibir?</label>
        <textarea id="wish-text" rows={5} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} autoFocus />
        <p className="muted">Solamente tu amigo invisible podrá leerlo.</p>
        <Notice error={error} />
        <div className="inline dialog-actions">
          <button type="button" className="button white" disabled={pending} onClick={() => dialog.current?.close()}>Cancelar</button>
          <button className="button" aria-live="polite" disabled={pending}>{slow ? 'Cargando… Esto puede tardar un poco.' : pending ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </dialog>
  </>;
}
