import React, { Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Layout from './components/Layout'
import PageLoader from './components/PageLoader'
import { ThemeProvider } from './context/ThemeContext'

const Home = React.lazy(() => import('./pages/Home'))
const MapView = React.lazy(() => import('./pages/MapView'))
const Events = React.lazy(() => import('./pages/Events'))
const EcoKnowledge = React.lazy(() => import('./pages/EcoKnowledge'))
const ApplyOrg = React.lazy(() => import('./pages/ApplyOrg'))
const EventDetail = React.lazy(() => import('./pages/EventDetail'))
const CreateEvent = React.lazy(() => import('./pages/CreateEvent'))
const Feed = React.lazy(() => import('./pages/Feed'))
const Profile = React.lazy(() => import('./pages/Profile'))
const OrgDashboard = React.lazy(() => import('./pages/OrgDashboard'))
const AdminPanel = React.lazy(() => import('./pages/AdminPanel'))
const Login = React.lazy(() => import('./pages/Login'))
const Register = React.lazy(() => import('./pages/Register'))
const EcoAssistant = React.lazy(() => import('./pages/EcoAssistant'))

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BrowserRouter>
          <Layout>
            <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/map" element={<MapView />} />
              <Route path="/events" element={<Events />} />
              <Route path="/eco-knowledge" element={<EcoKnowledge />} />
              <Route path="/eco-assistant" element={<EcoAssistant />} />
              <Route path="/apply-org" element={<ApplyOrg />} />
              <Route path="/events/:eventId" element={<EventDetail />} />
              <Route path="/create-event" element={<CreateEvent />} />
              <Route path="/feed" element={<Feed />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/org" element={<OrgDashboard />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  )
}
