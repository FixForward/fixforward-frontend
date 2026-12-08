import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {RepairsPage} from "./RepairsPage";
import {documentApi,productApi,repairApi} from "../api/client";

vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-test-token"})}));
vi.mock("../api/client",async()=>{
  const actual=await vi.importActual<typeof import("../api/client")>("../api/client");
  return {...actual,
    productApi:{...actual.productApi,list:vi.fn()},
    documentApi:{...actual.documentApi,list:vi.fn()},
    repairApi:{list:vi.fn(),get:vi.fn(),create:vi.fn()}
  };
});

const products=vi.mocked(productApi);
const documents=vi.mocked(documentApi);
const repairs=vi.mocked(repairApi);

describe("customer repair request workflow",()=>{
  beforeEach(()=>{
    vi.clearAllMocks();
    documents.list.mockResolvedValue([]);
  });
  afterEach(()=>{cleanup();});

  it("loads only the authenticated customer's products and repair history",async()=>{
    products.list.mockResolvedValue([{id:"product-1",name:"Washer",serialNumber:"W-1"}]);
    repairs.list.mockResolvedValue([]);
    render(<RepairsPage/>);
    expect(await screen.findByText("No repair requests yet")).toBeInTheDocument();
    expect(products.list).toHaveBeenCalledWith("customer-test-token");
    expect(repairs.list).toHaveBeenCalledWith("customer-test-token");
  });

  it("submits the selected product fault and refreshes history after API success",async()=>{
    products.list.mockResolvedValue([{id:"product-1",name:"Washer",serialNumber:"W-1"}]);
    repairs.list.mockResolvedValueOnce([]).mockResolvedValueOnce([{
      id:"repair-1",customerId:"customer-1",productId:"product-1",status:"PENDING",
      attachmentDocumentIds:[],faultDetails:{id:"fault-1",faultDescription:"Not draining"},
      createdAt:"2026-12-08T10:00:00",updatedAt:"2026-12-08T10:00:00"
    }]);
    repairs.create.mockResolvedValue({
      id:"repair-1",customerId:"customer-1",productId:"product-1",status:"PENDING",
      attachmentDocumentIds:[],faultDetails:{id:"fault-1",faultDescription:"Not draining"},
      createdAt:"2026-12-08T10:00:00",updatedAt:"2026-12-08T10:00:00"
    });
    render(<RepairsPage/>);
    fireEvent.change(await screen.findByLabelText("Fault description"),{target:{value:"Not draining"}});
    fireEvent.click(screen.getByRole("button",{name:"Submit repair request"}));
    expect(await screen.findByText(/Repair request submitted/)).toBeInTheDocument();
    expect(repairs.create).toHaveBeenCalledWith({
      productId:"product-1",
      faultDetails:{faultDescription:"Not draining",errorCode:null,additionalInformation:null}
    },"customer-test-token");
    expect(await screen.findByText("PENDING")).toBeInTheDocument();
  });

  it("attaches only completed repair photo and video documents selected by the customer",async()=>{
    products.list.mockResolvedValue([{id:"product-1",name:"Washer",serialNumber:"W-1"}]);
    documents.list.mockResolvedValue([
      {id:"photo-1",ownerId:"customer-1",documentType:"REPAIR_PHOTO",originalFileName:"photo.jpg",contentType:"image/jpeg",fileSize:20,uploadStatus:"COMPLETED",ocrStatus:"NOT_APPLICABLE",extractionStatus:"NOT_APPLICABLE",createdAt:"2026-12-08T10:00:00"},
      {id:"pending-video",ownerId:"customer-1",documentType:"REPAIR_VIDEO",originalFileName:"pending.mp4",contentType:"video/mp4",fileSize:20,uploadStatus:"PENDING",ocrStatus:"NOT_APPLICABLE",extractionStatus:"NOT_APPLICABLE",createdAt:"2026-12-08T10:00:00"}
    ]);
    repairs.list.mockResolvedValue([]);
    repairs.create.mockResolvedValue({
      id:"repair-2",customerId:"customer-1",productId:"product-1",status:"PENDING",
      attachmentDocumentIds:["photo-1"],faultDetails:{id:"fault-2",faultDescription:"Not draining"},
      createdAt:"2026-12-08T10:00:00",updatedAt:"2026-12-08T10:00:00"
    });
    render(<RepairsPage/>);
    fireEvent.change(await screen.findByLabelText("Fault description"),{target:{value:"Not draining"}});
    fireEvent.click(await screen.findByLabelText(/photo\.jpg/));
    fireEvent.click(screen.getByRole("button",{name:"Submit repair request"}));
    expect(await screen.findByText(/Repair request submitted/)).toBeInTheDocument();
    expect(repairs.create).toHaveBeenCalledWith(expect.objectContaining({
      productId:"product-1",attachmentDocumentIds:["photo-1"]
    }),"customer-test-token");
    expect(screen.queryByText("pending.mp4")).not.toBeInTheDocument();
  });

  it("shows API failure and does not claim a request was submitted",async()=>{
    products.list.mockResolvedValue([{id:"product-1",name:"Washer",serialNumber:"W-1"}]);
    repairs.list.mockResolvedValue([]);
    repairs.create.mockRejectedValue(new Error("Product ownership could not be verified"));
    render(<RepairsPage/>);
    fireEvent.change(await screen.findByLabelText("Fault description"),{target:{value:"Not draining"}});
    fireEvent.click(screen.getByRole("button",{name:"Submit repair request"}));
    expect(await screen.findByRole("alert")).toHaveTextContent("Product ownership could not be verified");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
