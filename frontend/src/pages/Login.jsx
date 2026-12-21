import { useState } from 'react';
import { ArrowRight, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { login } from '../lib/api.js';
import { useAction } from '../lib/hooks.js';
import { ErrorNote } from '../components/feedback.jsx';

const DEMO = [
  { label: 'Administration', icon: ShieldCheck, email: 'admin@stageflow.local', password: 'AdminDemo2026!' },
  { label: 'Enseignant', icon: Users, email: 'enseignant@stageflow.local', password: 'EnseignantDemo2026!' },
  { label: 'Étudiant', icon: GraduationCap, email: 'etudiant@stageflow.local', password: 'EtudiantDemo2026!' },
];

const MILESTONES = [
  { at: 20, label: 'Analyse', state: 'done' },
  { at: 45, label: 'Conception', state: 'done' },
  { at: 70, label: 'Réalisation', state: 'wait' },
  { at: 100, label: 'Soutenance' },
];

export default function Login({ onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, run } = useAction();

  const submit = async (e) => {
    e.preventDefault();
    if (await run(() => login(email, password))) onSignedIn();
  };

  return (
    <div className="login-page">
      <section className="login-story" aria-hidden="true">
        <p className="login-brand">StageFlow</p>
        <p className="login-lede">Du sujet à la soutenance, chaque étape du stage validée au même endroit.</p>
        <div className="login-rail is-animated">
          {MILESTONES.map((m, i) => (
            <span key={m.label} style={{ left: `${m.at}%`, '--i': i }} className={m.state}>
              {m.label}
            </span>
          ))}
        </div>
        <ul className="login-points">
          <li>Étapes déclarées par l’étudiant, validées par l’encadrant</li>
          <li>Réunions, observations et livrables dans un seul dossier</li>
          <li>Vue d’ensemble et calendrier pour le service des stages</li>
        </ul>
      </section>
      <section className="login-panel">
        <form className="login-form" onSubmit={submit}>
          <h1>Connexion</h1>
          <p className="muted">Étudiants, enseignants et administration utilisent le même compte institutionnel.</p>
          <div className="field">
            <label htmlFor="email">Adresse e-mail</label>
            <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Mot de passe</label>
            <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <ErrorNote error={error} />
          <button className="btn btn-primary btn-block btn-large" disabled={busy}>
            {busy ? 'Connexion…' : 'Se connecter'}
            {!busy && <ArrowRight size={18} aria-hidden="true" />}
          </button>

          <div className="demo">
            <p className="demo-title">Comptes de démonstration</p>
            <p className="muted small">Profil « demo » uniquement. Choisissez un rôle pour remplir le formulaire.</p>
            <div className="demo-list">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  className={`demo-btn${email === d.email ? ' active' : ''}`}
                  onClick={() => {
                    setEmail(d.email);
                    setPassword(d.password);
                  }}
                >
                  <d.icon size={18} aria-hidden="true" />
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <p className="muted small login-alt">
            <a href="/login">Utiliser la version serveur (Thymeleaf)</a>
          </p>
        </form>
      </section>
    </div>
  );
}
