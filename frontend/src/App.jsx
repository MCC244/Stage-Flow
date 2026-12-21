import { Fragment, useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './lib/api.js';
import { SessionContext } from './lib/session.js';
import Shell from './components/Shell.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/dashboard/Dashboard.jsx';
import Stages from './pages/Stages.jsx';
import StageDetail from './pages/stage/StageDetail.jsx';
import Accounts from './pages/Accounts.jsx';
import Companies from './pages/Companies.jsx';

export default function App() {
  const [me, setMe] = useState(undefined); // undefined: checking the session, null: signed out
  const refresh = useCallback(() => api.get('/me').then(setMe, () => setMe(null)), []);

  useEffect(() => {
    refresh();
    const onUnauthorized = () => setMe(null);
    window.addEventListener('stageflow:unauthorized', onUnauthorized);
    return () => window.removeEventListener('stageflow:unauthorized', onUnauthorized);
  }, [refresh]);

  if (me === undefined)
    return (
      <div className="boot" role="status">
        <span className="brand-mark" aria-hidden="true" />
        <span className="sr-only">Ouverture de StageFlow</span>
      </div>
    );
  if (me === null) return <Login onSignedIn={refresh} />;

  return (
    <SessionContext.Provider value={me}>
      <Shell me={me} onSignedOut={() => setMe(null)}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/stages" element={<Stages />} />
          <Route path="/stages/:id" element={<StageDetail />} />
          {me.role === 'ADMIN' && (
            <>
              <Route path="/etudiants" element={<ByQuery><Accounts role="ETUDIANT" /></ByQuery>} />
              <Route path="/enseignants" element={<ByQuery><Accounts role="ENSEIGNANT" /></ByQuery>} />
              <Route path="/entreprises" element={<ByQuery><Companies /></ByQuery>} />
            </>
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </SessionContext.Provider>
  );
}

/** Remounts a list page when its ?q= search changes (e.g. from the command palette), resetting its filters. */
function ByQuery({ children }) {
  const { search } = useLocation();
  return <Fragment key={new URLSearchParams(search).get('q') ?? ''}>{children}</Fragment>;
}
