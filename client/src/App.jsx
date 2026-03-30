import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Chat from './pages/Chat.jsx';
import CreatePet from './pages/CreatePet.jsx';
import CrossPathsFeed from './pages/CrossPathsFeed.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Matches from './pages/Matches.jsx';
import NearbyMap from './pages/NearbyMap.jsx';
import PetProfile from './pages/PetProfile.jsx';
import Profile from './pages/Profile.jsx';
import Register from './pages/Register.jsx';
import Settings from './pages/Settings.jsx';
import SwipeDiscovery from './pages/SwipeDiscovery.jsx';

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/cross-paths" element={<CrossPathsFeed />} />
          <Route path="/discover" element={<SwipeDiscovery />} />
          <Route path="/map" element={<NearbyMap />} />
          <Route path="/create-pet" element={<CreatePet />} />
          <Route path="/pet/:petId" element={<PetProfile />} />
          <Route path="/pets/:petId" element={<PetProfile />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/chat/:matchId" element={<Chat />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
