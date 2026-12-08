import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {LifecyclePage} from "./LifecyclePage";
import {lifecycleApi,productApi} from "../api/client";

vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-test-token"})}));
vi.mock("../api/client",async()=>{
  const actual=await vi.importActual<typeof import("../api/client")>("../api/client");
  return {...actual,
    productApi:{...actual.productApi,list:vi.fn()},
    lifecycleApi:{create:vi.fn(),get:vi.fn(),explain:vi.fn()}
  };
});
const products=vi.mocked(productApi);
const lifecycle=vi.mocked(lifecycleApi);
const assessment={
  id:"assessment-1",productId:"product-1",conditionScore:70,ageYears:3,createdAt:"2026-12-08T10:00:00",currency:"INR",
  options:[{id:"option-1",type:"REPAIR",feasible:true,calculationStatus:"EVALUABLE",rank:1,score:100,estimatedValue:7500,explanation:"Sourced repair evidence supports this outcome."}]
};

describe("customer lifecycle workflow",()=>{
  beforeEach(()=>{vi.clearAllMocks();products.list.mockResolvedValue([{id:"product-1",name:"Washer",serialNumber:"W-1"}]);});
  afterEach(()=>{cleanup();});

  it("creates and displays a deterministic lifecycle assessment using supplied evidence",async()=>{
    lifecycle.create.mockResolvedValue(assessment);
    render(<LifecyclePage/>);
    fireEvent.change(await screen.findAllByLabelText("Amount").then(elements=>elements[0]),{target:{value:"2500"}});
    fireEvent.change((await screen.findAllByLabelText("Evidence source"))[0],{target:{value:"Repair provider quote"}});
    fireEvent.change((await screen.findAllByLabelText("Observed at"))[0],{target:{value:"2026-12-08T10:00"}});
    fireEvent.click(screen.getByRole("button",{name:"Calculate lifecycle options"}));
    expect(await screen.findByText("Sourced repair evidence supports this outcome.")).toBeInTheDocument();
    expect(lifecycle.create).toHaveBeenCalledWith(expect.objectContaining({
      productId:"product-1",conditionScore:70,ageYears:3,
      inputs:expect.objectContaining({repairEstimate:expect.objectContaining({amount:2500,currency:"INR",source:"Repair provider quote"})})
    }),"customer-test-token");
  });

  it("requests an explanation without changing deterministic option results",async()=>{
    lifecycle.create.mockResolvedValue(assessment);
    lifecycle.explain.mockResolvedValue({
      summary:"The available evidence supports comparing repair with other options.",
      optionExplanations:[{type:"REPAIR",explanation:"Repair has a sourced estimate."}],
      limitations:["Other market evidence has not been supplied."],
      disclaimer:"Advisory only."
    });
    render(<LifecyclePage/>);
    fireEvent.click(await screen.findByRole("button",{name:"Calculate lifecycle options"}));
    fireEvent.click(await screen.findByRole("button",{name:"Explain these results with AI"}));
    expect(await screen.findByText(/available evidence supports comparing repair/)).toBeInTheDocument();
    expect(lifecycle.explain).toHaveBeenCalledWith("assessment-1","customer-test-token");
  });

  it("shows an AI failure while retaining the saved deterministic assessment",async()=>{
    lifecycle.create.mockResolvedValue(assessment);
    lifecycle.explain.mockRejectedValue(new Error("AI explanation is currently unavailable"));
    render(<LifecyclePage/>);
    fireEvent.click(await screen.findByRole("button",{name:"Calculate lifecycle options"}));
    fireEvent.click(await screen.findByRole("button",{name:"Explain these results with AI"}));
    expect(await screen.findByRole("alert")).toHaveTextContent("AI explanation is currently unavailable");
    expect(screen.getByText("Sourced repair evidence supports this outcome.")).toBeInTheDocument();
  });
});
