import {createContext,useContext,useMemo,useState,type ReactNode} from "react";
import {identityApi,type CustomerProfile} from "../api/client";
export type PortalRole="CUSTOMER"|"PROVIDER"|"ADMIN";
interface AuthValue{token:string|null;profile:CustomerProfile|null;role:PortalRole|null;signIn(email:string,password:string):Promise<PortalRole>;signOut():void;}
const AuthContext=createContext<AuthValue|null>(null);
function normalizeRole(value:string):PortalRole|null{
 const role=value.toUpperCase().replace(/^ROLE_/,"");
 return role==="CUSTOMER"||role==="PROVIDER"||role==="ADMIN"?role:null;
}
export function AuthProvider({children}:{children:ReactNode}){
 const [token,setToken]=useState<string|null>(null); const [profile,setProfile]=useState<CustomerProfile|null>(null); const [role,setRole]=useState<PortalRole|null>(null);
 async function signIn(email:string,password:string){
  const result=await identityApi.login({email,password});const resolvedRole=normalizeRole(result.role);
  if(!resolvedRole)throw new Error("This account does not have a supported FixForward portal role.");
  setToken(result.accessToken);setRole(resolvedRole);setProfile({email:result.email,role:resolvedRole});
  if(resolvedRole==="CUSTOMER"){try{setProfile(await identityApi.profile(result.accessToken));}catch(error){setToken(null);setRole(null);setProfile(null);throw error;}}\n  return resolvedRole;
 }
 function signOut(){setToken(null);setProfile(null);setRole(null);}
 const value=useMemo(()=>({token,profile,role,signIn,signOut}),[token,profile,role]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error("useAuth must be used within AuthProvider");return value;}
