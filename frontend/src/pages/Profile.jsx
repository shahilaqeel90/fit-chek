import { useEffect, useState } from 'react';
import { FormField, InlineMessage, PageTitle, Panel, RequestState } from '../components/Ui.jsx';
import useApiData from '../hooks/useApiData.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import { deleteProfile, updateProfile } from '../services/fitnessService.js';

export default function Profile({ notify }) {
  const profile = useApiData('/profile');
  const { updateUser, logout } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', heightCm: '', weightKg: '' });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!profile.data) return;
    setValues({
      name: profile.data.name || profile.data.fullName || '',
      email: profile.data.email || '',
      heightCm: profile.data.heightCm ?? '',
      weightKg: profile.data.weightKg ?? '',
    });
  }, [profile.data]);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      heightCm: values.heightCm === '' ? null : Number(values.heightCm),
      weightKg: values.weightKg === '' ? null : Number(values.weightKg),
    };
    try {
      const response = await updateProfile(payload);
      const savedProfile = response.user || response;
      updateUser(savedProfile);
      notify('Profile saved.');
      await profile.reload();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (!window.confirm('Delete your FitTrack account and all its data? This cannot be undone.')) return;
    setDeleteError('');
    setDeleting(true);
    try {
      await deleteProfile();
      logout();
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError));
      setDeleting(false);
    }
  }

  return (
    <>
      <PageTitle eyebrow="YOUR DETAILS, YOUR ACCOUNT" title="My profile" description="Keep your account information up to date." />
      <div className="profile-layout">
        <div className="profile-intro">
          <div className="profile-avatar">{values.name.charAt(0).toUpperCase() || 'F'}</div>
          <h2>{values.name || 'Your profile'}</h2>
          <span>{values.email || 'Your account details'}</span>
          <div className="profile-private"><span className="status-dot" /> Only you can see your fitness records.</div>
        </div>
        <Panel title="Personal information" subtitle="These details belong to your FitTrack account">
          <RequestState loading={profile.loading} error={profile.error} onRetry={profile.reload}>
            <form onSubmit={handleSubmit}>
              <InlineMessage message={error} />
              <FormField label="Name" name="name" value={values.name} onChange={handleChange} min="2" max="80" required autoComplete="name" />
              <FormField label="Email address" name="email" type="email" value={values.email} onChange={handleChange} required autoComplete="email" />
              <div className="row">
                <div className="col-sm-6"><FormField label="Height (cm)" name="heightCm" type="number" value={values.heightCm} onChange={handleChange} min="1" max="300" step="0.1" /></div>
                <div className="col-sm-6"><FormField label="Weight (kg)" name="weightKg" type="number" value={values.weightKg} onChange={handleChange} min="1" max="700" step="0.1" /></div>
              </div>
              <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={saving || deleting}>{saving ? 'Saving…' : 'Save profile'}</button></div>
            </form>
          </RequestState>
        </Panel>
      </div>
      <Panel title="Delete account" subtitle="Permanently remove your account and all associated fitness records." className="mt-4">
        <InlineMessage message={deleteError} />
        <button type="button" className="btn btn-outline-danger" onClick={handleDeleteAccount} disabled={deleting}>
          {deleting ? 'Deleting account…' : 'Delete my account'}
        </button>
      </Panel>
    </>
  );
}
