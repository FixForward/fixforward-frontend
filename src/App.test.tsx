import {render,screen} from "@testing-library/react";
import {describe,it,expect} from "vitest";
import {MemoryRouter} from "react-router-dom";
import {AuthProvider} from "./auth/AuthContext";
import App from "./App";
describe("customer portal routes",()=>{it("redirects unauthenticated visitors to sign in",async()=>{render(<MemoryRouter initialEntries={["/"]}><AuthProvider><App/></AuthProvider></MemoryRouter>);expect(await screen.findByRole("heading",{name:"Sign in to FixForward"})).toBeInTheDocument();});it("renders the registration page",()=>{render(<MemoryRouter initialEntries={["/register"]}><AuthProvider><App/></AuthProvider></MemoryRouter>);expect(screen.getByRole("heading",{name:"Create your account"})).toBeInTheDocument();});});
