/**
 * Admin / municipality panel:
 *  1. zones: add, edit, delete (click the map to fill in coordinates)
 *  2. problem reports: change status open / in progress / resolved
 *  3. monthly CSV export
 * The server enforces the admin role on every route; hiding this page for
 * other users is only for a friendlier experience.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import { zones as zonesApi, problemReports, admin } from '../services/api.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useFormat from '../hooks/useFormat.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { StatusBadge, TypeTag } from '../components/StatusBadge.jsx';
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx';
import { IUS_CENTER, TILE_URL, TILE_ATTRIBUTION, PICK_ICON } from '../components/mapConfig.js';

const ZONE_TYPES = ['free', 'paid', 'private'];
const PAYMENT_METHODS = ['cash', 'card', 'ticket_machine', 'sms', 'mobile_app'];
const PROBLEM_STATUSES = ['open', 'in_progress', 'resolved'];
const ZONE_FIELDS = ['name', 'lat', 'lng', 'type', 'pricePerHour', 'timeLimitMinutes', 'paymentMethods', 'isAccessible', 'hasRamp'];

const EMPTY_ZONE = {
  id: null,
  name: '',
  lat: '',
  lng: '',
  type: 'free',
  pricePerHour: '0',
  timeLimitMinutes: '',
  paymentMethods: [],
  isAccessible: false,
  hasRamp: false,
};

const currentMonth = () => new Date().toISOString().slice(0, 7);

// ---------------------------------------------------------------------------
// Admin map
// ---------------------------------------------------------------------------

/** Clicking the map fills in the coordinates (6 decimals ≈ 10 cm). */
function PickOnClick({ onPick }) {
  useMapEvents({
    click: (e) => onPick(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6)),
  });
  return null;
}

/** Centre the map on a zone when the admin starts editing it. */
function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.setView([target.lat, target.lng], 17);
  }, [target, map]);
  return null;
}

// ---------------------------------------------------------------------------
// Zone form
// ---------------------------------------------------------------------------

