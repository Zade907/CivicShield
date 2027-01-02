import { useEffect, useState } from "react"
import App from "./App"
import "./portal.css"

const apiOrigin = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? location.protocol + "//" + location.hostname + ":8000" : location.origin)
const sessionUrl = new URL("/api/session/", apiOrigin)
const path = location.pathname.replace(/\/$/, "")
const signup = ["/signup", "/api/signup"].includes(path)
const loginPage = ["/login", "/api/login"].includes(path)

async function session(options = {}) {
  const response = await fetch(sessionUrl, { credentials: "include", ...options })
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Cannot contact the account service. Check that Django is running, then try again.")
  }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || "Your session expired. Please try again.")
  return data
}

export default function Portal() {
  const [username, setUsername] = useState(undefined)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    session().then(data => {
      if (!active) return
      setUsername(data.username)
      if (!data.username && path === "/feed") location.replace("/login")
    }).catch(() => {
      if (active && path === "/feed") setError("Cannot load your session. Refresh to try again.")
    })
    return () => { active = false }
  }, [])

  async function submit(event) {
    event.preventDefault()
    const body = new FormData(event.currentTarget)
    const action = body.get("action")
    setBusy(true)
    setError("")
    try {
      const { csrf } = await session()
      await session({ method: "POST", headers: { "X-CSRFToken": csrf }, body })
      location.assign(action === "logout" ? "/" : "/feed")
    } catch (cause) {
      setError(cause instanceof TypeError ? "Cannot reach Django. Please try again." : cause.message)
      setBusy(false)
    }
  }

  const home = !path
  return <div className="portal">
    <header className="portal-nav">
      <a className="wordmark" href="/">Civic<span>Shield</span></a>
      <nav>{username ? <><a href="/feed">Grievance feed</a>
        <form onSubmit={submit}><input type="hidden" name="action" value="logout" />
          <button disabled={busy}>Log out</button></form></> :
        <><a href="/login">Log in</a><a className="nav-join" href="/signup">Sign up</a></>}</nav>
    </header>
    {error && <p role="alert" className="portal-error">{error}</p>}
    {home ? <main className="portal-hero">
      <div><h1>Your city.<br /><em>Your voice.</em></h1>
        <p>From broken streetlights to missed waste collections, report the civic issues affecting your neighbourhood.</p>
        <a className="portal-action" href={username ? "/feed" : "/signup"}>{username ? "Open grievance feed" : "Create a reporter account"} →</a>
      </div>
      <div className="city-grid" aria-hidden="true"><span>⌖</span></div>
    </main> : loginPage || signup ? <main className="portal-account">
      <h1>{signup ? "Create your account" : "Welcome back"}</h1>
      <p>{signup ? "Register as a CivicShield reporter." : "Log in to CivicShield."}</p>
      <form onSubmit={submit}>
        <input type="hidden" name="action" value={signup ? "signup" : "login"} />
        <label>Username<input required autoComplete="username" name="username" maxLength={150} /></label>
        <label>Password<input required type="password" name={signup ? "password1" : "password"} autoComplete={signup ? "new-password" : "current-password"} /></label>
        {signup && <label>Confirm password<input required type="password" name="password2" autoComplete="new-password" /></label>}
        <button className="portal-action" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Log in"}</button>
      </form>
      <p>{signup ? "Already registered? " : "New to CivicShield? "}<a href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</a></p>
    </main> : path === "/feed" ? username ? <App /> : <p role="status">Checking session…</p> :
      <main className="portal-account"><h1>Page not found</h1><a href="/">Return home</a></main>}
  </div>
}
