import { useState } from 'react';
import { api, PRIORITIES, STATUSES, TYPES } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Used for both creating a new issue and editing an existing one
export default function IssueModal({ projectId, issue, onClose, onSaved, onDeleted }) {
  const { user } = useAuth();
  const editing = !!issue?._id;
  const [form, setForm] = useState({
    title: issue?.title || '',
    description: issue?.description || '',
    assignee: issue?.assignee || '',
    status: issue?.status || 'todo',
    priority: issue?.priority || 'medium',
    type: issue?.type || 'task',
    labels: (issue?.labels || []).join(', '),
    dueDate: toDateInput(issue?.dueDate),
  });
  const [comments, setComments] = useState(issue?.comments || []);
  const [commentText, setCommentText] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    setBusy(true);
    const body = {
      ...form,
      labels: form.labels.split(',').map((l) => l.trim()).filter(Boolean),
      dueDate: form.dueDate || (editing ? '' : undefined),
    };
    try {
      const data = editing
        ? await api(`/issues/${issue._id}`, { method: 'PATCH', body })
        : await api(`/projects/${projectId}/issues`, { method: 'POST', body });
      onSaved(data.issue, editing);
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${issue.key}? This cannot be undone.`)) return;
    try {
      await api(`/issues/${issue._id}`, { method: 'DELETE' });
      onDeleted(issue);
    } catch (err) {
      setError(err.message);
    }
  };

  const addComment = async () => {
    if (!commentText.trim()) return;
    try {
      const data = await api(`/issues/${issue._id}/comments`, { method: 'POST', body: { text: commentText } });
      setComments(data.issue.comments);
      setCommentText('');
      onSaved({ ...issue, comments: data.issue.comments }, true, true);
    } catch (err) {
      setError(err.message);
    }
  };

  const removeComment = async (id) => {
    try {
      const data = await api(`/issues/${issue._id}/comments/${id}`, { method: 'DELETE' });
      setComments(data.issue.comments);
      onSaved({ ...issue, comments: data.issue.comments }, true, true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={editing ? 'Edit issue' : 'New issue'}>
        <div className="modal-head">
          <h2>{editing ? issue.key : 'New issue'}</h2>
          <button className="btn btn-ghost" onClick={onClose} aria-label="Close">Close</button>
        </div>

        <form onSubmit={save} noValidate>
          {error && <div className="alert">{error}</div>}
          <label>Title
            <input autoFocus value={form.title} onChange={set('title')} placeholder="What needs to be done?" />
            {fields.title && <span className="field-error">{fields.title}</span>}
          </label>
          <label>Description
            <textarea rows={4} value={form.description} onChange={set('description')} />
            {fields.description && <span className="field-error">{fields.description}</span>}
          </label>

          <div className="grid-3">
            <label>Type
              <select value={form.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            </label>
            <label>Priority
              <select value={form.priority} onChange={set('priority')}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select>
            </label>
            <label>Status
              <select value={form.status} onChange={set('status')}>
                {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
          </div>

          <div className="grid-2">
            <label>Labels
              <input value={form.labels} onChange={set('labels')} placeholder="backend, urgent" />
              <span className="hint">Comma separated, up to 5</span>
              {(fields.labels || fields['labels.0']) && <span className="field-error">{fields.labels || fields['labels.0']}</span>}
            </label>
            <label>Due date
              <input type="date" value={form.dueDate} onChange={set('dueDate')} />
              {fields.dueDate && <span className="field-error">{fields.dueDate}</span>}
            </label>
            <label>Assignee
            <input value={form.assignee} onChange={set('assignee')} maxLength={50} placeholder="Who is working on this?" />
            {fields.assignee && <span className="field-error">{fields.assignee}</span>}
          </label>
          </div>

          <div className="modal-actions">
            {editing && <button type="button" className="btn btn-ghost btn-danger" onClick={remove}>Delete issue</button>}
            <span style={{ flex: 1 }} />
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Create issue'}</button>
          </div>
        </form>

        {editing && (
          <section className="comments">
            <h3>Comments</h3>
            {comments.length === 0 && <p className="muted small">No comments yet.</p>}
            {comments.map((c) => (
              <div key={c._id} className="comment">
                <div><strong>{c.authorName}</strong>
                  <span className="muted small"> {new Date(c.createdAt).toLocaleString()}</span>
                  {c.author === user._id && (
                    <button className="link-btn" onClick={() => removeComment(c._id)}>Delete</button>
                  )}
                </div>
                <p>{c.text}</p>
              </div>
            ))}
            <div className="comment-form">
              <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addComment())} />
              <button type="button" className="btn" onClick={addComment}>Add comment</button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
