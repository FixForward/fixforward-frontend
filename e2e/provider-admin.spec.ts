import {expect,test,type Page} from "@playwright/test";
const provider={id:"provider-1",businessName:"Repair Hub",ownerName:"Provider Owner",email:"provider@example.com",phone:"+919876543210",description:"Appliance repair",addressLine:"1 Main Road",city:"Hyderabad",state:"Telangana",postalCode:"500001",verificationStatus:"PENDING",active:true};
async function loginAs(page:Page,role:"ROLE_PROVIDER"|"ROLE_ADMIN"){
 await page.route("http://localhost:8086/api/v1/identity/login",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({accessToken:"e2e-token",tokenType:"Bearer",expiresIn:3600,email:"e2e@example.com",role})}));
 await page.goto("/login");await page.getByLabel("Email address").fill("e2e@example.com");await page.getByLabel("Password").fill("password123");await page.getByRole("button",{name:"Sign in"}).click();
}
test("provider role opens its dashboard and provider navigation",async({page})=>{
 await page.route("http://localhost:8086/api/providers/me",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({providerId:"provider-1"})}));
 await page.route("http://localhost:8086/api/providers/provider-1",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(provider)}));
 await page.route("http://localhost:8086/api/providers/provider-1/technicians",route=>route.fulfill({status:200,contentType:"application/json",body:"[]"}));
 await page.route("http://localhost:8086/api/providers/provider-1/service-areas",route=>route.fulfill({status:200,contentType:"application/json",body:"[]"}));
 await loginAs(page,"ROLE_PROVIDER");
 await expect(page).toHaveURL(/\/provider$/);await expect(page.getByRole("heading",{name:"Repair Hub"})).toBeVisible();await expect(page.getByRole("link",{name:"Technicians & availability"})).toBeVisible();
});
test("admin role opens provider verification and can record a decision",async({page})=>{
 await page.route("http://localhost:8086/api/providers",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify([provider])}));
 await page.route("http://localhost:8086/api/providers/provider-1/verification",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({providerId:"provider-1",verificationStatus:"VERIFIED"})}));
 await loginAs(page,"ROLE_ADMIN");
 await expect(page).toHaveURL(/\/admin$/);await page.getByRole("link",{name:"Provider verification",exact:true}).click();await expect(page.getByText("Repair Hub")).toBeVisible();await page.getByRole("button",{name:"Verify"}).click();await expect(page.getByRole("status")).toContainText("Provider verification updated.");
});
test("provider inbox displays only matched candidates returned for the provider",async({page})=>{
 await page.route("http://localhost:8086/api/v1/provider/matching/repair-requests",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify([{repairRequestId:"request-1",assessmentId:"assessment-1",outcome:"MATCHED",rankingVersion:1,evaluatedAt:"2026-12-12T10:00:00Z",candidate:{providerId:"provider-1",providerName:"Repair Hub",technicianId:"tech-1",minimumSkillExpertise:3,totalYearsExperience:8,exactPostalCodeMatch:true,averageRating:4.8,reviewCount:12},requestDetails:{productId:"product-1",productCategoryId:"category-1",assessmentId:"assessment-1",faultCategory:"DRAIN_FAILURE",requiredSkills:["Plumbing"],serviceLocation:{city:"Hyderabad",state:"Telangana",postalCode:"500001",country:"IN"},faultDetails:{faultDescription:"Washer does not drain",errorCode:"E21",additionalInformation:"Humming noise"},attachmentDocumentIds:["document-1"]},product:{productName:"Washing machine",description:"Front load washer",categoryName:"Laundry",brandName:"FixBrand",modelName:"EcoWash",modelNumber:"EW-800",warrantyStartDate:"2026-01-01",warrantyEndDate:"2028-01-01",warrantyProvider:"Manufacturer",warrantyStatus:"ACTIVE"}}])}));
 await loginAs(page,"ROLE_PROVIDER");await page.getByRole("link",{name:"Incoming requests"}).click();await expect(page.getByRole("heading",{name:"Matched requests"})).toBeVisible();await expect(page.getByText("Repair request request-1")).toBeVisible();await expect(page.getByText(/Technician candidate: tech-1/i)).toBeVisible();
});
test("provider booking workspace displays booking and repair job status",async({page})=>{
 await page.route("http://localhost:8086/api/v1/bookings/provider",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify([{bookingId:"booking-1",repairRequestId:"request-1",quotationId:"quote-1",customerId:"customer-1",technicianId:"tech-1",appointmentDate:"2026-12-20",timeSlot:"10:00-12:00",bookingStatus:"BOOKING_CONFIRMED",createdAt:"2026-12-12T10:00:00Z",updatedAt:"2026-12-12T10:00:00Z",repairJob:{repairJobId:"job-1",status:"INSPECTION_IN_PROGRESS",createdAt:"2026-12-12T10:00:00Z",updatedAt:"2026-12-12T10:00:00Z"}}])}));
 await loginAs(page,"ROLE_PROVIDER");await page.getByRole("link",{name:"Bookings & jobs"}).click();await expect(page.getByRole("heading",{name:"Your bookings and jobs"})).toBeVisible();await expect(page.getByText("Booking booking-1")).toBeVisible();await expect(page.getByText(/INSPECTION_IN_PROGRESS · job-1/i)).toBeVisible();
});
