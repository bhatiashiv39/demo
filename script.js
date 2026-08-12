// ==========================================
// Delhi Brew Café + Supabase configuration
// ==========================================
// Replace these two placeholders with the values from:
// Supabase Dashboard -> Project Settings -> API
const SUPABASE_URL = "https://aoztvinehxtrisghtxmb.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_L0icTPSS3X2OiK8BdHonKg_PaKbldvx";

const supabaseConfigured =
  !SUPABASE_URL.includes("YOUR_SUPABASE") &&
  !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");

const supabaseClient = supabaseConfigured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

$("#year").textContent = new Date().getFullYear();

const nav = $("#nav");
$("#menuToggle").addEventListener("click", () => nav.classList.toggle("open"));
$$(".nav a").forEach(link => link.addEventListener("click", () => nav.classList.remove("open")));

// -------------------------
// Contact form validation
// -------------------------
function setError(id, message) {
  $(`#${id}Error`).textContent = message || "";
}

function validateContactForm() {
  const name = $("#name").value.trim();
  const phone = $("#contactNumber").value.trim().replace(/\s+/g, "");
  const email = $("#email").value.trim();
  const message = $("#message").value.trim();
  let valid = true;

  setError("name", "");
  setError("contactNumber", "");
  setError("email", "");
  setError("message", "");

  if (name.length < 2) {
    setError("name", "Please enter your name.");
    valid = false;
  } else if (name.length > 80) {
    setError("name", "Name is too long.");
    valid = false;
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    setError("contactNumber", "Enter a valid 10-digit Indian mobile number.");
    valid = false;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    setError("email", "Enter a valid email address.");
    valid = false;
  }

  if (message.length < 5) {
    setError("message", "Message must contain at least 5 characters.");
    valid = false;
  } else if (message.length > 1000) {
    setError("message", "Message cannot exceed 1000 characters.");
    valid = false;
  }

  return valid;
}

$("#contactForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = $("#contactStatus");
  status.textContent = "";

  if (!validateContactForm()) return;

  if (!supabaseClient) {
    status.textContent = "Supabase is not configured yet. Add your project URL and anon key in script.js.";
    return;
  }

  const submitButton = event.currentTarget.querySelector("button[type='submit']");
  submitButton.disabled = true;
  submitButton.textContent = "Sending...";

  const payload = {
    name: $("#name").value.trim(),
    contact_number: $("#contactNumber").value.trim().replace(/\s+/g, ""),
    email: $("#email").value.trim().toLowerCase(),
    message: $("#message").value.trim()
  };

  const { error } = await supabaseClient.from("contact_queries").insert([payload]);

  if (error) {
    console.error(error);
    status.textContent = "Could not send your query. Please try again.";
  } else {
    status.textContent = "Thanks! Your query has been sent.";
    event.currentTarget.reset();
  }

  submitButton.disabled = false;
  submitButton.textContent = "Send query";
});

// -------------------------
// Authentication modal
// Email: password auth
// Phone: OTP auth
// -------------------------
let authMode = "login";
let authMethod = "email";

function openAuth(mode = "login") {
  authMode = mode;
  $("#authModal").classList.add("open");
  $("#authModal").setAttribute("aria-hidden", "false");
  updateAuthUI();
}

function closeAuth() {
  $("#authModal").classList.remove("open");
  $("#authModal").setAttribute("aria-hidden", "true");
  $("#authStatus").textContent = "";
  $("#authIdentifierError").textContent = "";
  $("#authPasswordError").textContent = "";
  $("#authForm").reset();
}

$("#loginBtn").addEventListener("click", () => openAuth("login"));
$("#signupBtn").addEventListener("click", () => openAuth("signup"));
$("#closeAuth").addEventListener("click", closeAuth);

$("#authModal").addEventListener("click", (event) => {
  if (event.target === $("#authModal")) closeAuth();
});

$("#authSwitch").addEventListener("click", () => {
  authMode = authMode === "login" ? "signup" : "login";
  updateAuthUI();
});

$$(".auth-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    authMethod = tab.dataset.method;
    updateAuthUI();
  });
});

