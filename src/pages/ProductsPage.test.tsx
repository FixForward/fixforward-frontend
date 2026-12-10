import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {ProductsPage} from "./ProductsPage";
import {productApi} from "../api/client";

vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-test-token"})}));
vi.mock("../api/client",async()=>{
  const actual=await vi.importActual<typeof import("../api/client")>("../api/client");
  return {...actual,productApi:{list:vi.fn(),register:vi.fn(),passport:vi.fn()}};
});

const mockedApi=vi.mocked(productApi);

describe("customer product workflow",()=>{
  beforeEach(()=>{vi.clearAllMocks();});
  afterEach(()=>{cleanup();});
  it("loads and displays only the products returned by the authenticated API",async()=>{
    mockedApi.list.mockResolvedValue([{id:"product-1",name:"Laptop",serialNumber:"SERIAL-1"}]);
    render(<ProductsPage/>);
    expect(await screen.findByText("Laptop")).toBeInTheDocument();
    expect(mockedApi.list).toHaveBeenCalledWith("customer-test-token");
  });

  it("registers a product and refreshes the customer list after backend confirmation",async()=>{
    mockedApi.list.mockResolvedValueOnce([]).mockResolvedValueOnce([
      {id:"product-2",name:"Refrigerator",serialNumber:"SERIAL-2"}
    ]);
    mockedApi.register.mockResolvedValue({id:"product-2",name:"Refrigerator",serialNumber:"SERIAL-2"});
    render(<ProductsPage/>);
    fireEvent.change(await screen.findByLabelText("Product name"),{target:{value:"Refrigerator"}});
    fireEvent.change(screen.getByLabelText("Serial number"),{target:{value:"SERIAL-2"}});
    fireEvent.click(screen.getByRole("button",{name:"Register product"}));
    expect(await screen.findByText(/Product registered successfully/)).toBeInTheDocument();
    expect(await screen.findByText("Refrigerator")).toBeInTheDocument();
    expect(mockedApi.register).toHaveBeenCalledWith(
      expect.objectContaining({name:"Refrigerator",serialNumber:"SERIAL-2"}),
      "customer-test-token"
    );
  });

  it("loads a passport and history references from the service",async()=>{
    mockedApi.list.mockResolvedValue([{id:"product-3",name:"Phone",serialNumber:"PHONE-3"}]);
    mockedApi.passport.mockResolvedValue({
      product:{id:"product-3",name:"Phone",serialNumber:"PHONE-3",warrantyProvider:"Maker"},
      historyReferences:[{id:"history-1",productId:"product-3",historyType:"REPAIR",referenceId:"repair-1",sourceService:"repair-request-service",description:"Screen replaced",recordedAt:"2026-12-01T10:00:00"}]
    });
    render(<ProductsPage/>);
    fireEvent.click(await screen.findByRole("button",{name:"View passport"}));
    expect(await screen.findByText(/DIGITAL PRODUCT PASSPORT/i)).toBeInTheDocument();
    expect(await screen.findByText("Screen replaced")).toBeInTheDocument();
  });

  it("shows backend failures instead of presenting a false success",async()=>{
    mockedApi.list.mockRejectedValue(new Error("Product Service unavailable"));
    render(<ProductsPage/>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Product Service unavailable");
    await waitFor(()=>expect(mockedApi.register).not.toHaveBeenCalled());
  });
});
