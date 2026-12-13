import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {MemoryRouter} from "react-router-dom";
import {AssistantPage} from "./AssistantPage";
import {conversationApi} from "../api/client";

vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-test-token"})}));
vi.mock("../api/client",async()=>{
  const actual=await vi.importActual<typeof import("../api/client")>("../api/client");
  return {...actual,conversationApi:{create:vi.fn(),ask:vi.fn()}};
});
const api=vi.mocked(conversationApi);
describe("customer AI assistant",()=>{
  beforeEach(()=>vi.clearAllMocks());
  afterEach(()=>cleanup());
  it("creates an owner-scoped conversation and displays the backend answer",async()=>{
    api.create.mockResolvedValue({conversationId:"conversation-1"});
    api.ask.mockResolvedValue({conversationId:"conversation-1",answer:"Clean the drain filter regularly."});
    render(<MemoryRouter><AssistantPage/></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Your question"),{target:{value:"How do I maintain my washer?"}});
    fireEvent.click(screen.getByRole("button",{name:"Send question"}));
    expect(await screen.findByText("Clean the drain filter regularly.")).toBeInTheDocument();
    expect(api.create).toHaveBeenCalledWith("customer-test-token");
    expect(api.ask).toHaveBeenCalledWith("conversation-1","How do I maintain my washer?","customer-test-token");
  });
  it("reuses the same conversation for follow-up questions",async()=>{
    api.create.mockResolvedValue({conversationId:"conversation-2"});
    api.ask.mockResolvedValue({conversationId:"conversation-2",answer:"First answer."});
    render(<MemoryRouter><AssistantPage/></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Your question"),{target:{value:"First question"}});
    fireEvent.click(screen.getByRole("button",{name:"Send question"}));
    expect(await screen.findByText("First answer.")).toBeInTheDocument();
    api.ask.mockResolvedValue({conversationId:"conversation-2",answer:"Follow-up answer."});
    fireEvent.change(screen.getByLabelText("Your question"),{target:{value:"Follow-up question"}});
    fireEvent.click(screen.getByRole("button",{name:"Send question"}));
    expect(await screen.findByText("Follow-up answer.")).toBeInTheDocument();
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(api.ask).toHaveBeenLastCalledWith("conversation-2","Follow-up question","customer-test-token");
  });
  it("shows backend errors and preserves the unsent question",async()=>{
    api.create.mockRejectedValue(new Error("AI Service unavailable"));
    render(<MemoryRouter><AssistantPage/></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Your question"),{target:{value:"Help me"}});
    fireEvent.click(screen.getByRole("button",{name:"Send question"}));
    expect(await screen.findByRole("alert")).toHaveTextContent("AI Service unavailable");
    expect(screen.getByLabelText("Your question")).toHaveValue("Help me");
  });
});
