import {Navigate,Route,Routes} from "react-router-dom";
import {ProtectedRoute} from "./auth/ProtectedRoute";
import {AppShell} from "./components/AppShell";
import {DashboardPage} from "./pages/DashboardPage";
import {LoginPage} from "./pages/LoginPage";
import {RegisterPage} from "./pages/RegisterPage";
import {FeaturePage} from "./pages/FeaturePage";
export default function App(){return <Routes>
 <Route path="/login" element={<LoginPage/>}/><Route path="/register" element={<RegisterPage/>}/>
 <Route element={<ProtectedRoute/>}><Route element={<AppShell/>}>
  <Route path="/" element={<DashboardPage/>}/>
  <Route path="/products" element={<FeaturePage title="My products" description="Register products and manage their Digital Product Passports."/>}/>
  <Route path="/documents" element={<FeaturePage title="Documents" description="Upload invoices and warranty documents, then review extracted details."/>}/>
  <Route path="/repairs" element={<FeaturePage title="Repair requests" description="Create repair requests and follow mandatory AI assessment progress."/>}/>
  <Route path="/quotations" element={<FeaturePage title="Quotations" description="Compare itemised provider quotations and review their terms."/>}/>
  <Route path="/lifecycle" element={<FeaturePage title="Lifecycle decisions" description="Compare repair, replacement, resale, refurbishment and recovery options."/>}/>
  <Route path="/assistant" element={<FeaturePage title="FixForward assistant" description="Ask questions using information authorised for your account."/>}/>
 </Route></Route><Route path="*" element={<Navigate to="/" replace/>}/>
</Routes>;}
