/* js/auth.js — shared auth utilities */
const API = "http://localhost:5000";

function showAlert(msg, type = "error") {
  const el = document.getElementById("alert");
  el.className = `alert ${type}`;
  el.textContent = msg;
  el.style.display = "flex";
}

function setLoading(on) {
  const btn  = document.getElementById("submitBtn");
  const text = document.getElementById("btnText");
  const spin = document.getElementById("btnLoader");
  btn.disabled = on;
  text.style.display = on ? "none" : "inline";
  spin.style.display = on ? "inline-block" : "none";
}

async function authSubmit({ url, body, onSuccess, errorMsg }) {
  const alert = document.getElementById("alert");
  alert.style.display = "none";
  setLoading(true);
  try {
    const res  = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (data.success) {
      onSuccess(data);
    } else {
      showAlert(data.message || errorMsg);
      setLoading(false);
    }
  } catch {
    showAlert("Cannot reach server. Make sure the backend is running on port 5000.");
    setLoading(false);
  }
}
