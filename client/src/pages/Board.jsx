import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, PRIORITIES, STATUSES, TYPES } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import IssueCard from '../components/IssueCard.jsx';
import IssueModal from '../components/IssueModal.jsx';

export default function Board() {
  const { id } = useParams();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({ q: '', priority: '', type: '' });
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // null | {} for new | issue object for edit
  const [dragOver, setDragOver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Debounce the search box so we do not call the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, q: search })), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadStats = useCallback(() => {
    api(`/projects/${id}/stats`).then(setStats).catch(() => {});
  }, [id]);

  useEffect(() => {
    api(`/projects/${id}`).then((d) => setProject(d.project)).catch(() => setNotFound(true));
  }, [id]);

  useEffect(() => {
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    api(`/projects/${id}/issues?${params}`)
      .then((d) => setIssues(d.issues))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
    loadStats();
  }, [id, filters, loadStats, toast]);

  const onSaved = (issue, wasEdit, keepOpen) => {
    setIssues((list) => (wasEdit ? list.map((i) => (i._id === issue._id ? { ...i, ...issue } : i)) : [issue, ...list]));
    if (!keepOpen) {
      setModal(null);
      toast(wasEdit ? 'Issue updated' : 'Issue created', 'success');
    }
    loadStats();
  };

  const onDeleted = (issue) => {
    setIssues((list) => list.filter((i) => i._id !== issue._id));
    setModal(null);
    toast('Issue deleted', 'success');
    loadStats();
  };

  // Drag and drop: update the UI immediately, then confirm with the server (roll back on failure)
  const onDrop = async (e, status) => {
    e.preventDefault();
    setDragOver(null);
    const issueId = e.dataTransfer.getData('text/plain');
    const issue = issues.find((i) => i._id === issueId);
    if (!issue || issue.status === status) return;

    const previous = issues;
    setIssues((list) => list.map((i) => (i._id === issueId ? { ...i, status } : i)));
    try {
      await api(`/issues/${issueId}`, { method: 'PATCH', body: { status } });
      loadStats();
    } catch (err) {
      setIssues(previous);
      toast(err.message, 'error');
    }
  };

  const onDragStart = (e, issue) => {
    e.dataTransfer.setData('text/plain', issue._id);
    e.dataTransfer.effectAllowed = 'move';
  };

  if (notFound) {
    return (
      <main className="page">
        <div className="empty"><h3>Project not found</h3><p><Link to="/">Back to your projects</Link></p></div>
      </main>
    );
  }

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const hasFilters = filters.q || filters.priority || filters.type;

  return (
    <main className="page wide">
      <div className="board-head">
        <div>
          <Link to="/" className="crumb">Projects</Link>
          <h1 className="page-title"><span className="key">{project?.key}</span> {project?.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({})}>New issue</button>
      </div>

      {stats && (
        <section className="stats" aria-label="Project summary">
          <div><b>{stats.total}</b><span>Total issues</span></div>
          <div><b>{stats.open}</b><span>Still open</span></div>
          <div className={stats.overdue ? 'warn' : ''}><b>{stats.overdue}</b><span>Overdue</span></div>
          <div className="stats-bars">
            {PRIORITIES.map((p) => (
              <div key={p} className="bar-row">
                <span>{p}</span>
                <div className="bar"><i className={`p-${p}`} style={{ width: `${stats.total ? ((stats.byPriority[p] || 0) / stats.total) * 100 : 0}%` }} /></div>
                <em>{stats.byPriority[p] || 0}</em>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="filters">
        <input type="search" placeholder="Search by title" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search issues" />
        <select value={filters.priority} onChange={setFilter('priority')} aria-label="Filter by priority">
          <option value="">All priorities</option>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={filters.type} onChange={setFilter('type')} aria-label="Filter by type">
          <option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        {hasFilters && <button className="btn btn-ghost" onClick={() => { setSearch(''); setFilters({ q: '', priority: '', type: '' }); }}>Clear filters</button>}
      </div>

      {loading ? <p className="muted">Loading issues...</p> : (
        <div className="columns">
          {STATUSES.map((col) => {
            const list = issues.filter((i) => i.status === col.id);
            return (
              <section key={col.id}
                className={`column ${dragOver === col.id ? 'drag-over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(col.id); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => onDrop(e, col.id)}>
                <h3>{col.label} <span>{list.length}</span></h3>
                {list.map((i) => <IssueCard key={i._id} issue={i} onOpen={setModal} onDragStart={onDragStart} />)}
                {list.length === 0 && <p className="drop-hint">{hasFilters ? 'No matching issues' : 'Drop an issue here'}</p>}
              </section>
            );
          })}
        </div>
      )}

      {modal && <IssueModal projectId={id} issue={modal} onClose={() => setModal(null)} onSaved={onSaved} onDeleted={onDeleted} />}
    </main>
  );
}
