import {afterEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {AdminProvidersPage,ComplaintsPage,ProviderQuotationsPage,ProviderRequestsPage} from "./ProviderPages";
vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"test-token",profile:{email:"provider@example.com",role:"PROVIDER"},role:"PROVIDER"})}));
afterEach(()=>{cleanup();vi.restoreAllMocks();});
const provider={id:"provider-1",businessName:"Repair Hub",ownerName:"Provider Owner",email:"provider@example.com",phone:"+919876543210",description:"",addressLine:"1 Main Road",city:"Hyderabad",state:"Telangana",postalCode:"500001",verificationStatus:"PENDING",active:true};
describe("R9 provider and admin workflows",()=>{
 it("does not fabricate an incoming repair-request inbox without a provider API",()=>{render(<ProviderRequestsPage/>);expect(screen.getByText(/Awaiting an authoritative provider inbox API/i)).toBeInTheDocument();expect(screen.getByText(/do not expose a provider-scoped incoming-request list/i)).toBeInTheDocument();});
 it("clearly marks complaints and disputes as blocked by a missing backend contract",()=>{render(<MemoryRouter><ComplaintsPage/></MemoryRouter>);expect(screen.getByText(/Backend contract required/i)).toBeInTheDocument();});
 it("submits itemised provider quotations without trusting client-supplied identities",async()=>{
  const fetchMock=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({id:"quote-1",status:"SUBMITTED"}),{status:201,headers:{"Content-Type":"application/json"}}));
  render(<ProviderQuotationsPage/>);
  fireEvent.change(screen.getByLabelText("Repair request ID"),{target:{value:"request-1"}});
  fireEvent.change(screen.getByLabelText("Parts description"),{target:{value:"Pump"}});
  fireEvent.click(screen.getByRole("button",{name:"Submit quotation"}));
  await screen.findByText(/Quotation submitted and confirmed/i);
  const [,init]=fetchMock.mock.calls[0];const body=JSON.parse(String(init?.body));
  expect(body.repairRequestId).toBe("request-1");expect(body.items).toHaveLength(2);expect(body.providerId).toBeUndefined();expect(body.customerId).toBeUndefined();
 });
 it("loads provider profiles and calls the admin verification endpoint",async()=>{
  const fetchMock=vi.spyOn(globalThis,"fetch").mockImplementation(async(input,init)=>{
   const url=String(input);
   if(url.endsWith("/api/providers"))return new Response(JSON.stringify([provider]),{status:200,headers:{"Content-Type":"application/json"}});
   if(url.endsWith("/api/providers/provider-1/verification"))return new Response(JSON.stringify({providerId:"provider-1",verificationStatus:"VERIFIED"}),{status:200,headers:{"Content-Type":"application/json"}});
   return new Response("{}",{status:200,headers:{"Content-Type":"application/json"}});
  });
  render(<AdminProvidersPage/>);
  await screen.findByText("Repair Hub");
  fireEvent.click(screen.getByRole("button",{name:"Verify"}));
  await screen.findByText("Provider verification updated.");
  await waitFor(()=>expect(fetchMock.mock.calls.some(([url,init])=>String(url).endsWith("/api/providers/provider-1/verification")&&init?.method==="PUT")).toBe(true));
 });
});
