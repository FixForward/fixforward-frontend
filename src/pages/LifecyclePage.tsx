import {useEffect,useState,type FormEvent} from "react";
import {lifecycleApi,productApi,type LifecycleAssessmentRecord,type LifecycleExplanationRecord,type ProductRecord} from "../api/client";
import {useAuth} from "../auth/AuthContext";

function money(amount:number|null,currency:string|null){
  if(amount===null)return "Not calculated";
  if(!currency)return amount.toFixed(2);
  try{return new Intl.NumberFormat(undefined,{style:"currency",currency}).format(amount);}
  catch{return amount.toFixed(2)+" "+currency;}
}
function toInstant(value:string){
  return value?new Date(value).toISOString():"";
}

export function LifecyclePage(){
  const {token}=useAuth();
  const [products,setProducts]=useState<ProductRecord[]>([]);
  const [productId,setProductId]=useState("");
  const [conditionScore,setConditionScore]=useState("70");
  const [ageYears,setAgeYears]=useState("3");
  const [currency,setCurrency]=useState("INR");
  const [repairAmount,setRepairAmount]=useState("");
  const [repairSource,setRepairSource]=useState("");
  const [repairReference,setRepairReference]=useState("");
  const [repairObservedAt,setRepairObservedAt]=useState("");
  const [replacementAmount,setReplacementAmount]=useState("");
  const [replacementSource,setReplacementSource]=useState("");
  const [replacementReference,setReplacementReference]=useState("");
  const [replacementObservedAt,setReplacementObservedAt]=useState("");
  const [assessment,setAssessment]=useState<LifecycleAssessmentRecord|null>(null);
  const [explanation,setExplanation]=useState<LifecycleExplanationRecord|null>(null);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [explaining,setExplaining]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  useEffect(()=>{
    if(!token)return;
    setLoading(true);
    productApi.list(token).then(result=>{
      setProducts(result);
      if(result.length)setProductId(result[0].id);
    }).catch(e=>setError(e instanceof Error?e.message:"Unable to load your products."))
      .finally(()=>setLoading(false));
  },[token]);

  async function submit(event:FormEvent){
    event.preventDefault();if(!token)return;
    setError("");setNotice("");setAssessment(null);setExplanation(null);
    const repairProvided=repairAmount.trim()!=="";
    const replacementProvided=replacementAmount.trim()!=="";
    if(!productId){setError("Select a product for this assessment.");return;}
    if(repairProvided&&(!repairSource.trim()||!repairObservedAt)){setError("Repair estimate needs its source and observation date.");return;}
    if(replacementProvided&&(!replacementSource.trim()||!replacementObservedAt)){setError("Replacement price needs its source and observation date.");return;}
    if((repairProvided||replacementProvided)&&!/^[A-Z]{3}$/.test(currency)){setError("Currency must be a three-letter uppercase code.");return;}
    setSaving(true);
    try{
      const inputs:NonNullable<Parameters<typeof lifecycleApi.create>[0]["inputs"]>={};
      if(repairProvided)inputs.repairEstimate={
        amount:Number(repairAmount),currency,source:repairSource.trim(),
        sourceReference:repairReference.trim()||undefined,observedAt:toInstant(repairObservedAt)
      };
      if(replacementProvided)inputs.replacementPrice={
        amount:Number(replacementAmount),currency,source:replacementSource.trim(),
        sourceReference:replacementReference.trim()||undefined,observedAt:toInstant(replacementObservedAt)
      };
      const created=await lifecycleApi.create({
        productId,
        conditionScore:Number(conditionScore),
        ageYears:Number(ageYears),
        inputs:Object.keys(inputs).length?inputs:undefined
      },token);
      setAssessment(created);
      setNotice("Lifecycle assessment calculated and saved. Results are deterministic and based only on the supplied evidence.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to create lifecycle assessment.");}
    finally{setSaving(false);}
  }

  async function requestExplanation(){
    if(!token||!assessment)return;
    setExplaining(true);setError("");setNotice("");
    try{
      setExplanation(await lifecycleApi.explain(assessment.id,token));
      setNotice("AI explanation loaded. It does not change the deterministic results.");
    }catch(e){setError((e instanceof Error?e.message:"AI explanation unavailable.")+" The saved deterministic assessment remains available.");}
    finally{setExplaining(false);}
  }

  return <section className="feature-page">
    <p className="eyebrow">LIFECYCLE WORKSPACE</p>
    <div className="feature-heading"><div><h1>Lifecycle decisions</h1><p>Compare evidence-backed repair and replacement outcomes. Missing evidence stays explicitly unevaluated.</p></div></div>
    {error&&<div className="alert" role="alert">{error}</div>}
    {notice&&<div className="success-alert" role="status">{notice}</div>}
    <section className="panel lifecycle-form-panel">
      <p className="eyebrow">NEW ASSESSMENT</p><h2>Product condition and evidence</h2>
      {loading?<p className="muted">Loading products…</p>:products.length===0?<div className="empty-state compact"><h3>Register a product first</h3><p>A lifecycle assessment must belong to a product in your account.</p></div>:
      <form className="product-form" onSubmit={submit}>
        <label>Product<select required value={productId} onChange={e=>setProductId(e.target.value)}>{products.map(p=><option value={p.id} key={p.id}>{p.name} · {p.serialNumber}</option>)}</select></label>
        <div className="form-two"><label>Condition score (0–100)<input type="number" min="0" max="100" step="0.01" required value={conditionScore} onChange={e=>setConditionScore(e.target.value)}/></label><label>Product age (years)<input type="number" min="0" step="0.1" required value={ageYears} onChange={e=>setAgeYears(e.target.value)}/></label></div>
        <div className="form-two"><label>Currency<input maxLength={3} value={currency} onChange={e=>setCurrency(e.target.value.toUpperCase())}/></label><span className="muted evidence-note">Only use currency when you supply sourced financial evidence.</span></div>
        <div className="evidence-group"><h3>Repair estimate (optional)</h3><div className="form-two"><label>Amount<input type="number" min="0" step="0.01" value={repairAmount} onChange={e=>setRepairAmount(e.target.value)} placeholder="0.00"/></label><label>Evidence source<input value={repairSource} onChange={e=>setRepairSource(e.target.value)} placeholder="Provider estimate / quote"/></label></div><div className="form-two"><label>Source reference<input value={repairReference} onChange={e=>setRepairReference(e.target.value)} placeholder="Quote or document reference"/></label><label>Observed at<input type="datetime-local" value={repairObservedAt} onChange={e=>setRepairObservedAt(e.target.value)}/></label></div></div>
        <div className="evidence-group"><h3>Replacement price (optional)</h3><div className="form-two"><label>Amount<input type="number" min="0" step="0.01" value={replacementAmount} onChange={e=>setReplacementAmount(e.target.value)} placeholder="0.00"/></label><label>Evidence source<input value={replacementSource} onChange={e=>setReplacementSource(e.target.value)} placeholder="Retailer quote / supplier"/></label></div><div className="form-two"><label>Source reference<input value={replacementReference} onChange={e=>setReplacementReference(e.target.value)} placeholder="Quote or document reference"/></label><label>Observed at<input type="datetime-local" value={replacementObservedAt} onChange={e=>setReplacementObservedAt(e.target.value)}/></label></div></div>
        <button className="primary-button" disabled={saving}>{saving?"Calculating…":"Calculate lifecycle options"}</button>
      </form>}
    </section>
    {assessment&&<section className="panel passport-panel">
      <p className="eyebrow">DETERMINISTIC ASSESSMENT</p><h2>Lifecycle options</h2>
      <p className="muted">Assessment {assessment.id} · {assessment.currency||"No currency evidence"} · Created {assessment.createdAt}</p>
      <div className="lifecycle-options">{assessment.options.map(option=><article key={option.id}>
        <div className="lifecycle-option-title"><strong>{option.type.replaceAll("_"," ")}</strong><span className={option.feasible?"status-feasible":"status-unavailable"}>{option.feasible?"Evidence available":"Not feasible / insufficient data"}</span></div>
        <div className="lifecycle-metrics"><span>Status <strong>{option.calculationStatus}</strong></span><span>Rank <strong>{option.rank??"—"}</strong></span><span>Score <strong>{option.score??"—"}</strong></span><span>Estimated net value <strong>{money(option.estimatedValue,assessment.currency)}</strong></span></div>
        <p>{option.explanation}</p>
      </article>)}</div>
      <button className="secondary-button" disabled={explaining||!assessment.currency} onClick={()=>void requestExplanation()}>{explaining?"Requesting explanation…":"Explain these results with AI"}</button>
      {explanation&&<div className="ai-explanation"><h3>AI explanation</h3><p>{explanation.summary}</p>{explanation.optionExplanations.map(item=><p key={item.type}><strong>{item.type.replaceAll("_"," ")}:</strong> {item.explanation}</p>)}{explanation.limitations.map((item,index)=><p className="muted" key={index}>{item}</p>)}<small>{explanation.disclaimer}</small></div>}
    </section>}
  </section>;
}
