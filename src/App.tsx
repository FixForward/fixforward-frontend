import { Routes, Route } from 'react-router-dom'
import Navbar from './layouts/Navbar'

function Home() {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white">
          FixForward
        </h1>
        <p className="mt-4 text-lg text-slate-300">
          Repair. Reuse. Renew.
        </p>
        <button className="mt-6 rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700">
          Get Started
        </button>
      </div>
    </div>
  )
}

function Login() {
  return <h1 className="text-3xl font-bold">Login Page</h1>
}

function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </>
  )
}

export default App