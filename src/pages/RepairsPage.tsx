import {useCallback,useEffect,useState,type FormEvent} from "react";
import {bookingJobApi,documentApi,productApi,repairApi,type CustomerBookingSummary,type CreateRepairRequestInput,type DocumentRecord,type ProductRecord,type RepairRequestRecord} from "../api/client";
import {useAuth} from "../auth/AuthContext";
import {DescriptionLimit} from "../components/DescriptionLimit";
import {countWords,MAX_DESCRIPTION_WORDS} from "../utils/wordLimit";

export function RepairsPage() {
  const {token}=useAuth();
  const [products,setProducts]=useState<ProductRecord[]>([]);
  const [requests,setRequests]=useState<RepairRequestRecord[]>([]);
  const [bookings,setBookings]=useState<CustomerBookingSummary[]>([]);
  const [bookingLoadError,setBookingLoadError]=useState("");
  const [repairDocuments,setRepairDocuments]=useState<DocumentRecord[]>([]);
  const [selectedAttachmentIds,setSelectedAttachmentIds]=useState<string[]>([]);
  const [documentLoadError,setDocumentLoadError]=useState("");
  const [productId,setProductId]=useState("");
  const [faultDescription,setFaultDescription]=useState("");
  const [errorCode,setErrorCode]=useState("");
  const [additionalInformation,setAdditionalInformation]=useState("");
  const [appointmentStart,setAppointmentStart]=useState("");
  const [appointmentEnd,setAppointmentEnd]=useState("");
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [selected,setSelected]=useState<RepairRequestRecord|null>(null);

  const load=useCallback(async()=>{
    if(!token)return;
    setLoading(true);setError("");
    try{
      const [ownedProducts,history]=await Promise.all([productApi.list(token),repairApi.list(token)]);
      setProducts(ownedProducts);setRequests(history);
      try{
        setBookings(await bookingJobApi.customerBookings(token));
        setBookingLoadError("");
      }catch(e){
        setBookings([]);
        setBookingLoadError(e instanceof Error?e.message:"Unable to load booking progress.");
      }
      if(ownedProducts.length)setProductId(current=>current||ownedProducts[0].id);
      try{
        const documents=await documentApi.list(token);
        setRepairDocuments(documents.filter(doc=>
          (doc.documentType==="REPAIR_PHOTO"||doc.documentType==="REPAIR_VIDEO")
          && doc.uploadStatus==="COMPLETED"));
        setDocumentLoadError("");
      }catch(e){
        setRepairDocuments([]);
        setDocumentLoadError(e instanceof Error?e.message:"Unable to load uploaded repair attachments.");
      }
    }catch(e){setError(e instanceof Error?e.message:"Unable to load repair requests.");}
    finally{setLoading(false);}
  },[token]);

  useEffect(()=>{void load();},[load]);

  async function submit(event:FormEvent){
    event.preventDefault();if(!token)return;
    setSaving(true);setError("");setNotice("");setSelected(null);
    try{
      const appointmentStartInstant=new Date(appointmentStart).getTime();
      const appointmentEndInstant=new Date(appointmentEnd).getTime();
      if(countWords(faultDescription)>MAX_DESCRIPTION_WORDS||countWords(additionalInformation)>MAX_DESCRIPTION_WORDS){
        throw new Error("Description fields must not exceed 300 words.");
      }
      if(!Number.isFinite(appointmentStartInstant)||!Number.isFinite(appointmentEndInstant)
        ||appointmentStartInstant<=Date.now()||appointmentEndInstant<=appointmentStartInstant){
        throw new Error("Choose a future appointment window with an end after its start.");
      }
      const payload:CreateRepairRequestInput={
        productId,
        requestedAppointmentStart:new Date(appointmentStartInstant).toISOString(),
        requestedAppointmentEnd:new Date(appointmentEndInstant).toISOString(),
        faultDetails:{
          faultDescription:faultDescription.trim(),
          errorCode:errorCode.trim()||null,
          additionalInformation:additionalInformation.trim()||null
        }
      };
      if(selectedAttachmentIds.length)payload.attachmentDocumentIds=selectedAttachmentIds;
      const created=await repairApi.create(payload,token);
      setNotice("Repair request submitted. The service has confirmed request "+created.id+". Its assessment and matching status will update through the backend workflow.");
      setFaultDescription("");setErrorCode("");setAdditionalInformation("");setSelectedAttachmentIds([]);
      setAppointmentStart("");setAppointmentEnd("");
      await load();
    }catch(e){setError(e instanceof Error?e.message:"Unable to submit the repair request.");}
    finally{setSaving(false);}
  }

  async function openRequest(id:string){
    if(!token)return;
    setError("");setSelected(null);
    try{setSelected(await repairApi.get(id,token));}
    catch(e){setError(e instanceof Error?e.message:"Unable to load this repair request.");}
  }

  return <section className="feature-page">
    <p className="eyebrow">REPAIR WORKSPACE</p>
    <div className="feature-heading"><div><h1>Repair requests</h1><p>Submit a product fault and follow its AI assessment and repair workflow.</p></div><button className="secondary-button" onClick={()=>void load()} disabled={loading}>Refresh</button></div>
    {error&&<div className="alert" role="alert">{error}</div>}
    {notice&&<div className="success-alert" role="status">{notice}</div>}
    <div className="product-workspace">
      <section className="panel">
        <p className="eyebrow">NEW REQUEST</p><h2>Describe the problem</h2>
        {products.length===0&&!loading?<div className="empty-state compact"><h3>Register a product first</h3><p>A repair request must reference a product owned by your customer account.</p></div>:
        <form className="product-form" onSubmit={submit} noValidate>
          <label>Product<select required value={productId} onChange={e=>setProductId(e.target.value)}><option value="">Choose a product</option>{products.map(p=><option value={p.id} key={p.id}>{p.name} · {p.serialNumber}</option>)}</select></label>
          <label>Fault description<textarea aria-label="Fault description" required value={faultDescription} onChange={e=>setFaultDescription(e.target.value)} placeholder="Describe what is wrong with your product"/><DescriptionLimit value={faultDescription}/></label>
          <div className="form-two"><label>Requested appointment start<input required type="datetime-local" min={new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)} value={appointmentStart} onChange={e=>setAppointmentStart(e.target.value)}/></label><label>Requested appointment end<input required type="datetime-local" min={appointmentStart||undefined} value={appointmentEnd} onChange={e=>setAppointmentEnd(e.target.value)}/></label></div>
          <label>Error code <span className="muted">(optional)</span><input maxLength={100} value={errorCode} onChange={e=>setErrorCode(e.target.value)} placeholder="If the product displays an error code"/></label>
          <label>Additional information <span className="muted">(optional)</span><textarea aria-label="Additional information" value={additionalInformation} onChange={e=>setAdditionalInformation(e.target.value)} placeholder="Sounds, symptoms, when the issue started…"/><DescriptionLimit value={additionalInformation}/></label>
          <div className="attachment-picker"><strong>Repair photos and videos <span className="muted">(optional)</span></strong>
            {documentLoadError&&<p className="muted">Uploaded attachments could not be loaded: {documentLoadError}</p>}
            {repairDocuments.length===0?<p className="muted">Upload completed REPAIR_PHOTO or REPAIR_VIDEO documents in Documents first.</p>:
              repairDocuments.map(doc=><label className="attachment-option" key={doc.id}><input type="checkbox" checked={selectedAttachmentIds.includes(doc.id)} onChange={e=>setSelectedAttachmentIds(current=>e.target.checked?[...current,doc.id]:current.filter(id=>id!==doc.id))}/><span>{doc.originalFileName}<small>{doc.documentType.replaceAll("_"," ")}</small></span></label>)}
          </div>
          <button className="primary-button" disabled={saving||!productId}>{saving?"Submitting…":"Submit repair request"}</button>
        </form>}
        <p className="muted">Product ownership is verified by Repair Request Service before it saves your request. Only completed, customer-owned repair photo/video documents can be attached; Repair Request Service verifies every reference before saving.</p>
      </section>
      <section className="panel">
        <p className="eyebrow">YOUR HISTORY</p><h2>Repair request history</h2>
        {loading?<p className="muted">Loading requests…</p>:requests.length===0?<div className="empty-state compact"><h3>No repair requests yet</h3><p>Submitted requests will appear here after the service confirms them.</p></div>:
        <div className="history-list">{requests.map(request=><article key={request.id}>
          <strong>{request.status}</strong><span>{request.faultDetails.faultDescription}</span><small>{new Date(request.createdAt).toLocaleString()}</small>
          <button className="text-button" onClick={()=>void openRequest(request.id)}>View details</button>
        </article>)}</div>}
        <div className="booking-progress-section">
          <div className="panel-heading"><h2>Bookings and repair progress</h2><span className="muted">{bookings.length} booking(s)</span></div>
          {bookingLoadError&&<div className="alert" role="alert">Booking progress is unavailable: {bookingLoadError}</div>}
          {!bookingLoadError&&bookings.length===0&&<p className="muted">Accepted quotations that become bookings will appear here with their latest repair-job status.</p>}
          {bookings.length>0&&<div className="booking-progress-list">{bookings.map(booking=><article className="booking-progress-card" key={booking.bookingId}>
            <div className="booking-progress-title"><div><strong>Booking {booking.bookingId.slice(0,8)}</strong><small>Repair request {booking.repairRequestId.slice(0,8)}</small></div><span className="booking-status">{booking.bookingStatus.replaceAll("_"," ")}</span></div>
            <div className="booking-progress-grid">
              <div><span>Appointment</span><strong>{booking.appointmentDate?new Date(booking.appointmentDate+"T00:00:00").toLocaleDateString():"Not scheduled"}</strong></div>
              <div><span>Time slot</span><strong>{booking.timeSlot||"Not scheduled"}</strong></div>
              <div><span>Repair job</span><strong>{booking.repairJob?.status?.replaceAll("_"," ")||"Not created yet"}</strong></div>
              <div><span>Last updated</span><strong>{new Date(booking.updatedAt).toLocaleString()}</strong></div>
            </div>
          </article>)}</div>}
        </div>
      </section>
    </div>
    {selected&&<section className="panel passport-panel"><p className="eyebrow">REPAIR REQUEST DETAILS</p><h2>{selected.faultDetails.faultDescription}</h2>
      <div className="passport-grid"><div><span>Status</span><strong>{selected.status}</strong></div><div><span>Product ID</span><strong>{selected.productId}</strong></div><div><span>Error code</span><strong>{selected.faultDetails.errorCode||"Not provided"}</strong></div><div><span>Attachments</span><strong>{selected.attachmentDocumentIds.length}</strong></div></div>
      <p>{selected.faultDetails.additionalInformation||"No additional information provided."}</p>
      <p className="muted">Request {selected.id}. Matching is controlled by the backend and cannot begin until the mandatory AI assessment succeeds.</p>
    </section>}
  </section>;
}