function updateAuthUI() {
  const signup = authMode === "signup";
  const phone = authMethod === "phone";

  $("#authEyebrow").textContent = signup ? "Create your account" : "Welcome back";
  $("#authTitle").textContent = signup ? "Sign up" : "Log in";
  $("#authSubtitle").textContent = phone
    ? "We'll send a one-time verification code."
    : "Use your email and password.";
  $("#authLabel").textContent = phone ? "Phone number" : "Email";
  $("#authIdentifier").type = phone ? "tel" : "email";
  $("#authIdentifier").placeholder = phone ? "+91 7015554930" : "you@example.com";
  $("#authIdentifier").inputMode = phone ? "tel" : "email";
  $("#authIdentifier").autocomplete = phone ? "tel" : "email";
  $("#passwordWrap").style.display = phone ? "none" : "block";
  $("#authSubmit").textContent = phone
    ? (signup ? "Send sign-up OTP" : "Send login OTP")
    : (signup ? "Create account" : "Log in");
  $("#authSwitch").textContent = signup
    ? "Already have an account? Log in"
    : "Need an account? Sign up";

  $$(".auth-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.method === authMethod));
}

function validateAuth() {
  const identifier = $("#authIdentifier").value.trim();
  const password = $("#authPassword").value;
  const phone = authMethod === "phone";
  let valid = true;

  $("#authIdentifierError").textContent = "";
  $("#authPasswordError").textContent = "";
  $("#authStatus").textContent = "";

  if (phone) {
    const normalized = identifier.replace(/[^\d+]/g, "");
    if (!/^\+91[6-9]\d{9}$/.test(normalized)) {
      $("#authIdentifierError").textContent = "Use Indian format: +91 followed by 10 digits.";
      valid = false;
    }
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(identifier)) {
    $("#authIdentifierError").textContent = "Enter a valid email address.";
    valid = false;
  }

  if (!phone && password.length < 6) {
    $("#authPasswordError").textContent = "Password must be at least 6 characters.";
    valid = false;
  }

  return valid;
}

$("#authForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!validateAuth()) return;

  if (!supabaseClient) {
    $("#authStatus").textContent = "Supabase is not configured yet. Add your project URL and anon key in script.js.";
    return;
  }

  const button = $("#authSubmit");
  const identifier = $("#authIdentifier").value.trim();
  const password = $("#authPassword").value;
  button.disabled = true;
  $("#authStatus").textContent = "Please wait...";

  try {
    let result;

    if (authMethod === "email") {
      if (authMode === "signup") {
        result = await supabaseClient.auth.signUp({
          email: identifier.toLowerCase(),
          password
        });
      } else {
        result = await supabaseClient.auth.signInWithPassword({
          email: identifier.toLowerCase(),
          password
        });
      }
    } else {
      const phone = identifier.replace(/[^\d+]/g, "");
      result = await supabaseClient.auth.signInWithOtp({
        phone,
        options: { shouldCreateUser: authMode === "signup" }
      });
    }

    if (result.error) throw result.error;

    $("#authStatus").textContent = authMethod === "phone"
      ? "OTP sent. Check your phone and verify it in Supabase."
      : (authMode === "signup"
        ? "Account created. Check your email if email confirmation is enabled."
        : "Logged in successfully.");

    if (authMethod === "email" && authMode === "login") {
      setTimeout(closeAuth, 900);
    }
  } catch (error) {
    console.error(error);
    $("#authStatus").textContent = friendlyAuthError(error);
  } finally {
    button.disabled = false;
  }
});

function friendlyAuthError(error) {
  const message = (error?.message || "").toLowerCase();
  if (message.includes("invalid login credentials")) return "Email or password is incorrect.";
  if (message.includes("user already registered")) return "This email is already registered. Try logging in.";
  if (message.includes("rate limit")) return "Too many attempts. Please wait and try again.";
  return error?.message || "Authentication failed. Please try again.";
}

// Log the current auth state and expose a tiny helper for debugging.
// Never put the service_role key in this file.
if (supabaseClient) {
  supabaseClient.auth.getSession().then(({ data }) => {
    console.log("Supabase session:", data.session ? "active" : "none");
  });

  supabaseClient.auth.onAuthStateChange((event, session) => {
    console.log("Auth event:", event);
    if (session) {
      $("#loginBtn").textContent = "Account";
      $("#signupBtn").style.display = "none";
    } else {
      $("#loginBtn").textContent = "Log in";
      $("#signupBtn").style.display = "";
    }
  });
}
