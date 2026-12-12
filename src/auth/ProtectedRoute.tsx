import {Navigate,Outlet,useLocation} from "react-router-dom";
import {useAuth,type PortalRole} from "./AuthContext";
export function ProtectedRoute({roles}:{roles?:PortalRole[]}={}){const {token,role}=useAuth();const location=useLocation();if(!token)return <Navigate to="/login" replace state={{from:location.pathname}}/>;if(roles&&(!role||!roles.includes(role))){const home=role==="PROVIDER"?"/provider":role==="ADMIN"?"/admin":"/";return <Navigate to={home} replace/>;}return <Outlet/>;}
