import {expect,test} from "@playwright/test";
test("unauthenticated visitors are sent to sign in",async({page})=>{await page.goto("/");await expect(page).toHaveURL(/\/login$/);await expect(page.getByRole("heading",{name:"Sign in to FixForward"})).toBeVisible();});
test("customer registration form is available",async({page})=>{await page.goto("/register");await expect(page.getByRole("heading",{name:"Create your account"})).toBeVisible();await expect(page.getByLabel("Full name")).toBeVisible();await expect(page.getByLabel("Email address")).toBeVisible();});

test("customer can start and continue an authenticated AI assistant conversation",async({page})=>{
 await page.route("http://localhost:8086/api/v1/identity/login",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({accessToken:"customer-e2e-token",tokenType:"Bearer",expiresIn:3600,email:"customer@example.com",role:"ROLE_CUSTOMER"})}));
 await page.route("http://localhost:8086/api/v1/identity/customer/me",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({email:"customer@example.com",role:"ROLE_CUSTOMER"})}));
 await page.route("http://localhost:8086/api/v1/conversations",route=>route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({conversationId:"conversation-e2e"})}));
 await page.route("http://localhost:8086/api/v1/conversations/conversation-e2e/ask",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({conversationId:"conversation-e2e",answer:"Check the filter and disconnect power before inspection."})}));
 await page.goto("/login");await page.getByLabel("Email address").fill("customer@example.com");await page.getByLabel("Password").fill("password123");await page.getByRole("button",{name:"Sign in"}).click();
 await page.getByRole("link",{name:"AI assistant"}).click();await expect(page.getByRole("heading",{name:"FixForward assistant"})).toBeVisible();
 await page.getByLabel("Your question").fill("How do I check my washer?");
 await page.getByRole("button",{name:"Send question"}).click();
 await expect(page.getByText("Check the filter and disconnect power before inspection.")).toBeVisible();
});
