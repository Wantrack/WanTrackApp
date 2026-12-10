import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, Input, Label, Row } from 'reactstrap';
import { eventsApi, emptyEvent, eventForm, eventInput } from '../services/eventsApi';
import EventField from '../components/Events/EventFields';
import EventGuests from '../components/Events/EventGuests';
import SendInvitations from '../components/Events/SendInvitations';

const sections = [
  ['details', 'Detalles del evento'],
  ['bot', 'Bot y WhatsApp'],
  ['guests', 'Invitaciones'],
];

export default function Event() {
  const [params, setParams] = useSearchParams();
  const id = params.get('id');
  const invitationRef = useRef(null);
  const createdEventId = useRef(null);
  const [sendRevision, setSendRevision] = useState(0);
  const [section, setSection] = useState('details');
  const [sendActions, setSendActions] = useState(null);
  const [guestCount, setGuestCount] = useState(null);
  const [form, setForm] = useState({ ...emptyEvent });
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    createdEventId.current = null;
    setGuestCount(null);
    setLoading(true);
    setLoadError('');
    setSaveError('');
    Promise.all([eventsApi.types(), id ? eventsApi.get(id) : Promise.resolve(null)])
      .then(([catalog, event]) => {
        if (!active) return;
        if (id && !event) throw new Error('No se encontró el evento.');
        setTypes(catalog);
        setForm(event ? eventForm(event) : { ...emptyEvent });
      }).catch(error => { if (active) setLoadError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, refresh]);
  const change = (key, value) => { setForm(current => ({ ...current, [key]: value })); setMessage(''); };
  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const invalidField = event.currentTarget.querySelector('#event-details :invalid');
    if (invalidField) {
      flushSync(() => setSection('details'));
      invalidField.reportValidity();
      return;
    }
    setSaving(true);
    setSaveError('');
    setMessage('');
    let saved;
    try {
      const saveInvitationSettings = invitationRef.current?.prepareSave();
      saved = await eventsApi.save(id || createdEventId.current, eventInput(form));
      if (!id) createdEventId.current = saved.id;
      setForm(eventForm(saved));
      if (saveInvitationSettings) await saveInvitationSettings(saved.id);
      setMessage(saveInvitationSettings
        ? 'Evento y configuración de envío guardados.'
        : 'Evento guardado. Puedes agregar invitaciones a continuación.');
      if (!id) setParams({ id: saved.id }, { replace: true });
    } catch (error) {
      const detail = error.response?.data?.error || error.message;
      setSaveError(saved ? `El evento se guardó, pero faltó guardar la configuración de envío. ${detail} Vuelve a pulsar Guardar evento para reintentar.` : detail);
    }
    finally { setSaving(false); }
  }
  const field = (name, label, props = {}) => <EventField name={name} label={label} value={form[name]} onChange={change} {...props} />;
  const loaded = !loading && !loadError;
  const eventType = types.find(type => String(type.id) === String(form.eventTypeId))?.name;
  const title = [eventType, form.venue].filter(Boolean).join(' · ');
  const date = form.eventDate.split('-').reverse().join('/');
  const time = [form.startsAt, form.endsAt].filter(Boolean).map(value => value.slice(0, 5)).join('–');
  return <div className="content">
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-center flex-wrap mb-2">
          <Link to="/admin/events">← Volver a eventos</Link>
          <small className="text-muted ml-2">/ {id ? 'Editar evento' : 'Crear evento'}</small>
        </div>
        <div className="d-flex align-items-baseline flex-wrap">
          <h3 className="title mb-2 mr-2">{loaded && title ? title : id ? 'Editar evento' : 'Crear evento'}</h3>
          {loaded && form.hasBot && <Badge color="success" className="mr-2 mb-2">Bot activo</Badge>}
          {loaded && date && <Badge color="secondary" className="mb-2">{[date, time].filter(Boolean).join(' · ')}</Badge>}
        </div>
        {loaded && <div className="d-flex flex-wrap align-items-center">
          <span ref={setSendActions} className="mr-2" />
          <Button color="primary" type="submit" form="event-editor-form" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar evento'}
          </Button>
        </div>}
      </CardBody>
    </Card>
    {loading && <p role="status">Cargando evento…</p>}
    {loadError && <Alert color="danger">{loadError} <Button size="sm" onClick={() => setRefresh(value => value + 1)}>Reintentar</Button></Alert>}
    {!loading && !loadError && <>
      {message && <Alert color="success" role="status">{message}</Alert>}
      {saveError && <Alert color="danger">{saveError}</Alert>}
      <div className="d-flex justify-content-between align-items-center flex-wrap mb-3">
        <nav className="nav nav-pills flex-wrap" aria-label="Secciones del evento">
          {sections.map(([key, label]) => <Button key={key} type="button" size="sm"
            color={section === key ? 'primary' : 'secondary'} className="mr-2"
            aria-pressed={section === key} aria-controls={'event-' + key} onClick={() => setSection(key)}>
            {label}{key === 'guests' && guestCount !== null && <Badge color="secondary" className="ml-2">{guestCount}</Badge>}
          </Button>)}
        </nav>
        <small className="text-muted">Campos marcados con * son obligatorios</small>
      </div>
      <Form id="event-editor-form" onSubmit={save} noValidate>
        <fieldset disabled={saving}>
          <section id="event-details" aria-label="Detalles del evento" hidden={section !== 'details'}>
            <Row>
              <Col md="7">
                <Card>
                  <CardHeader><h5 className="title mb-0">Información general y horario</h5></CardHeader>
                  <CardBody>
                    <Row>
                      <Col md="6"><EventField name="eventTypeId" label="Tipo de evento" type="select" value={form.eventTypeId} onChange={change} required>
                        <option value="">Selecciona un tipo</option>
                        {types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
                      </EventField></Col>
                      <Col md="6">{field('venue', 'Lugar del evento', { required: true, maxLength: 200 })}</Col>
                      <Col md="4">{field('eventDate', 'Fecha', { type: 'date', required: true })}</Col>
                      <Col md="4">{field('startsAt', 'Hora de inicio', { type: 'time', step: '1', required: true })}</Col>
                      <Col md="4">{field('endsAt', 'Hora de finalización', { type: 'time', step: '1' })}</Col>
                      <Col md="6">{field('dressCodeMen', 'Vestimenta para hombres', { type: 'textarea' })}</Col>
                      <Col md="6">{field('dressCodeWomen', 'Vestimenta para mujeres', { type: 'textarea' })}</Col>
                    </Row>
                  </CardBody>
                </Card>
              </Col>
              <Col md="5">
                <Card>
                  <CardHeader><h5 className="title mb-0">Ubicación y enlace público</h5></CardHeader>
                  <CardBody>
                    {field('locationUrl', 'Enlace de ubicación', { type: 'url', maxLength: 2048 })}
                    <Row>
                      <Col sm="6">{field('latitude', 'Latitud', { type: 'number', min: -90, max: 90, step: 'any' })}</Col>
                      <Col sm="6">{field('longitude', 'Longitud', { type: 'number', min: -180, max: 180, step: 'any' })}</Col>
                    </Row>
                    {field('invitationLink', 'Enlace de invitación', { type: 'url', maxLength: 2048 })}
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </section>
          <section id="event-bot" aria-label="Bot y WhatsApp" hidden={section !== 'bot'}>
            <Row>
              <Col md="6">
                <Card>
                  <CardHeader className="d-flex justify-content-between align-items-baseline flex-wrap">
                    <h5 className="title mb-0 mr-3">Asistente virtual del evento</h5>
                    <Label check className="ml-4"><Input type="checkbox" checked={form.hasBot} onChange={event => change('hasBot', event.target.checked)} /> Evento con bot</Label>
                  </CardHeader>
                  <CardBody>{field('botTrainingInfo', 'Información para el bot', { type: 'textarea', rows: 4 })}</CardBody>
                </Card>
              </Col>
              <Col md="6">
                <Card>
                  <CardHeader>
                    <h5 className="title mb-0">Configuración de invitaciones por WhatsApp</h5>
                    <small className="text-muted">La selección se guarda con el evento.</small>
                  </CardHeader>
                  <CardBody>
                    <SendInvitations ref={invitationRef} eventId={id} headerTarget={sendActions} saving={saving}
                      onSent={() => setSendRevision(value => value + 1)} />
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </section>
        </fieldset>
      </Form>
      <section id="event-guests" aria-label="Invitaciones" hidden={section !== 'guests'}>
        {id ? <EventGuests key={id} eventId={id} sendRevision={sendRevision} onTotalChange={setGuestCount} /> :
          <Card><CardBody><p>Guarda el evento para comenzar a agregar invitaciones.</p></CardBody></Card>}
      </section>
    </>}
  </div>;
}
