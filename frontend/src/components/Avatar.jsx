import { fullName, initials } from '../lib/format.js';

const TINTS = 6;

/** Initials on a soft tint chosen from the person's id, so a person keeps the same color everywhere. */
export default function Avatar({ person, size = 34 }) {
  const tint = person?.id ? person.id % TINTS : 0;
  return (
    <span
      className={`avatar av-${tint}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      title={fullName(person)}
      aria-hidden="true"
    >
      {initials(person)}
    </span>
  );
}

/** Avatar followed by the name and an optional secondary line. */
export function Person({ person, sub, size }) {
  return (
    <span className="person">
      <Avatar person={person} size={size} />
      <span className="person-text">
        <span className="person-name">{fullName(person)}</span>
        {sub && <small className="muted">{sub}</small>}
      </span>
    </span>
  );
}
