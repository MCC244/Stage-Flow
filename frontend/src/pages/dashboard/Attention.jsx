import { Link } from 'react-router-dom';

/** A list of things that need someone's attention: icon, title, detail line, link. */
export default function Attention({ items, empty }) {
  if (items.length === 0) return <p className="muted attention-empty">{empty}</p>;
  return (
    <ul className="attention">
      {items.map((item) => (
        <li key={item.key}>
          <span className={`attention-icon tone-${item.tone}`} aria-hidden="true">
            <item.icon size={16} />
          </span>
          <span className="attention-text">
            <Link to={item.to}>{item.title}</Link>
            <small className="muted">{item.detail}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}
