import {createContext,useContext,useMemo,useState,type ReactNode} from "react";
import {identityApi,type CustomerProfile} from "../api/client";
interface AuthValue{token:string|null;profile:CustomerProfile|null;signIn(email:string,password:string):Promise<void>;signOut():void;}
const AuthContext=createContext<AuthValue|null>(null);
export function AuthProvider({children}:{children:ReactNode}){
 const [token,setToken]=useState<string|null>(null); const [profile,setProfile]=useState<CustomerProfile|null>(null);
 async function signIn(email:string,password:string){const result=await identityApi.login({email,password});if(result.role!=="CUSTOMER"&&result.role!=="ROLE_CUSTOMER")throw new Error("This portal is for customer accounts.");setToken(result.accessToken);try{setProfile(await identityApi.profile(result.accessToken));}catch(error){setToken(null);throw error;}}
 function signOut(){setToken(null);setProfile(null);}
 const value=useMemo(()=>({token,profile,signIn,signOut}),[token,profile]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error("useAuth must be used within AuthProvider");return value;}
