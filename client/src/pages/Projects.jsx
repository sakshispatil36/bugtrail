import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';

export default function Projects() {
  const toast = useToast();
  const [projects, setProjects] = useState(null);
  const [form, setForm] = useState({ name: '', key: '', description: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');

  const load = () =>
    api('/projects').then((d) => setProjects(d.projects)).catch((e) => toast(e.message, 'error'));

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    try {
      await api('/projects', { method: 'POST', body: form });
      setForm({ name: '', key: '', description: '' });
      toast('Project created', 'success');
      load();
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}" and all ${p.totalIssues} of its issues? This cannot be undone.`)) return;
    try {
      await api(`/projects/${p._id}`, { method: 'DELETE' });
      toast('Project deleted', 'success');
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <main className="page">
      <h1 className="page-title">Your projects</h1>
      <div className="projects-layout">
        <div>
          {projects === null && <p className="muted">Loading projects...</p>}
          {projects?.length === 0 && (
            <div className="empty">
              <h3>No projects yet</h3>
              <p>Create your first project using the form. Pick a short key such as WEB; issues will be numbered WEB-1, WEB-2 and so on.</p>
            </div>
          )}
          <ul className="project-list">
            {projects?.map((p) => {
              const pct = p.totalIssues ? Math.round((p.doneIssues / p.totalIssues) * 100) : 0;
              return (
                <li key={p._id} className="project-row">
                  <Link to={`/projects/${p._id}`} className="project-main">
                    <span className="key">{p.key}</span>
                    <span>
                      <strong>{p.name}</strong>
                      <small>{p.description || 'No description'}</small>
                    </span>
                  </Link>
                  <div className="progress" title={`${p.doneIssues} of ${p.totalIssues} done`}>
                    <div style={{ width: `${pct}%` }} />
                  </div>
                  <span className="muted small">{p.doneIssues}/{p.totalIssues} done</span>
                  <button className="btn btn-ghost btn-danger" onClick={() => remove(p)}>Delete</button>
                </li>
              );
            })}
          </ul>
        </div>

        <form className="panel" onSubmit={create} noValidate>
          <h2>New project</h2>
          {error && <div className="alert">{error}</div>}
          <label>Name
            <input value={form.name} onChange={set('name')} placeholder="Cloud Platform" />
            {fields.name && <span className="field-error">{fields.name}</span>}
          </label>
          <label>Key
            <input value={form.key} onChange={set('key')} placeholder="CLD" maxLength={5} />
            {fields.key && <span className="field-error">{fields.key}</span>}
          </label>
          <label>Description
            <textarea rows={3} value={form.description} onChange={set('description')} />
            {fields.description && <span className="field-error">{fields.description}</span>}
          </label>
          <button className="btn btn-primary">Create project</button>
        </form>
      </div>
    </main>
  );
}
