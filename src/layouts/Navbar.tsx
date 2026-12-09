import { Link } from 'react-router-dom'

function Navbar() {
  return (
    <nav className="flex items-center justify-between bg-slate-800 px-8 py-4">
      <Link to="/" className="text-2xl font-bold text-white">
        FixForward
      </Link>

      <div className="flex gap-6">
        <Link to="/" className="text-slate-300 hover:text-white">
          Home
        </Link>

        <Link to="/login" className="text-slate-300 hover:text-white">
          Login
        </Link>
      </div>
    </nav>
  )
}

export default Navbar