import { useEffect, useState } from 'react';
import AppLayout from './components/AppLayout.jsx';
import { Toast } from './components/Ui.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Activities from './pages/Activities.jsx';
import Exercises from './pages/Exercises.jsx';
import Water from './pages/Water.jsx';
import Sleep from './pages/Sleep.jsx';
import Goals from './pages/Goals.jsx';
import WeeklyProgress from './pages/WeeklyProgress.jsx';
import ActivityHistory from './pages/ActivityHistory.jsx';
import Profile from './pages/Profile.jsx';

const pageMap = {
  dashboard: Dashboard,
  activities: Activities,
  exercises: Exercises,
  water: Water,
  sleep: Sleep,
  goals: Goals,
  weekly: WeeklyProgress,
  history: ActivityHistory,
  profile: Profile,
};

function currentRoute() {
  return window.location.hash.replace(/^#\/?/, '') || 'dashboard';
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const [toast, setToast] = useState(null);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const updateRoute = () => setRoute(currentRoute());
    window.addEventListener('hashchange', updateRoute);
    return () => window.removeEventListener('hashchange', updateRoute);
  }, []);

  useEffect(() => {
    if (isAuthenticated && (route === 'login' || route === 'register')) {
      window.location.hash = '/dashboard';
    }
  }, [isAuthenticated, route]);

  function navigate(nextRoute) {
    window.location.hash = `/${nextRoute}`;
  }

  function notify(message, type = 'success') {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3600);
  }

  if (!isAuthenticated) {
    return (
      <>
        {route === 'register'
          ? <Register onLogin={() => navigate('login')} notify={notify} />
          : <Login onRegister={() => navigate('register')} notify={notify} />}
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  const Page = pageMap[route] || Dashboard;
  return (
    <AppLayout route={pageMap[route] ? route : 'dashboard'} onNavigate={navigate}>
      <Page notify={notify} />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </AppLayout>
  );
}
