import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Rankings } from './pages/Rankings';
import { RapperProfile } from './pages/RapperProfile';
import { Battles } from './pages/Battles';
import { Events } from './pages/Events';
import { Tournaments } from './pages/Tournaments';
import { HeadToHead } from './pages/HeadToHead';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="rankings" element={<Rankings />} />
          <Route path="rappers/:id" element={<RapperProfile />} />
          <Route path="battles" element={<Battles />} />
          <Route path="events" element={<Events />} />
          <Route path="tournaments" element={<Tournaments />} />
          <Route path="head-to-head" element={<HeadToHead />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
