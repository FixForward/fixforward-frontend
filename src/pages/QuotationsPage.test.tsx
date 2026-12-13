import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {QuotationsPage} from "./QuotationsPage";
import {quotationApi,repairApi} from "../api/client";

vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-test-token"})}));
vi.mock("../api/client",async()=>{
  const actual=await vi.importActual<typeof import("../api/client")>("../api/client");
  return {...actual,
    repairApi:{...actual.repairApi,list:vi.fn()},
    quotationApi:{listForRepairRequest:vi.fn(),analyze:vi.fn(),accept:vi.fn()}
  };
});
const repairs=vi.mocked(repairApi);
const quotes=vi.mocked(quotationApi);
const repair={id:"repair-1",customerId:"customer-1",productId:"product-1",status:"READY_FOR_MATCHING",requestedAppointmentStart:null,requestedAppointmentEnd:null,attachmentDocumentIds:[],faultDetails:{id:"fault-1",faultDescription:"Washer not draining"},createdAt:"2026-12-08T10:00:00",updatedAt:"2026-12-08T10:00:00"};
const quote={id:"quote-1",repairRequestId:"repair-1",providerId:"provider-1",customerId:"customer-1",status:"SUBMITTED",currency:"INR",subtotal:1000,tax:200,total:1200,aiAnalysis:null,createdAt:"2026-12-08T11:00:00",items:[{id:"item-1",kind:"PART",description:"Drain pump",quantity:1,unitPrice:1000,lineTotal:1000}]};

describe("customer quotation workflow",()=>{
  beforeEach(()=>{vi.clearAllMocks();repairs.list.mockResolvedValue([repair]);quotes.listForRepairRequest.mockResolvedValue([quote]);});
  afterEach(()=>{cleanup();});

  it("loads itemised quotations for the selected customer repair request",async()=>{
    render(<QuotationsPage/>);
    expect(await screen.findByText(/Drain pump/)).toBeInTheDocument();
    expect(screen.getByText("SUBMITTED")).toBeInTheDocument();
    expect(quotes.listForRepairRequest).toHaveBeenCalledWith("repair-1","customer-test-token");
  });

  it("requests advisory AI analysis without accepting the quotation",async()=>{
    quotes.analyze.mockResolvedValue({...quote,aiAnalysis:'{"summary":"Review labour details"}'});
    render(<QuotationsPage/>);
    fireEvent.click(await screen.findByRole("button",{name:"Analyze quotation"}));
    expect(await screen.findByText(/AI analysis received/)).toBeInTheDocument();
    expect(quotes.analyze).toHaveBeenCalledWith("quote-1","customer-test-token");
    expect(quotes.accept).not.toHaveBeenCalled();
  });

  it("accepts a quotation only after the customer selects the explicit action",async()=>{
    quotes.accept.mockResolvedValue({...quote,status:"ACCEPTED"});
    render(<QuotationsPage/>);
    fireEvent.click(await screen.findByRole("button",{name:"Accept quotation"}));
    expect(await screen.findByText(/Quotation acceptance was confirmed/)).toBeInTheDocument();
    expect(quotes.accept).toHaveBeenCalledWith("quote-1","customer-test-token");
  });

  it("shows service errors rather than reporting a false acceptance",async()=>{
    quotes.accept.mockRejectedValue(new Error("Quotation not found"));
    render(<QuotationsPage/>);
    fireEvent.click(await screen.findByRole("button",{name:"Accept quotation"}));
    expect(await screen.findByRole("alert")).toHaveTextContent("Quotation not found");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