function ZoneForm({ form, setForm, error, saving, onSubmit, onCancel, titleRef }) {
  const { t } = useI18n();
  const isFree = form.type === 'free';

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => {
      const next = { ...f, [name]: type === 'checkbox' ? checked : value };
      // Free zones cannot have a price: lock it to 0.
      if (name === 'type' && value === 'free') next.pricePerHour = '0';
      return next;
    });
  };

  const togglePayment = (method, checked) =>
    setForm((f) => ({
      ...f,
      paymentMethods: checked
        ? PAYMENT_METHODS.filter((m) => m === method || f.paymentMethods.includes(m))
        : f.paymentMethods.filter((m) => m !== method),
    }));

  return (
    <form noValidate onSubmit={onSubmit}>
      <h3 ref={titleRef} tabIndex={-1}>
        {form.id ? `${t('admin.editZone')}: ${form.name}` : t('admin.addZone')}
      </h3>
      <FormErrorSummary error={error} fields={ZONE_FIELDS} />

      <div className="field">
        <label htmlFor="zone-name">{t('admin.name')}</label>
        <input {...fieldProps('name', error, undefined, 'zone-name')} type="text" maxLength={120} required value={form.name} onChange={update} />
        <FieldError name="name" error={error} id="zone-name" />
      </div>

      <div className="grid grid--2">
        <div className="field">
          <label htmlFor="zone-lat">{t('admin.lat')}</label>
          <input {...fieldProps('lat', error, undefined, 'zone-lat')} type="number" step="0.000001" min="-90" max="90" required value={form.lat} onChange={update} />
          <FieldError name="lat" error={error} id="zone-lat" />
        </div>
        <div className="field">
          <label htmlFor="zone-lng">{t('admin.lng')}</label>
          <input {...fieldProps('lng', error, undefined, 'zone-lng')} type="number" step="0.000001" min="-180" max="180" required value={form.lng} onChange={update} />
          <FieldError name="lng" error={error} id="zone-lng" />
        </div>
      </div>

      <div className="grid grid--2">
        <div className="field">
          <label htmlFor="zone-type">{t('admin.type')}</label>
          <select {...fieldProps('type', error, undefined, 'zone-type')} required value={form.type} onChange={update}>
            {ZONE_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`zoneType.${type}`)}
              </option>
            ))}
          </select>
          <FieldError name="type" error={error} id="zone-type" />
        </div>
        <div className="field">
          <label htmlFor="zone-price">{t('admin.pricePerHour')}</label>
          <input
            {...fieldProps('pricePerHour', error, undefined, 'zone-price')}
            type="number"
            step="0.05"
            min="0"
            disabled={isFree}
            value={isFree ? '0' : form.pricePerHour}
            onChange={update}
          />
          <FieldError name="pricePerHour" error={error} id="zone-price" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="zone-limit">{t('admin.timeLimit')}</label>
        <input {...fieldProps('timeLimitMinutes', error, undefined, 'zone-limit')} type="number" step="1" min="1" value={form.timeLimitMinutes} onChange={update} />
        <FieldError name="timeLimitMinutes" error={error} id="zone-limit" />
      </div>

      <fieldset className="field">
        <legend>{t('admin.paymentMethods')}</legend>
        {PAYMENT_METHODS.map((method) => (
          <label key={method} className="check">
            <input
              type="checkbox"
              name="paymentMethods"
              value={method}
              checked={form.paymentMethods.includes(method)}
              onChange={(e) => togglePayment(method, e.target.checked)}
            />{' '}
            <span>{t(`payment.${method}`)}</span>
          </label>
        ))}
      </fieldset>

      <label className="check field">
        <input type="checkbox" name="isAccessible" checked={form.isAccessible} onChange={update} /> <span aria-hidden="true">♿</span>{' '}
        <span>{t('admin.isAccessible')}</span>
      </label>
      <label className="check field">
        <input type="checkbox" name="hasRamp" checked={form.hasRamp} onChange={update} /> <span aria-hidden="true">⊘</span>{' '}
        <span>{t('admin.hasRamp')}</span>
      </label>

      <div className="button-row">
        <button type="submit" className="btn" disabled={saving}>
          {t('admin.save')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          {t('admin.cancel')}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AdminPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const showToast = useToast();
  const { formatPrice, formatDate, errorMessage } = useFormat();
  usePageTitle(t('admin.title'));

  const [zones, setZones] = useState([]);
  const [problems, setProblems] = useState([]);
  const [problemFilter, setProblemFilter] = useState('');
  const [form, setForm] = useState(EMPTY_ZONE);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [flyTarget, setFlyTarget] = useState(null);
  const [exportMonth, setExportMonth] = useState(currentMonth);
  const [exporting, setExporting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const formTitleRef = useRef(null);
  const exportMonthRef = useRef(null);

  const isAdmin = user?.role === 'admin';

  const loadZones = useCallback(async () => {
    setZones((await zonesApi.list()).zones);
  }, []);

  const loadProblems = useCallback(async () => {
    setProblems((await problemReports.list(problemFilter || undefined)).reports);
  }, [problemFilter]);

  useEffect(() => {
    if (isAdmin) loadZones().catch((err) => showToast(errorMessage(err), 'error'));
    // Deliberately limited dependencies: load once per admin session.
  }, [isAdmin, loadZones]);

  useEffect(() => {
    if (isAdmin) loadProblems().catch((err) => showToast(errorMessage(err), 'error'));
    // Deliberately limited dependencies: reload when the filter changes.
  }, [isAdmin, loadProblems]);

  if (!isAdmin) {
    return (
      <div className="container">
        <h1>{t('admin.title')}</h1>
        <p className="form-error">{t('admin.forbidden')}</p>
      </div>
    );
  }

  // ----- zones -------------------------------------------------------------
  function resetForm() {
    setForm(EMPTY_ZONE);
    setFormError(null);
  }

  function editZone(zone) {
    setFormError(null);
    setForm({
      id: zone.id,
      name: zone.name,
      lat: String(zone.lat),
      lng: String(zone.lng),
      type: zone.type,
      pricePerHour: String(zone.pricePerHour),
      timeLimitMinutes: zone.timeLimitMinutes ? String(zone.timeLimitMinutes) : '',
      paymentMethods: zone.paymentMethods,
      isAccessible: zone.isAccessible,
      hasRamp: zone.hasRamp,
    });
    setFlyTarget({ lat: zone.lat, lng: zone.lng });
    formTitleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formTitleRef.current?.focus({ preventScroll: true });
  }

  /** The JSON shape the API expects. */
  function zonePayload() {
    return {
      name: form.name,
      lat: form.lat,
      lng: form.lng,
      type: form.type,
      pricePerHour: form.type === 'free' ? 0 : form.pricePerHour,
      timeLimitMinutes: form.timeLimitMinutes || null,
      paymentMethods: form.paymentMethods,
      isAccessible: form.isAccessible,
      hasRamp: form.hasRamp,
    };
  }

  async function saveZone(event) {
    event.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (form.id) await zonesApi.update(form.id, zonePayload());
      else await zonesApi.create(zonePayload());
      showToast(t('admin.saved'), 'success');
      resetForm();
      await loadZones();
    } catch (err) {
      setFormError(err);
    } finally {
      setSaving(false);
    }
  }

  async function deleteZone(zone) {
    if (!window.confirm(t('admin.confirmDelete', { name: zone.name }))) return;
    try {
      await zonesApi.remove(zone.id);
      showToast(t('admin.deleted'), 'success');
      if (form.id === zone.id) resetForm();
      await Promise.all([loadZones(), loadProblems()]);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    }
  }

  // ----- problem reports ---------------------------------------------------
  async function changeProblemStatus(report, status) {
    setUpdatingId(report.id);
    try {
      await problemReports.updateStatus(report.id, status);
      showToast(t('admin.statusUpdated'), 'success');
      if (problemFilter) await loadProblems(); // it may no longer match the filter
      else setProblems((list) => list.map((p) => (p.id === report.id ? { ...p, status } : p)));
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  }

  // ----- CSV export --------------------------------------------------------
  async function downloadCsv(type) {
    if (!exportMonth) {
      exportMonthRef.current?.focus();
      return;
    }
    setExporting(true);
    try {
      const { blob, filename } = await admin.exportCsv(type, exportMonth);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setExporting(false);
    }
  }

  const pickPosition = (lat, lng) => setForm((f) => ({ ...f, lat, lng }));
  const pickLat = Number.parseFloat(form.lat);
  const pickLng = Number.parseFloat(form.lng);
  const hasPick = Number.isFinite(pickLat) && Number.isFinite(pickLng);

  return (
    <div className="container">
      <h1>{t('admin.title')}</h1>

      {/* Zones: form + map + table */}
      <section className="card" aria-labelledby="zones-title">
        <h2 id="zones-title">{t('admin.zones')}</h2>
        <div className="grid grid--2">
          <ZoneForm
            form={form}
            setForm={setForm}
            error={formError}
            saving={saving}
            onSubmit={saveZone}
            onCancel={resetForm}
            titleRef={formTitleRef}
          />
          <div>
            <p className="hint">{t('admin.pickOnMap')}</p>
            <div role="region" aria-label={t('map.mapLabel')}>
              <MapContainer center={IUS_CENTER} zoom={16} className="map map--small">
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
                <PickOnClick onPick={pickPosition} />
                <FlyTo target={flyTarget} />
                {zones.map((z) => (
                  <CircleMarker key={z.id} center={[z.lat, z.lng]} radius={6} className="admin-zone-dot">
                    <Tooltip>{z.name}</Tooltip>
                  </CircleMarker>
                ))}
                {hasPick && <Marker position={[pickLat, pickLng]} icon={PICK_ICON} keyboard={false} />}
              </MapContainer>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">{t('admin.zones')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('admin.name')}</th>
                <th scope="col">{t('admin.type')}</th>
                <th scope="col" className="num">
                  {t('panel.price')}
                </th>
                <th scope="col">{t('panel.status')}</th>
                <th scope="col">{t('admin.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id}>
                  <th scope="row">
                    {z.isAccessible && <span aria-hidden="true">♿ </span>}
                    {z.hasRamp && <span aria-hidden="true">⊘ </span>}
                    {z.name}
                  </th>
                  <td>
                    <TypeTag type={z.type} />
                  </td>
                  <td className="num">{formatPrice(z.pricePerHour)}</td>
                  <td>
                    <StatusBadge status={z.status} />
                  </td>
                  <td>
                    <div className="cell-actions">
                      <button
                        type="button"
                        className="btn btn--small btn--secondary"
                        aria-label={`${t('admin.edit')}: ${z.name}`}
                        onClick={() => editZone(z)}
                      >
                        {t('admin.edit')}
                      </button>
                      <button
                        type="button"
                        className="btn btn--small btn--danger"
                        aria-label={`${t('admin.delete')}: ${z.name}`}
                        onClick={() => deleteZone(z)}
                      >
                        {t('admin.delete')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Problem reports */}
      <section className="card" aria-labelledby="problems-title">
        <h2 id="problems-title">{t('admin.problems')}</h2>
        <div className="field filters__inline">
          <label htmlFor="problem-filter">{t('admin.filterStatus')}</label>
          <select id="problem-filter" value={problemFilter} onChange={(e) => setProblemFilter(e.target.value)}>
            <option value="">{t('admin.all')}</option>
            {PROBLEM_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`problemStatus.${s}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="table-wrap">
          <table id="problems-table">
            <caption className="visually-hidden">{t('admin.problems')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('admin.date')}</th>
                <th scope="col">{t('admin.zone')}</th>
                <th scope="col">{t('admin.category')}</th>
                <th scope="col">{t('admin.description')}</th>
                <th scope="col">{t('admin.photo')}</th>
                <th scope="col">{t('admin.reporter')}</th>
                <th scope="col">{t('admin.status')}</th>
              </tr>
            </thead>
            <tbody>
              {problems.length === 0 && (
                <tr>
                  <td colSpan={7} className="muted">
                    {t('admin.noProblems')}
                  </td>
                </tr>
              )}
              {problems.map((p) => (
                <tr key={p.id}>
                  <td>{formatDate(p.createdAt, true)}</td>
                  <td>
                    <Link to={`/zones/${p.zoneId}`}>{p.zoneName}</Link>
                  </td>
                  <td>{t(`category.${p.category}`)}</td>
                  {/* React escapes text, so user descriptions cannot inject HTML. */}
                  <td className="description-cell">{p.description}</td>
                  <td>
                    {p.photoUrl ? (
                      <a href={p.photoUrl} target="_blank" rel="noopener noreferrer">
                        {t('admin.viewPhoto')}
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    {p.reporterName}
                    <br />
                    <span className="muted">{p.reporterEmail}</span>
                  </td>
                  <td>
                    {/* Each select has its own (hidden) label, e.g. "Status: IUS Parking A". */}
                    <label htmlFor={`problem-status-${p.id}`} className="visually-hidden">
                      {`${t('admin.status')}: ${p.zoneName}`}
                    </label>
                    <select
                      id={`problem-status-${p.id}`}
                      value={p.status}
                      disabled={updatingId === p.id}
                      onChange={(e) => changeProblemStatus(p, e.target.value)}
                    >
                      {PROBLEM_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {t(`problemStatus.${s}`)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Monthly CSV export */}
      <section className="card" aria-labelledby="export-title">
        <h2 id="export-title">{t('admin.export')}</h2>
        <p className="muted">{t('admin.exportDesc')}</p>
        <div className="field filters__inline">
          <label htmlFor="export-month">{t('admin.month')}</label>
          <input
            ref={exportMonthRef}
            id="export-month"
            type="month"
            required
            value={exportMonth}
            onChange={(e) => setExportMonth(e.target.value)}
          />
        </div>
        <div className="button-row">
          <button type="button" className="btn" disabled={exporting} onClick={() => downloadCsv('problems')}>
            {t('admin.exportProblems')}
          </button>
          <button type="button" className="btn btn--secondary" disabled={exporting} onClick={() => downloadCsv('zones')}>
            {t('admin.exportZones')}
          </button>
        </div>
      </section>
    </div>
  );
}
