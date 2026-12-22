import "./style.css";
import { supabase, isSupabaseConfigured } from "./supabase.js";

const statusBanner = document.getElementById("status-banner");
const sessionBar = document.getElementById("session-bar");
const userEmailEl = document.getElementById("user-email");
const signOutBtn = document.getElementById("sign-out-btn");

const authView = document.getElementById("auth-view");
const authForm = document.getElementById("auth-form");
const emailInput = document.getElementById("email-input");
const authSubmitBtn = document.getElementById("auth-submit-btn");

const vaultView = document.getElementById("vault-view");
const formHeading = document.getElementById("form-heading");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const promptForm = document.getElementById("prompt-form");
const promptIdInput = document.getElementById("prompt-id");
const promptTitleInput = document.getElementById("prompt-title");
const promptCategoryInput = document.getElementById("prompt-category");
const promptTextInput = document.getElementById("prompt-text");
const promptNotesInput = document.getElementById("prompt-notes");
const savePromptBtn = document.getElementById("save-prompt-btn");

const promptCountEl = document.getElementById("prompt-count");
const searchInput = document.getElementById("search-input");
const emptyStateEl = document.getElementById("empty-state");
const emptyStateTextEl = document.getElementById("empty-state-text");
const promptListEl = document.getElementById("prompt-list");

let currentUser = null;
let prompts = [];
let searchQuery = "";

function showStatus(message) {
  if (!message) {
    statusBanner.hidden = true;
    statusBanner.textContent = "";
    return;
  }
  statusBanner.textContent = message;
  statusBanner.hidden = false;
}

function resetForm() {
  promptIdInput.value = "";
  promptTitleInput.value = "";
  promptCategoryInput.value = "Direction";
  promptTextInput.value = "";
  promptNotesInput.value = "";
  formHeading.textContent = "New prompt";
  savePromptBtn.textContent = "Save prompt";
  cancelEditBtn.hidden = true;
}

function formatDate(isoString) {
  if (!isoString) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

function getFilteredPrompts() {
  if (!searchQuery) return prompts;
  return prompts.filter((item) => {
    const haystack = [
      item.title || "",
      item.category || "",
      item.prompt_text || "",
      item.notes || "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(searchQuery);
  });
}

function renderPrompts() {
  promptListEl.innerHTML = "";
  const total = prompts.length;
  const visible = getFilteredPrompts();

  if (searchQuery && total > 0) {
    promptCountEl.textContent = `Showing ${visible.length} of ${total}`;
  } else {
    promptCountEl.textContent = total === 1 ? "1 prompt" : `${total} prompts`;
  }

  if (total === 0) {
    emptyStateTextEl.textContent =
      "No prompts saved yet. Create your first prompt above and it will be waiting here whenever you sign back in.";
    emptyStateEl.hidden = false;
  } else if (visible.length === 0) {
    emptyStateTextEl.textContent = `No saved prompts match "${searchInput.value.trim()}".`;
    emptyStateEl.hidden = false;
  } else {
    emptyStateEl.hidden = true;
  }

  for (const item of visible) {
    const li = document.createElement("li");
    li.className = "prompt-item";

    const head = document.createElement("div");
    head.className = "prompt-head";

    const title = document.createElement("h3");
    title.className = "prompt-title";
    title.textContent = item.title;

    const category = document.createElement("span");
    category.className = "prompt-category";
    category.textContent = item.category || "Direction";

    head.append(title, category);

    const body = document.createElement("p");
    body.className = "prompt-body";
    body.textContent = item.prompt_text;

    li.append(head, body);

    if (item.notes && item.notes.trim()) {
      const notes = document.createElement("p");
      notes.className = "prompt-notes";
      notes.textContent = `Notes: ${item.notes}`;
      li.append(notes);
    }

    const footer = document.createElement("div");
    footer.className = "prompt-footer";

    const dateEl = document.createElement("span");
    dateEl.className = "muted";
    dateEl.textContent = formatDate(item.created_at);

    const actions = document.createElement("div");
    actions.className = "prompt-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-secondary";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEdit(item));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-secondary";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deletePrompt(item.id));

    actions.append(editBtn, deleteBtn);
    footer.append(dateEl, actions);
    li.append(footer);

    promptListEl.append(li);
  }
}

function startEdit(item) {
  promptIdInput.value = item.id;
  promptTitleInput.value = item.title;
  promptCategoryInput.value = item.category || "Direction";
  promptTextInput.value = item.prompt_text;
  promptNotesInput.value = item.notes || "";
  formHeading.textContent = "Edit prompt";
  savePromptBtn.textContent = "Update prompt";
  cancelEditBtn.hidden = false;
  promptTitleInput.focus();
  showStatus("Editing saved prompt.");
}

async function loadPrompts() {
  if (!supabase || !currentUser) return;

  const { data, error } = await supabase
    .from("prompts")
    .select("id, title, category, prompt_text, notes, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    showStatus(`Could not load prompts: ${error.message}`);
    return;
  }

  prompts = data || [];
  renderPrompts();
}

async function deletePrompt(id) {
  if (!supabase || !currentUser) return;

  const { error } = await supabase.from("prompts").delete().eq("id", id);
  if (error) {
    showStatus(`Could not delete prompt: ${error.message}`);
    return;
  }

  if (promptIdInput.value === id) {
    resetForm();
  }
  prompts = prompts.filter((p) => p.id !== id);
  renderPrompts();
  showStatus("Prompt deleted.");
}

function setSignedInUI(user) {
  currentUser = user;
  if (user) {
    authView.hidden = true;
    vaultView.hidden = false;
    sessionBar.hidden = false;
    userEmailEl.textContent = user.email || "Signed in";
    loadPrompts();
  } else {
    prompts = [];
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    renderPrompts();
    resetForm();
    authView.hidden = false;
    vaultView.hidden = true;
    sessionBar.hidden = true;
    userEmailEl.textContent = "";
  }
}

if (searchInput) {
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderPrompts();
  });
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;

  const email = emailInput.value.trim();
  if (!email) {
    showStatus("Please enter a valid email address.");
    return;
  }

  authSubmitBtn.disabled = true;
  showStatus("Sending magic link...");

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: window.location.origin,
    },
  });

  authSubmitBtn.disabled = false;

  if (error) {
    showStatus(`Could not send magic link: ${error.message}`);
    return;
  }

  showStatus(`Magic link sent to ${email}. Check your inbox and open the link to sign in.`);
  emailInput.value = "";
});

