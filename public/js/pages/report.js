/**
 * Problem report form: zone, category, description, optional photo.
 * Pre-selects the zone from ?zone=ID and the category from ?category=...
 */
import { zones as zonesApi, problemReports } from '../services/api.js';
import { initPage } from '../components/layout.js';
import { el, queryParamInt } from '../utils/dom.js';
import { showFormError, clearFormErrors } from '../components/formErrors.js';
import { badRequestError, MAX_PHOTO_BYTES, PHOTO_TYPES } from '../utils/validation.js';

const form = document.getElementById('report-form');
const zoneSelect = document.getElementById('zoneId');
const success = document.getElementById('report-success');

async function fillZones() {
  const { zones } = await zonesApi.list();
  const preselected = queryParamInt('zone');
  zones.forEach((zone) => {
    zoneSelect.append(el('option', { value: zone.id, selected: zone.id === preselected }, zone.isAccessible ? `♿ ${zone.name}` : zone.name));
  });
  const category = new URLSearchParams(location.search).get('category');
  if (category) form.elements.category.value = category;
}

/** Check the photo in the browser first, for faster feedback (the server checks again). */
function checkPhoto(file) {
  if (!file || file.size === 0) return null;
  if (!PHOTO_TYPES.includes(file.type)) return badRequestError('INVALID_FILE_TYPE');
  if (file.size > MAX_PHOTO_BYTES) return badRequestError('FILE_TOO_LARGE');
  return null;
}

async function handleSubmit(event) {
  event.preventDefault();
  clearFormErrors(form);
  const photo = form.elements.photo.files[0];
  const photoError = checkPhoto(photo);
  if (photoError) {
    showFormError(form, photoError);
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await problemReports.create({
      zoneId: form.elements.zoneId.value,
      category: form.elements.category.value,
      description: form.elements.description.value,
      photo: photo?.size ? photo : null,
    });
    form.reset();
    form.hidden = true;
    success.hidden = false;
    success.focus();
  } catch (err) {
    showFormError(form, err);
  } finally {
    button.disabled = false;
  }
}

async function main() {
  // Reporting requires an account (guests are redirected to login and back).
  await initPage({ requireLogin: true });
  await fillZones();
  form.addEventListener('submit', handleSubmit);
  document.getElementById('report-another').addEventListener('click', () => {
    success.hidden = true;
    form.hidden = false;
    form.elements.zoneId.focus();
  });
}

main();
