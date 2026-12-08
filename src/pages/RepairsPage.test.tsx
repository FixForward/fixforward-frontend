import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {RepairsPage} from "./RepairsPage";
import {productApi,repairApi} from "../api/client";

vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-test-token"})}));
vi.mock("../api/client",async()=>{
  const actual=await vi.importActual<typeof import("../api/client")>("../api/client");
  return {...actual,
    productApi:{...actual.productApi,list:vi.fn()},
    repairApi:{list:vi.fn(),get:vi.fn(),create:vi.fn()}
  };
});

const products=vi.mocked(productApi);
const repairs=vi.mocked(repairApi);

describe("customer repair request workflow",()=>{
  beforeEach(()=>{vi.clearAllMocks();});
  afterEach(()=>{cleanup();});
  it("loads only the authenticated customer's products and repair history",async()=>{
    products.list.mockResolvedValue([{id:"product-1",name:"Washer",serialNumber:"W-1"}]);
    repairs.list.mockResolvedValue([]);
    render(<RepairsPage/>);
    expect(await screen.findByText("No repair requests yet")).toBeInTheDocument();
    expect(products.list).toHaveBeenCalledWith("customer-test-token");
    expect(repairs.list).toHaveBeenCalledWith("customer-test-token");
  });

  it("submits the selected product fault and refreshes history only after API success",async()=>{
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
