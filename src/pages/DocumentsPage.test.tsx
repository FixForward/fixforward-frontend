import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {DocumentsPage} from "./DocumentsPage";
import {documentApi,productApi} from "../api/client";

vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-test-token"})}));
vi.mock("../api/client",async()=>{
  const actual=await vi.importActual<typeof import("../api/client")>("../api/client");
  return {...actual,
    productApi:{...actual.productApi,list:vi.fn()},
    documentApi:{list:vi.fn(),upload:vi.fn(),extractInvoiceText:vi.fn(),extractWarrantyText:vi.fn(),extractStructured:vi.fn(),confirm:vi.fn()}
  };
});

const docs=vi.mocked(documentApi);
const products=vi.mocked(productApi);

describe("customer document workflow",()=>{
  beforeEach(()=>{vi.clearAllMocks();products.list.mockResolvedValue([]);});
  afterEach(()=>{cleanup();});

  it("loads owner-scoped document metadata",async()=>{
    docs.list.mockResolvedValue([{
      id:"doc-1",ownerId:"customer-1",documentType:"INVOICE",originalFileName:"invoice.pdf",
      contentType:"application/pdf",fileSize:100,uploadStatus:"COMPLETED",ocrStatus:"NOT_STARTED",
      extractionStatus:"NOT_STARTED",createdAt:"2026-12-08T10:00:00"
    }]);
    render(<DocumentsPage/>);
    expect(await screen.findByText("invoice.pdf")).toBeInTheDocument();
    expect(docs.list).toHaveBeenCalledWith("customer-test-token");
  });

  it("uploads a selected document and refreshes metadata after backend confirmation",async()=>{
    docs.list.mockResolvedValueOnce([]).mockResolvedValueOnce([{
      id:"doc-2",ownerId:"customer-1",documentType:"INVOICE",originalFileName:"new-invoice.txt",
      contentType:"text/plain",fileSize:50,uploadStatus:"COMPLETED",ocrStatus:"NOT_STARTED",
      extractionStatus:"NOT_STARTED",createdAt:"2026-12-08T10:00:00"
    }]);
    docs.upload.mockResolvedValue({
      id:"doc-2",ownerId:"customer-1",documentType:"INVOICE",originalFileName:"new-invoice.txt",
      contentType:"text/plain",fileSize:50,uploadStatus:"COMPLETED",ocrStatus:"NOT_STARTED",
      extractionStatus:"NOT_STARTED",createdAt:"2026-12-08T10:00:00"
    });
    render(<DocumentsPage/>);
    const file=new File(["Invoice: FF-100"],"new-invoice.txt",{type:"text/plain"});
    fireEvent.change(await screen.findByLabelText("File"),{target:{files:[file]}});
    fireEvent.submit(screen.getByRole("button",{name:"Upload document"}).closest("form")!);
    expect(await screen.findByText(/Document uploaded/)).toBeInTheDocument();
    expect(await screen.findByText("new-invoice.txt")).toBeInTheDocument();
    expect(docs.upload).toHaveBeenCalledWith(file,"INVOICE","customer-test-token",undefined);
  });

  it("runs OCR and structured extraction, then allows customer confirmation",async()=>{
    docs.list.mockResolvedValue([{
      id:"doc-3",ownerId:"customer-1",documentType:"INVOICE",originalFileName:"invoice.txt",
      contentType:"text/plain",fileSize:50,uploadStatus:"COMPLETED",ocrStatus:"NOT_STARTED",
      extractionStatus:"NOT_STARTED",createdAt:"2026-12-08T10:00:00"
    }]);
    docs.extractInvoiceText.mockResolvedValue({documentId:"doc-3",extractedText:"Brand: Acme"});
    docs.extractStructured.mockResolvedValue({
      documentId:"doc-3",documentType:"INVOICE",extractionStatus:"AWAITING_CONFIRMATION",
      schemaVersion:"1",fields:{brand:{value:"Acme",confidence:0.9,evidence:"Brand: Acme"}}
    });
    docs.confirm.mockResolvedValue({
      documentId:"doc-3",documentType:"INVOICE",extractionStatus:"CONFIRMED",
      confirmedAt:"2026-12-08T10:00:00",fields:{brand:"Acme"}
    });
    render(<DocumentsPage/>);
    fireEvent.click(await screen.findByRole("button",{name:"Extract details"}));
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    expect(docs.extractInvoiceText).toHaveBeenCalledWith("doc-3","customer-test-token");
    expect(docs.extractStructured).toHaveBeenCalledWith("doc-3","customer-test-token");
    fireEvent.click(screen.getByRole("button",{name:"Confirm reviewed information"}));
    expect(await screen.findByText(/Your reviewed information has been confirmed/)).toBeInTheDocument();
    expect(docs.confirm).toHaveBeenCalledWith("doc-3",{brand:"Acme"},"customer-test-token");
  });

  it("does not claim upload success when the API rejects the file",async()=>{
    docs.list.mockResolvedValue([]);
    docs.upload.mockRejectedValue(new Error("File signature does not match content type"));
    render(<DocumentsPage/>);
    const file=new File(["invalid"],"fake.pdf",{type:"application/pdf"});
    fireEvent.change(await screen.findByLabelText("File"),{target:{files:[file]}});
    fireEvent.submit(screen.getByRole("button",{name:"Upload document"}).closest("form")!);
    expect(await screen.findByRole("alert")).toHaveTextContent("File signature does not match content type");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
