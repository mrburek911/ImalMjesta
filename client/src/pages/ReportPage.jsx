/**
 * Problem report form: zone, category, description, optional photo.
 * Pre-selects the zone from ?zone=ID and the category from ?category=...
 * Only reachable when logged in (wrapped in <RequireAuth> in App.jsx).
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { zones as zonesApi, problemReports } from '../services/api.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useFormat from '../hooks/useFormat.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx';

const FIELDS = ['zoneId', 'category', 'description', 'photo'];
const CATEGORY_GROUPS = [
  { label: 'report.accessibleGroup', values: ['accessible_misuse', 'accessible_blocked'] },
  { label: 'report.priceGroup', values: ['broken_meter', 'missing_sign', 'overcharging', 'unclear_pricing'] },
  { label: 'report.otherGroup', values: ['other'] },
];
const ALL_CATEGORIES = CATEGORY_GROUPS.flatMap((g) => g.values);

// Mirrors the server rules for instant feedback; the server checks again.
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function emptyForm(searchParams) {
  const category = searchParams.get('category');
  return {
    zoneId: /^[1-9]\d*$/.test(searchParams.get('zone') ?? '') ? searchParams.get('zone') : '',
    category: ALL_CATEGORIES.includes(category) ? category : ALL_CATEGORIES[0],
    description: '',
  };
}

export default function ReportPage() {
  const { t } = useI18n();
  const showToast = useToast();
  const { errorMessage } = useFormat();
  const [searchParams] = useSearchParams();
  const [zoneOptions, setZoneOptions] = useState([]);
  const [form, setForm] = useState(() => emptyForm(searchParams));
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const photoRef = useRef(null);
  const successRef = useRef(null);
  const zoneSelectRef = useRef(null);
  usePageTitle(t('report.title'));

  useEffect(() => {
    zonesApi
      .list()
      .then((result) => setZoneOptions(result.zones))
      .catch((err) => showToast(errorMessage(err), 'error'));
  }, [showToast, errorMessage]);

  // Focus the success message after sending, and the form after "send another".
  useEffect(() => {
    if (sent) successRef.current?.focus();
  }, [sent]);

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  /** Browser-side photo check: returns an error object or null. */
  function checkPhoto(file) {
    if (!file) return null;
    if (!PHOTO_TYPES.includes(file.type)) return { code: 'INVALID_FILE_TYPE' };
    if (file.size > MAX_PHOTO_BYTES) return { code: 'FILE_TOO_LARGE' };
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    const photo = photoRef.current?.files?.[0];
    const photoFile = photo && photo.size > 0 ? photo : null;
    const photoError = checkPhoto(photoFile);
    if (photoError) {
      setError(photoError);
      return;
    }

    setSubmitting(true);
    try {
      await problemReports.create({ ...form, photo: photoFile });
      setForm({ ...emptyForm(new URLSearchParams()), zoneId: '' });
      if (photoRef.current) photoRef.current.value = '';
      setSent(true);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function sendAnother() {
    setSent(false);
    // Wait for the form to be shown again before focusing it.
    requestAnimationFrame(() => zoneSelectRef.current?.focus());
  }

  return (
    <div className="container container--narrow">
      <div className="page-intro">
        <h1>{t('report.title')}</h1>
        <p>{t('report.intro')}</p>
      </div>

      {sent ? (
        <div ref={successRef} className="form-success" role="status" tabIndex={-1}>
          <p>{t('report.success')}</p>
          <button type="button" className="btn btn--secondary" onClick={sendAnother}>
            {t('report.another')}
          </button>
        </div>
      ) : (
        <form className="card" noValidate onSubmit={handleSubmit}>
          <FormErrorSummary error={error} fields={FIELDS} />

          <div className="field">
            <label htmlFor="zoneId">{t('report.zone')}</label>
            <select ref={zoneSelectRef} {...fieldProps('zoneId', error)} required value={form.zoneId} onChange={update}>
              <option value="">{t('report.chooseZone')}</option>
              {zoneOptions.map((zone) => (
                <option key={zone.id} value={String(zone.id)}>
                  {zone.isAccessible ? `♿ ${zone.name}` : zone.name}
                </option>
              ))}
            </select>
            <FieldError name="zoneId" error={error} />
          </div>

          <div className="field">
            <label htmlFor="category">{t('report.category')}</label>
            <select {...fieldProps('category', error)} required value={form.category} onChange={update}>
              {CATEGORY_GROUPS.map((group) => (
                <optgroup key={group.label} label={t(group.label)}>
                  {group.values.map((value) => (
                    <option key={value} value={value}>
                      {t(`category.${value}`)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <FieldError name="category" error={error} />
          </div>

          <div className="field">
            <label htmlFor="description">{t('report.description')}</label>
            <textarea
              {...fieldProps('description', error, 'description-hint')}
              minLength={5}
              maxLength={1000}
              required
              value={form.description}
              onChange={update}
            />
            <span id="description-hint" className="hint">
              {t('report.descriptionHint')}
            </span>
            <FieldError name="description" error={error} />
          </div>

          <div className="field">
            <label htmlFor="photo">{t('report.photo')}</label>
            <input
              ref={photoRef}
              {...fieldProps('photo', error, 'photo-hint')}
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
            <span id="photo-hint" className="hint">
              {t('report.photoHint')}
            </span>
          </div>

          <button type="submit" className="btn btn--block" disabled={submitting}>
            {t('report.submit')}
          </button>
        </form>
      )}
    </div>
  );
}
