import {expect,test} from "@playwright/test";
test("unauthenticated visitors are sent to sign in",async({page})=>{await page.goto("/");await expect(page).toHaveURL(/\/login$/);await expect(page.getByRole("heading",{name:"Sign in to FixForward"})).toBeVisible();});
test("customer registration form is available",async({page})=>{await page.goto("/register");await expect(page.getByRole("heading",{name:"Create your account"})).toBeVisible();await expect(page.getByLabel("Full name")).toBeVisible();await expect(page.getByLabel("Email address")).toBeVisible();});
