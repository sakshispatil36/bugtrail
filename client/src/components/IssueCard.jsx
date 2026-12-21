const isOverdue = (i) => i.dueDate && i.status !== 'done' && new Date(i.dueDate) < new Date();

export default function IssueCard({ issue, onOpen, onDragStart }) {
  return (
    <article
      className={`card p-${issue.priority}`}
      draggable
      onDragStart={(e) => onDragStart(e, issue)}
      onClick={() => onOpen(issue)}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(issue)}
    >
      <div className="card-top">
        <span className="issue-key">{issue.key}</span>
        <span className={`tag type-${issue.type}`}>{issue.type}</span>
      </div>
      <h4>{issue.title}</h4>
      <div className="card-bottom">
        <span className="priority">{issue.priority}</span>
        {issue.assignee && <span className="muted small">Assignee: {issue.assignee}</span>}
        {issue.dueDate && (
          <span className={isOverdue(issue) ? 'due overdue' : 'due'}>
            {isOverdue(issue) ? 'Overdue ' : 'Due '}
            {new Date(issue.dueDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
          </span>
        )}
        {issue.comments?.length > 0 && <span className="muted small">{issue.comments.length} comments</span>}
      </div>
      {issue.labels?.length > 0 && (
        <div className="labels">{issue.labels.map((l) => <span key={l} className="label">{l}</span>)}</div>
      )}
    </article>
  );
}
