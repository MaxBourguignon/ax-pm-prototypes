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
// Hand-over batch ("passation") — B2B management, patronage, structures, login
import SalesDashboard from './features/SalesDashboard/SalesDashboard'
import ProspectionAgenda from './features/ProspectionAgenda/ProspectionAgenda'
import EmailConnection from './features/EmailConnection/EmailConnection'
import Inventory from './features/Inventory/Inventory'
import Quotes from './features/Quotes/Quotes'
import MecenatProspection from './features/MecenatProspection/MecenatProspection'
import Trombinoscope from './features/Trombinoscope/Trombinoscope'
import FreeEvents from './features/FreeEvents/FreeEvents'
import DedupStructures from './features/DedupStructures/DedupStructures'
import Relations from './features/Relations/Relations'
import Login from './features/Login/Login'

function App() {

    const [selectedContact, setSelectedContact] = useState(null);

    return (
        <BrowserRouter>
            <Routes>
                {/* Login renders outside the app shell (no sidebar / top header) */}
                <Route path="/login" element={<Login />} />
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
                    <Route path="/sales-dashboard" element={<SalesDashboard />} />
                    <Route path="/prospection-agenda" element={<ProspectionAgenda />} />
                    <Route path="/email-connection" element={<EmailConnection />} />
                    <Route path="/inventory" element={<Inventory />} />
                    <Route path="/quotes" element={<Quotes />} />
                    <Route path="/patron-prospection" element={<MecenatProspection />} />
                    <Route path="/trombinoscope" element={<Trombinoscope />} />
                    <Route path="/free-events" element={<FreeEvents />} />
                    <Route path="/structure-duplicates" element={<DedupStructures />} />
                    <Route path="/relations" element={<Relations />} />
                </Route>
            </Routes>
        </BrowserRouter>
    )
}

export default App
