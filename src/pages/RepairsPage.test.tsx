import {cleanup,render,screen} from "@testing-library/react";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {RepairsPage} from "./RepairsPage";
import {bookingJobApi,documentApi,productApi,repairApi} from "../api/client";

vi.mock("../auth/AuthContext",()=>({useAuth:()=>({token:"customer-test-token"})}));
vi.mock("../api/client",async()=>{
  const actual=await vi.importActual<typeof import("../api/client")>("../api/client");
  return {
    ...actual,
    bookingJobApi:{...actual.bookingJobApi,customerBookings:vi.fn()},
    documentApi:{...actual.documentApi,list:vi.fn()},
    productApi:{...actual.productApi,list:vi.fn()},
    repairApi:{...actual.repairApi,list:vi.fn(),get:vi.fn(),create:vi.fn()}
  };
});
const bookings=vi.mocked(bookingJobApi);
const documents=vi.mocked(documentApi);
const products=vi.mocked(productApi);
const repairs=vi.mocked(repairApi);

describe("customer repair and booking progress",()=>{
  beforeEach(()=>{
    vi.clearAllMocks();
    products.list.mockResolvedValue([]);
    repairs.list.mockResolvedValue([]);
    documents.list.mockResolvedValue([]);
  });
  afterEach(()=>cleanup());

  it("loads authenticated customer bookings and displays current repair progress",async()=>{
    bookings.customerBookings.mockResolvedValue([{
      bookingId:"booking-12345678",repairRequestId:"repair-12345678",quotationId:"quote-1",
      providerId:"provider-1",technicianId:null,appointmentDate:"2026-12-20",timeSlot:"10:00-12:00",
      bookingStatus:"CONFIRMED",createdAt:"2026-12-10T10:00:00Z",updatedAt:"2026-12-11T12:00:00Z",
      repairJob:{repairJobId:"job-1",status:"IN_PROGRESS",createdAt:"2026-12-10T10:00:00Z",updatedAt:"2026-12-11T12:00:00Z"}
    }]);
    render(<RepairsPage/>);
    expect(await screen.findByText("Bookings and repair progress")).toBeInTheDocument();
    expect(await screen.findByText("CONFIRMED")).toBeInTheDocument();
    expect(screen.getByText("IN PROGRESS")).toBeInTheDocument();
    expect(screen.getByText("10:00-12:00")).toBeInTheDocument();
    expect(bookings.customerBookings).toHaveBeenCalledWith("customer-test-token");
  });

  it("reports booking API failures without fabricating progress",async()=>{
    bookings.customerBookings.mockRejectedValue(new Error("Booking Service unavailable"));
    render(<RepairsPage/>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Booking Service unavailable");
    expect(screen.queryByText("CONFIRMED")).not.toBeInTheDocument();
  });
});
