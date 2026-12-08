export class ApiError extends Error {
  constructor(public readonly status: number, message: string) { super(message); this.name = "ApiError"; }
}
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080").replace(/\/$/, "");
export async function apiRequest<T>(path: string, options: RequestInit = {}, accessToken?: string | null): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", "Bearer " + accessToken);
  let response: Response;
  try { response = await fetch(apiBaseUrl + (path.startsWith("/") ? path : "/" + path), { ...options, headers }); }
  catch { throw new ApiError(0, "Unable to reach FixForward. Check your connection and try again."); }
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as {message?:string;detail?:string}|null;
    throw new ApiError(response.status, payload?.message ?? payload?.detail ?? ("Request failed (" + response.status + ")."));
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export interface IdentityTokenResponse { accessToken:string; tokenType:string; expiresIn:number; email:string; role:string; }
export interface CustomerProfile { email:string; role:string; }
export const identityApi = {
  register: (input:{fullName:string;email:string;password:string;phoneNumber?:string}) => apiRequest<{message:string;email:string;role:string}>("/api/v1/identity/register",{method:"POST",body:JSON.stringify(input)}),
  login: (input:{email:string;password:string}) => apiRequest<IdentityTokenResponse>("/api/v1/identity/login",{method:"POST",body:JSON.stringify(input)}),
  profile: (token:string) => apiRequest<CustomerProfile>("/api/v1/identity/customer/me",{},token)
};

export interface ProductRecord {
  id: string;
  name: string;
  description?: string | null;
  serialNumber: string;
  categoryId?: string | null;
  modelId?: string | null;
  warrantyStartDate?: string | null;
  warrantyEndDate?: string | null;
  warrantyProvider?: string | null;
  warrantyStatus?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
export interface ProductHistoryReference {
  id: string;
  productId: string;
  historyType: string;
  referenceId: string;
  sourceService: string;
  description?: string | null;
  recordedAt: string;
}
export interface ProductPassport {
  product: ProductRecord;
  historyReferences: ProductHistoryReference[];
}
export interface ProductInput {
  name: string;
  description?: string;
  serialNumber: string;
  warrantyStartDate?: string;
  warrantyEndDate?: string;
  warrantyProvider?: string;
  warrantyStatus?: string;
}
export const productApi = {
  list: (token: string) => apiRequest<ProductRecord[]>("/api/products", {}, token),
  register: (input: ProductInput, token: string) => apiRequest<ProductRecord>("/api/products", {
    method: "POST", body: JSON.stringify(input)
  }, token),
  passport: (productId: string, token: string) => apiRequest<ProductPassport>(
    "/api/products/" + encodeURIComponent(productId) + "/passport", {}, token
  )
};

export interface RepairRequestRecord {
  id:string;
  customerId:string;
  productId:string;
  status:string;
  attachmentDocumentIds:string[];
  faultDetails:{id:string;faultDescription:string;errorCode?:string|null;additionalInformation?:string|null};
  createdAt:string;
  updatedAt:string;
}
export interface CreateRepairRequestInput {
  productId:string;
  faultDetails:{faultDescription:string;errorCode?:string|null;additionalInformation?:string|null};
  attachmentDocumentIds?:string[];
}
export const repairApi = {
  list: (token:string) => apiRequest<RepairRequestRecord[]>("/api/v1/repair-requests",{},token),
  get: (id:string,token:string) => apiRequest<RepairRequestRecord>("/api/v1/repair-requests/"+encodeURIComponent(id),{},token),
  create: (input:CreateRepairRequestInput,token:string) => apiRequest<RepairRequestRecord>(
    "/api/v1/repair-requests",{method:"POST",body:JSON.stringify(input)},token
  )
};
