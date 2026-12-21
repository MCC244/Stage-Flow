import { Briefcase } from 'lucide-react';
import { api } from '../../lib/api.js';
import { isOpen } from '../../lib/format.js';
import { useLoad } from '../../lib/hooks.js';
import { useMe } from '../../lib/session.js';
import { Empty, ErrorNote, PageSkeleton } from '../../components/feedback.jsx';
import StageDetail from '../stage/StageDetail.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import TeacherDashboard from './TeacherDashboard.jsx';

/** The home page depends on the role: overview (admin), to-do (teacher), own stage (student). */
export default function Dashboard() {
  const me = useMe();
  if (me.role === 'ADMIN') return <AdminDashboard />;
  if (me.role === 'ENSEIGNANT') return <TeacherDashboard me={me} />;
  return <StudentHome />;
}

function StudentHome() {
  const { data, error, loading } = useLoad(() => api.get('/stages'));
  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorNote error={error} />;
  const current = data.find(isOpen) ?? data[0];
  if (!current)
    return (
      <Empty icon={Briefcase} title="Aucun stage enregistré">
        Votre stage apparaîtra ici dès que le service des stages l’aura créé.
      </Empty>
    );
  return <StageDetail id={current.id} home />;
}
