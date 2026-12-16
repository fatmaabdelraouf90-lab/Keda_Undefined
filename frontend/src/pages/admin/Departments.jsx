import { useEffect, useState } from 'react';
import AdminModal from '../../components/admin-core/AdminModal';
import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getErrorMessage,
} from '../../services/admin-core.service';

const emptyForm = { name: '', description: '', icon: '' };

function Departments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState(''); // e.g. "This department still has doctors"

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  function loadDepartments() {
    setLoading(true);
    setError('');
    getDepartments()
      .then((data) => setDepartments(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  // show a success message for a few seconds
  function showMessage(text) {
    setActionError('');
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
  }

  function openAdd() {
    setActionError('');
    setEditingId(null);
    setForm(emptyForm);
    setNameError('');
    setShowForm(true);
  }

  function openEdit(dep) {
    setActionError('');
    setEditingId(dep.id);
    setForm({ name: dep.name, description: dep.description || '', icon: dep.icon || '' });
    setNameError('');
    setShowForm(true);
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (form.name.trim() === '') {
      setNameError('Please enter the department name');
      return;
    }

    setSaving(true);
    try {
      const data = {
        name: form.name.trim(),
        description: form.description.trim(),
        icon: form.icon.trim(),
      };
      if (editingId) {
        await updateDepartment(editingId, data);
        showMessage('Department updated');
      } else {
        await createDepartment(data);
        showMessage('Department added');
      }
      setShowForm(false);
      loadDepartments();
    } catch (err) {
      setNameError(getErrorMessage(err));
    }
    setSaving(false);
  }

  async function handleDelete() {
    try {
      await deleteDepartment(deleteTarget.id);
      showMessage('Department deleted');
      loadDepartments();
    } catch (err) {
      // the backend refuses to delete a department that still has doctors
      setMessage('');
      setActionError(getErrorMessage(err));
    }
    setDeleteTarget(null);
  }

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Departments</h1>
        <button onClick={openAdd} className="rounded bg-teal-700 px-4 py-2 text-white">
          Add department
        </button>
      </div>

      {message && <p className="mb-3 rounded bg-teal-50 p-2 text-sm text-teal-800">{message}</p>}

      {actionError && (
        <div className="mb-3 flex items-start justify-between gap-3 rounded bg-red-50 p-2 text-sm text-red-700">
          <p>{actionError}</p>
          <button onClick={() => setActionError('')} className="text-red-700" aria-label="Dismiss error">
            ✕
          </button>
        </div>
      )}

      {loading && <p className="text-gray-500">Loading...</p>}

      {error && (
        <div>
          <p className="mb-3 text-red-600">{error}</p>
          <button onClick={loadDepartments} className="rounded border px-4 py-2">
            Try again
          </button>
        </div>
      )}

      {!loading && !error && departments.length === 0 && (
        <p className="text-gray-500">No departments yet. Add the first one.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((dep) => (
          <div key={dep.id} className="rounded-lg border bg-white p-4">
            <h2 className="font-medium">{dep.name}</h2>
            <p className="text-xs text-gray-500">{dep.doctorsCount || 0} doctors</p>
            <p className="my-3 text-sm text-gray-600">{dep.description || 'No description'}</p>
            <button onClick={() => openEdit(dep)} className="mr-2 rounded border px-3 py-1 text-sm">
              Edit
            </button>
            <button onClick={() => setDeleteTarget(dep)} className="rounded px-3 py-1 text-sm text-red-600">
              Delete
            </button>
          </div>
        ))}
      </div>

      {showForm && (
        <AdminModal title={editingId ? 'Edit department' : 'Add department'} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit}>
            <label className="mb-1 block text-sm">Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className="mb-1 w-full rounded border p-2"
            />
            {nameError && <p className="mb-2 text-sm text-red-600">{nameError}</p>}

            <label className="mb-1 mt-3 block text-sm">Description</label>
            <textarea
              name="description"
              rows="3"
              value={form.description}
              onChange={handleChange}
              className="mb-3 w-full rounded border p-2"
            />

            <label className="mb-1 block text-sm">Icon (optional)</label>
            <input
              name="icon"
              value={form.icon}
              onChange={handleChange}
              className="mb-4 w-full rounded border p-2"
            />

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded border px-4 py-2">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded bg-teal-700 px-4 py-2 text-white">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleteTarget && (
        <AdminModal title="Delete department" onClose={() => setDeleteTarget(null)}>
          <p className="mb-2 text-sm">Are you sure you want to delete {deleteTarget.name}?</p>
          {deleteTarget.doctorsCount > 0 && (
            <p className="mb-4 text-sm text-red-600">
              This department has {deleteTarget.doctorsCount} doctor(s). Move them to another department first.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleteTarget(null)} className="rounded border px-4 py-2">
              Cancel
            </button>
            <button onClick={handleDelete} className="rounded bg-red-600 px-4 py-2 text-white">
              Delete
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

export default Departments;
