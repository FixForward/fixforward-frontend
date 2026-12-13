import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {AssistantPage} from "./AssistantPage";

const {api}=vi.hoisted(()=>({api:{create:vi.fn(),ask:vi.fn()}}));
vi.mock("../api/client",()=>({conversationApi:api}));
vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-token",role:"CUSTOMER"})}));

describe("customer AI assistant",()=>{
  afterEach(()=>cleanup());
  beforeEach(()=>{vi.clearAllMocks();api.create.mockResolvedValue({conversationId:"conversation-1"});api.ask.mockResolvedValue({conversationId:"conversation-1",answer:"Check the power connection first."});});
  it("creates an owner-scoped conversation and displays the answer",async()=>{
    render(<AssistantPage/>);
    fireEvent.change(screen.getByLabelText("Your question"),{target:{value:"What should I check?"}});
    fireEvent.click(screen.getByRole("button",{name:"Send question"}));
    expect(await screen.findByText("Check the power connection first.")).toBeInTheDocument();
    expect(api.create).toHaveBeenCalledWith("customer-token");
    expect(api.ask).toHaveBeenCalledWith("conversation-1","What should I check?","customer-token");
  });
  it("reuses the existing conversation for follow-up questions",async()=>{
    render(<AssistantPage/>);
    fireEvent.change(screen.getByLabelText("Your question"),{target:{value:"First question"}});
    fireEvent.click(screen.getByRole("button",{name:"Send question"}));
    await screen.findByText("Check the power connection first.");
    fireEvent.change(screen.getByLabelText("Your question"),{target:{value:"Follow-up question"}});
    fireEvent.click(screen.getByRole("button",{name:"Send question"}));
    await waitFor(()=>expect(api.ask).toHaveBeenLastCalledWith("conversation-1","Follow-up question","customer-token"));
    expect(api.create).toHaveBeenCalledTimes(1);
  });
});