signOutBtn.addEventListener("click", async () => {
  if (!supabase) return;
  signOutBtn.disabled = true;
  const { error } = await supabase.auth.signOut();
  signOutBtn.disabled = false;
  if (error) {
    showStatus(`Sign-out error: ${error.message}`);
    return;
  }
  showStatus("You have been signed out.");
});

cancelEditBtn.addEventListener("click", () => {
  resetForm();
  showStatus("");
});

promptForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase || !currentUser) return;

  const title = promptTitleInput.value.trim();
  const category = promptCategoryInput.value;
  const prompt_text = promptTextInput.value.trim();
  const notes = promptNotesInput.value.trim();
  const editingId = promptIdInput.value;

  if (!title || !prompt_text) {
    showStatus("Please add both a title and prompt text.");
    return;
  }

  savePromptBtn.disabled = true;

  if (editingId) {
    const { data, error } = await supabase
      .from("prompts")
      .update({ title, category, prompt_text, notes })
      .eq("id", editingId)
      .select("id, title, category, prompt_text, notes, created_at")
      .single();

    savePromptBtn.disabled = false;

    if (error) {
      showStatus(`Could not update prompt: ${error.message}`);
      return;
    }

    prompts = prompts.map((p) => (p.id === editingId ? data : p));
    renderPrompts();
    resetForm();
    showStatus("Prompt updated.");
    return;
  }

  const { data, error } = await supabase
    .from("prompts")
    .insert({ title, category, prompt_text, notes })
    .select("id, title, category, prompt_text, notes, created_at")
    .single();

  savePromptBtn.disabled = false;

  if (error) {
    showStatus(`Could not save prompt: ${error.message}`);
    return;
  }

  prompts = [data, ...prompts];
  renderPrompts();
  resetForm();
  showStatus("Prompt saved.");
});

async function init() {
  if (!isSupabaseConfigured || !supabase) {
    showStatus(
      "Supabase environment variables are not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY."
    );
    authSubmitBtn.disabled = true;
    return;
  }

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    showStatus(`Session check failed: ${error.message}`);
  }

  setSignedInUI(session?.user ?? null);

  supabase.auth.onAuthStateChange((_event, nextSession) => {
    setSignedInUI(nextSession?.user ?? null);
  });
}

init();
