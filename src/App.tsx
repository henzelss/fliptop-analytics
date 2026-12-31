import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Rankings } from './pages/Rankings';
import { RapperProfile } from './pages/RapperProfile';
import { Battles } from './pages/Battles';
import { Events } from './pages/Events';
import { Tournaments } from './pages/Tournaments';
import { HeadToHead } from './pages/HeadToHead';
import { HallOfFame } from './pages/HallOfFame';
import { SpoilerProvider } from './context/SpoilerContext';

export function App() {
  return (
    <SpoilerProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="rankings" element={<Rankings />} />
            <Route path="hall-of-fame" element={<HallOfFame />} />
            <Route path="rappers/:id" element={<RapperProfile />} />
            <Route path="battles" element={<Battles />} />
            <Route path="events" element={<Events />} />
            <Route path="tournaments" element={<Tournaments />} />
            <Route path="head-to-head" element={<HeadToHead />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SpoilerProvider>
  );
}

export default App;
