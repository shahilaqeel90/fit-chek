import Icon from './Icon.jsx';

export function PageTitle({ eyebrow, title, description, action }) {
  return (
    <div className="page-title-row">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action && <div className="page-title-action">{action}</div>}
    </div>
  );
}

export function MetricCard({ label, value, unit, icon, tone = 'green', detail }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon metric-icon-${tone}`}><Icon name={icon} size={19} /></div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">
        {value ?? '—'}{value != null && unit && <span>{unit}</span>}
      </div>
      {detail && <div className="metric-detail">{detail}</div>}
    </article>
  );
}

export function Panel({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel-heading">
          <div>
            {title && <h2 className="panel-title">{title}</h2>}
            {subtitle && <div className="panel-subtitle">{subtitle}</div>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function RequestState({ loading, error, onRetry, children, empty = false, emptyMessage }) {
  if (loading) {
    return (
      <div className="request-state" role="status">
        <div className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
        <span>Loading your data…</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="request-error" role="alert">
        <div><strong>Couldn’t load this data</strong><p>{error}</p></div>
        <button className="btn btn-sm btn-outline-secondary" onClick={onRetry} type="button">Try again</button>
      </div>
    );
  }
  if (empty) {
    return <EmptyState message={emptyMessage || 'Your records will appear here once they are added.'} />;
  }
  return children;
}

export function EmptyState({ message = 'Nothing here yet.' }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon"><Icon name="activity" size={22} /></span>
      <p>{message}</p>
    </div>
  );
}

export function InlineMessage({ message, type = 'danger' }) {
  if (!message) return null;
  return <div className={`alert alert-${type} py-2 mb-3`} role="alert">{message}</div>;
}

export function FormField({ label, name, type = 'text', value, onChange, required, min, max, step, placeholder, options, autoComplete }) {
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={name}>{label}{required && <span className="required-mark"> *</span>}</label>
      {options ? (
        <select className="form-select" id={name} name={name} value={value} onChange={onChange} required={required}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : (
        <input
          className="form-control"
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          required={required}
          min={min}
          max={max}
          step={step}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
      )}
    </div>
  );
}

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div className={`fit-toast fit-toast-${toast.type}`} role="status">
      <Icon name={toast.type === 'success' ? 'check' : 'activity'} size={18} />
      <span>{toast.message}</span>
      <button type="button" aria-label="Dismiss notification" onClick={onClose}><Icon name="close" size={16} /></button>
    </div>
  );
}
