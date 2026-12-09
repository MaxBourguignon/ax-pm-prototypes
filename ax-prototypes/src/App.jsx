import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState } from 'react'
import './App.css'
import AppLayout from './layout/Layout/AppLayout'
import Home from './pages/HomePage'
import ContactsPage from './pages/ContactsPage'
import ContactRecord from './features/Contacts/ContactRecord'
import Acquisition from './features/Contacts/Acquisition'
import AppLayoutSidebar from './layout/Layout/AppLayout_bis'
import ConsentsPage from './features/Consents/ConsentsPage'
import ConsentsV3 from './features/Consents/ConsentsV3'
import PerformancesPage from './features/Performances/PerformancePage'
import PerformanceV3 from './features/Performances/PerformanceV3'
import ListsV3 from './features/Lists/ListsV3'
import ArenaForm from './features/Arenaform/Arenaform'
import LoyaltySettings from './features/Loyalty/LoyaltySettings'
import LoyaltyDashboard from './features/Loyalty/LoyaltyDashboard'
import LoyaltyRewards from './features/Loyalty/LoyaltyRewards'
import SmsManagement from './features/Sms/SmsManagement'
import EntityMerge from './features/Admin/EntityMerge'
import InsightCards from './features/InsightCards/InsightCards'
import InsightsAll from './features/InsightCards/all/InsightsAll'
import AdminHome from './features/Admin/AdminHome'
import Overview from './features/Overview/Overview'
import UseCasesAdmin from './features/Admin/UseCasesAdmin'
import ContactFields from './features/Admin/ContactFields'
import UseCaseEditor from './features/Admin/UseCaseEditor'
import ArenaPulseStudio from './features/ArenaPulse/ArenaPulseStudio'
import ConnectImport from './features/Connect/ConnectImport'
import DestinationsCatalogue from './features/Destinations/DestinationsCatalogue'
import DestinationDetail from './features/Destinations/DestinationDetail'

function App() {

    const [selectedContact, setSelectedContact] = useState(null);

    return (
        <BrowserRouter>
            <Routes>
                {/* <Route path="/" element={<AppLayout />}> */}
                <Route path="/" element={<AppLayoutSidebar />}>
                    <Route index element={<Navigate to="/home" replace />} />
                    <Route path="/home" element={<Home />} />
                    <Route path="/overview" element={<Overview />} />
                    <Route path="/contacts" element={<ContactsPage selectedContact = {selectedContact} setSelectedContact = {setSelectedContact} />} />
                    <Route path="/contacts/:id" element={<ContactRecord selectedContact = {selectedContact} />} />
                    <Route path="/acquisition" element={<Acquisition />} />
                    {/* <Route path="/consents" element={<ConsentsPage />} /> */}
                    <Route path="/consents-v3" element={<ConsentsV3 />} />
                    {/* <Route path="/performances" element={<PerformancesPage />} /> */}
                    <Route path="/performances-v3" element={<PerformanceV3 />} />
                    <Route path="/lists-v3" element={<ListsV3 />} />
                    <Route path="/arenaform" element={<ArenaForm />} />
                    <Route path="/loyalty/settings"  element={<LoyaltySettings />} />
                    <Route path="/loyalty/dashboard" element={<LoyaltyDashboard />} />
                    <Route path="/loyalty/rewards"   element={<LoyaltyRewards />} />
                    <Route path="/connect" element={<ConnectImport />} />
                    <Route path="/destinations" element={<DestinationsCatalogue />} />
                    <Route path="/destinations/:id" element={<DestinationDetail />} />
                    <Route path="/sms" element={<SmsManagement />} />
                    <Route path="/admin" element={<AdminHome />} />
                    <Route path="/admin/entity-merge" element={<EntityMerge />} />
                    <Route path="/admin/b2c" element={<Navigate to="/admin/b2c/contact-fields" replace />} />
                    <Route path="/admin/b2c/contact-fields" element={<ContactFields />} />
                    <Route path="/admin/use-cases" element={<UseCasesAdmin />} />
                    <Route path="/admin/use-cases/new" element={<UseCaseEditor />} />
                    <Route path="/admin/use-cases/edit" element={<UseCaseEditor />} />
                    <Route path="/insights" element={<InsightCards />} />
                    <Route path="/insights/all-batches" element={<InsightsAll />} />
                    <Route path="/arenapulse-studio" element={<ArenaPulseStudio />} />
                </Route>
            </Routes>
        </BrowserRouter>
    )
}

export default App
