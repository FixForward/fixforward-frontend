import {useCallback,useEffect,useState} from "react";
import {quotationApi,repairApi,type QuotationRecord,type RepairRequestRecord} from "../api/client";
import {useAuth} from "../auth/AuthContext";

function money(amount:number,currency:string){
  try{return new Intl.NumberFormat(undefined,{style:"currency",currency}).format(amount);}
  catch{return amount.toFixed(2)+" "+currency;}
}
function analysisText(value:string|null|undefined){
  if(!value)return null;
  try{return JSON.stringify(JSON.parse(value),null,2);}
  catch{return value;}
}

export function QuotationsPage(){
  const {token}=useAuth();
  const [repairs,setRepairs]=useState<RepairRequestRecord[]>([]);
  const [repairId,setRepairId]=useState("");
  const [quotations,setQuotations]=useState<QuotationRecord[]>([]);
  const [loading,setLoading]=useState(true);
  const [workingId,setWorkingId]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  const loadRepairs=useCallback(async()=>{
    if(!token)return;
    setLoading(true);setError("");
    try{
      const result=await repairApi.list(token);
      setRepairs(result);
      if(!repairId&&result.length)setRepairId(result[0].id);
    }catch(e){setError(e instanceof Error?e.message:"Unable to load your repair requests.");}
    finally{setLoading(false);}
  },[token,repairId]);

  const loadQuotations=useCallback(async()=>{
    if(!token||!repairId){setQuotations([]);return;}
    setLoading(true);setError("");
    try{setQuotations(await quotationApi.listForRepairRequest(repairId,token));}
    catch(e){setError(e instanceof Error?e.message:"Unable to load quotations for this repair request.");}
    finally{setLoading(false);}
  },[token,repairId]);

  useEffect(()=>{void loadRepairs();},[loadRepairs]);
  useEffect(()=>{void loadQuotations();},[loadQuotations]);

  async function analyze(id:string){
    if(!token)return;
    setWorkingId(id);setError("");setNotice("");
    try{
      const updated=await quotationApi.analyze(id,token);
      setQuotations(current=>current.map(q=>q.id===id?updated:q));
      setNotice("AI analysis received. It is advisory only; quotation totals and your decision remain unchanged.");
    }catch(e){setError(e instanceof Error?e.message:"AI quotation analysis is unavailable.");}
    finally{setWorkingId("");}
  }

  async function accept(id:string){
    if(!token)return;
    setWorkingId(id);setError("");setNotice("");
    try{
      await quotationApi.accept(id,token);
      setNotice("Quotation acceptance was confirmed by Quotation Service.");
      await loadQuotations();
    }catch(e){setError(e instanceof Error?e.message:"Unable to accept this quotation.");}
    finally{setWorkingId("");}
  }

  return <section className="feature-page">
    <p className="eyebrow">QUOTATION WORKSPACE</p>
    <div className="feature-heading"><div><h1>Compare quotations</h1><p>Review itemised provider quotations, request advisory AI analysis and choose whether to accept.</p></div><button className="secondary-button" onClick={()=>{void loadRepairs();void loadQuotations();}} disabled={loading}>Refresh</button></div>
    {error&&<div className="alert" role="alert">{error}</div>}
    {notice&&<div className="success-alert" role="status">{notice}</div>}
    <section className="panel quotation-selector">
      <label>Repair request<select value={repairId} onChange={e=>setRepairId(e.target.value)}><option value="">Choose a repair request</option>{repairs.map(r=><option key={r.id} value={r.id}>{r.faultDetails.faultDescription} · {r.status}</option>)}</select></label>
      {repairs.length===0&&!loading&&<p className="muted">Create a repair request first. Provider quotations are linked to a repair request.</p>}
    </section>
    <div className="quotation-list">
      {loading?<p className="muted">Loading quotations…</p>:!repairId?<></>:quotations.length===0?<div className="empty-state compact"><h3>No quotations available</h3><p>Quotations submitted by matched providers for this repair request will appear here.</p></div>:
      quotations.map(quote=><article className="panel quotation-card" key={quote.id}>
        <div className="quotation-title"><div><p className="eyebrow">PROVIDER QUOTATION</p><h2>{quote.status}</h2><small>{quote.createdAt}</small></div><strong className="quotation-total">{money(quote.total,quote.currency)}</strong></div>
        <div className="quotation-breakdown"><span>Subtotal <strong>{money(quote.subtotal,quote.currency)}</strong></span><span>Tax <strong>{money(quote.tax,quote.currency)}</strong></span><span>Total <strong>{money(quote.total,quote.currency)}</strong></span></div>
        <h3>Itemised work</h3>
        <div className="quotation-items">{quote.items.map(item=><div key={item.id}><span><strong>{item.kind}</strong> · {item.description}<small>{item.quantity} × {money(item.unitPrice,quote.currency)}</small></span><strong>{money(item.lineTotal,quote.currency)}</strong></div>)}</div>
        {quote.aiAnalysis&&<details className="ai-analysis"><summary>AI quotation analysis</summary><pre>{analysisText(quote.aiAnalysis)}</pre></details>}
        <div className="quotation-actions">
          <button className="secondary-button" disabled={workingId===quote.id} onClick={()=>void analyze(quote.id)}>{workingId===quote.id?"Working…":"Analyze quotation"}</button>
          {quote.status==="SUBMITTED"&&<button className="primary-button" disabled={workingId===quote.id} onClick={()=>void accept(quote.id)}>Accept quotation</button>}
        </div>
        <p className="muted">AI analysis is advisory only. Acceptance is a separate customer action and is recorded by Quotation Service.</p>
      </article>)}
    </div>
  </section>;
}
