import {useState} from "react";
import type {FormEvent} from "react";
import {conversationApi} from "../api/client";
import {useAuth} from "../auth/AuthContext";

type Message={role:"user"|"assistant";content:string};

export function AssistantPage(){
  const {token}=useAuth();
  const [conversationId,setConversationId]=useState("");
  const [messages,setMessages]=useState<Message[]>([]);
  const [question,setQuestion]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  async function submit(event:FormEvent){
    event.preventDefault();
    const prompt=question.trim();
    if(!token||!prompt||busy)return;
    setBusy(true);setError("");setQuestion("");
    setMessages(current=>[...current,{role:"user",content:prompt}]);
    try{
      let id=conversationId;
      if(!id){
        const created=await conversationApi.create(token);
        id=created.conversationId;
        setConversationId(id);
      }
      const response=await conversationApi.ask(id,prompt,token);
      setMessages(current=>[...current,{role:"assistant",content:response.answer}]);
    }catch(e){
      setError(e instanceof Error?e.message:"The assistant could not answer. Please try again.");
      setQuestion(prompt);
      setMessages(current=>current.filter((message,index)=>!(index===current.length-1&&message.role==="user"&&message.content===prompt)));
    }finally{setBusy(false);}
  }

  return <section className="feature-page assistant-page">
    <p className="eyebrow">CUSTOMER WORKSPACE</p>
    <div className="feature-heading"><div><h1>FixForward assistant</h1><p>Ask a question and continue the conversation. Conversation history is private to your authenticated customer account.</p></div></div>
    <div className="assistant-disclaimer">The assistant may make mistakes. Verify safety-critical advice with a qualified technician. It cannot change bookings, quotations, warranties or product records.</div>
    {error&&<div className="alert" role="alert">{error}</div>}
    <section className="panel assistant-transcript" aria-label="Conversation">
      {messages.length===0?<div className="empty-state compact"><h2>How can I help?</h2><p>Ask a general question about appliance care, troubleshooting or your next repair step.</p></div>:
        messages.map((message,index)=><article className={"assistant-message "+message.role} key={index}><strong>{message.role==="user"?"You":"FixForward assistant"}</strong><p>{message.content}</p></article>)}
      {busy&&<p className="muted" role="status">Thinking…</p>}
    </section>
    <form className="panel assistant-composer" onSubmit={submit}>
      <label htmlFor="assistant-question">Your question</label>
      <textarea id="assistant-question" rows={3} maxLength={2000} required value={question} onChange={event=>setQuestion(event.target.value)} placeholder="What should I check before arranging a repair?"/>
      <div className="assistant-composer-footer"><small className="muted">{question.length}/2000 characters</small><button className="primary-button" disabled={busy||!question.trim()||!token}>{busy?"Sending…":"Send question"}</button></div>
    </form>
    {conversationId&&<p className="muted assistant-session">Conversation saved to your account. Reloading the page starts a new conversation.</p>}
  </section>;
}
