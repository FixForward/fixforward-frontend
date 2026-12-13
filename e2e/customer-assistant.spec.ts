import {expect,test} from "@playwright/test";

test("customer can open the assistant and continue an authenticated conversation",async({page})=>{
  await page.route("**/api/v1/identity/login",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({accessToken:"customer-test-token",tokenType:"Bearer",expiresIn:300,email:"customer@example.com",role:"CUSTOMER"})}));
  await page.route("**/api/v1/identity/customer/me",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({email:"customer@example.com",role:"CUSTOMER"})}));
  await page.route("**/api/v1/conversations",route=>route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({conversationId:"11111111-1111-4111-8111-111111111111"})}));
  await page.route("**/api/v1/conversations/*/ask",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({conversationId:"11111111-1111-4111-8111-111111111111",answer:"Start by checking the power connection."})}));

  await page.goto("/login");
  await page.getByLabel("Email address").fill("customer@example.com");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button",{name:"Sign in"}).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link",{name:"AI assistant"}).click();
  await expect(page.getByRole("heading",{name:"FixForward assistant"})).toBeVisible();
  await page.getByLabel("Your question").fill("What should I check first?");
  await page.getByRole("button",{name:"Send question"}).click();
  await expect(page.getByText("Start by checking the power connection.")).toBeVisible();
});
