import {useCallback,useEffect,useState,type FormEvent} from "react";
import {productApi,type ProductInput,type ProductPassport,type ProductRecord} from "../api/client";
import {useAuth} from "../auth/AuthContext";
import {DescriptionLimit} from "../components/DescriptionLimit";
import {countWords,MAX_DESCRIPTION_WORDS} from "../utils/wordLimit";

const emptyForm: ProductInput = {name:"",serialNumber:"",description:"",warrantyStartDate:"",warrantyEndDate:"",warrantyProvider:"",warrantyStatus:""};

export function ProductsPage() {
  const {token} = useAuth();
  const [products,setProducts] = useState<ProductRecord[]>([]);
  const [form,setForm] = useState<ProductInput>(emptyForm);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [passport,setPassport] = useState<ProductPassport|null>(null);
  const [selectedId,setSelectedId] = useState("");

  const loadProducts = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try { setProducts(await productApi.list(token)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load your products."); }
    finally { setLoading(false); }
  },[token]);

  useEffect(() => { void loadProducts(); },[loadProducts]);

  function update<K extends keyof ProductInput>(key:K,value:ProductInput[K]) {
    setForm(current=>({...current,[key]:value}));
  }

  async function submit(event:FormEvent) {
    event.preventDefault();
    if (!token) return;
    setSaving(true); setError(""); setNotice(""); setPassport(null);
    try {
      const payload:ProductInput = {
        name:form.name.trim(),
        serialNumber:form.serialNumber.trim(),
        description:form.description?.trim() || undefined,
        warrantyStartDate:form.warrantyStartDate || undefined,
        warrantyEndDate:form.warrantyEndDate || undefined,
        warrantyProvider:form.warrantyProvider?.trim() || undefined,
        warrantyStatus:form.warrantyStatus?.trim() || undefined
      };
      if(countWords(payload.description??"")>MAX_DESCRIPTION_WORDS)throw new Error("Description must not exceed 300 words.");
      const created=await productApi.register(payload,token);
      setNotice("Product registered successfully. Product ID: "+created.id);
      setForm(emptyForm);
      await loadProducts();
      setSelectedId(created.id);
    } catch(e) { setError(e instanceof Error ? e.message : "Unable to register this product."); }
    finally { setSaving(false); }
  }

  async function openPassport(productId:string) {
    if (!token) return;
    setSelectedId(productId); setError(""); setPassport(null);
    try { setPassport(await productApi.passport(productId,token)); }
    catch(e) { setError(e instanceof Error ? e.message : "Unable to load this Product Passport."); }
  }

  return <section className="feature-page">
    <p className="eyebrow">PRODUCT PASSPORT</p>
    <div className="feature-heading"><div><h1>My products</h1><p>Register products and view their customer-owned Digital Product Passports.</p></div></div>
    {error && <div className="alert" role="alert">{error}</div>}
    {notice && <div className="success-alert" role="status">{notice}</div>}
    <div className="product-workspace">
      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">YOUR REGISTERED ITEMS</p><h2>Product list</h2></div><button className="secondary-button" onClick={()=>void loadProducts()} disabled={loading}>Refresh</button></div>
        {loading ? <p className="muted">Loading products…</p> : products.length===0 ? <div className="empty-state compact"><h3>No products found</h3><p>Register your first product to create its Digital Product Passport.</p></div> :
          <div className="product-list">{products.map(product=><article className="product-card" key={product.id}>
            <div><h3>{product.name}</h3><p>{product.serialNumber}</p><span className="muted">{product.warrantyStatus || "Warranty status not provided"}</span></div>
            <button className="secondary-button" onClick={()=>void openPassport(product.id)}>View passport</button>
          </article>)}</div>}
      </section>
      <section className="panel">
        <p className="eyebrow">ADD TO YOUR PASSPORT</p><h2>Register a product</h2>
        <form className="product-form" onSubmit={submit}>
          <label>Product name<input required maxLength={150} value={form.name} onChange={e=>update("name",e.target.value)} placeholder="e.g. Refrigerator"/></label>
          <label>Serial number<input required maxLength={100} value={form.serialNumber} onChange={e=>update("serialNumber",e.target.value)} placeholder="Manufacturer serial number"/></label>
          <label>Description<textarea aria-label="Description" value={form.description??""} onChange={e=>update("description",e.target.value)} placeholder="Optional product details"/><DescriptionLimit value={form.description??""}/></label>
          <div className="form-two"><label>Warranty start<input type="date" value={form.warrantyStartDate} onChange={e=>update("warrantyStartDate",e.target.value)}/></label><label>Warranty end<input type="date" value={form.warrantyEndDate} onChange={e=>update("warrantyEndDate",e.target.value)}/></label></div>
          <label>Warranty provider<input maxLength={150} value={form.warrantyProvider} onChange={e=>update("warrantyProvider",e.target.value)} placeholder="Optional"/></label>
          <label>Warranty status<input maxLength={30} value={form.warrantyStatus} onChange={e=>update("warrantyStatus",e.target.value)} placeholder="e.g. ACTIVE"/></label>
          <button className="primary-button" disabled={saving}>{saving?"Registering…":"Register product"}</button>
        </form>
      </section>
    </div>
    {passport && <section className="panel passport-panel">
      <p className="eyebrow">DIGITAL PRODUCT PASSPORT</p><h2>{passport.product.name}</h2>
      <div className="passport-grid"><div><span>Serial number</span><strong>{passport.product.serialNumber}</strong></div><div><span>Warranty provider</span><strong>{passport.product.warrantyProvider || "Not provided"}</strong></div><div><span>Warranty period</span><strong>{passport.product.warrantyStartDate || "—"} – {passport.product.warrantyEndDate || "—"}</strong></div><div><span>Warranty status</span><strong>{passport.product.warrantyStatus || "Not provided"}</strong></div></div>
      <h3>Product history references</h3>
      {passport.historyReferences.length===0 ? <p className="muted">No history references have been recorded for this product.</p> :
        <div className="history-list">{passport.historyReferences.map(item=><article key={item.id}><strong>{item.historyType}</strong><span>{item.description || item.sourceService}</span><small>{item.recordedAt}</small></article>)}</div>}
      <p className="muted">Passport opened for product {selectedId}. History references link to records owned by their source services.</p>
    </section>}
  </section>;
}
