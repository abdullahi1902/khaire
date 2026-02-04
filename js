// ---------- ELEMENTS ----------
const loginScreen = document.getElementById("loginScreen");
const container = document.querySelector(".container");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginBtn = document.getElementById("loginBtn");
const registerBtn = document.getElementById("registerBtn");
const loginError = document.getElementById("loginError");

const balanceUSDSpan = document.getElementById("balanceUSD");
const balanceEURSpan = document.getElementById("balanceEUR");
const transactionList = document.getElementById("transaction-list");

const depositAmount = document.getElementById("depositAmount");
const depositCurrency = document.getElementById("depositCurrency");

const exchangeAmount = document.getElementById("exchangeAmount");
const fromCurrency = document.getElementById("fromCurrency");
const toCurrency = document.getElementById("toCurrency");
const exchangeResult = document.getElementById("exchangeResult");

const transferUserInput = document.getElementById("transferUser");
const transferAmountInput = document.getElementById("transferAmount");
const transferCurrency = document.getElementById("transferCurrency");
const transferBtn = document.getElementById("transferBtn");

const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const adminTableBody = document.getElementById("adminTableBody");
const adminLink = document.getElementById("adminLink");
const adminFinanceControls = document.getElementById("adminFinanceControls");

// ---------- ADMIN USER ----------
const adminUsername = "admin";
const adminPassword = "12345";

// ---------- VARIABLES ----------
let currentUser = null;
let balanceUSD = 0;
let balanceEUR = 0;

// ---------- USER STORAGE ----------
function getUsers() { return JSON.parse(localStorage.getItem("users")) || {}; }
function saveUsers(users) { localStorage.setItem("users", JSON.stringify(users)); }

// ---------- CREATE ADMIN IF NOT EXIST ----------
const users = getUsers();
if(!users[adminUsername]){
  users[adminUsername] = {password: adminPassword, usd:0, eur:0, history:[], banned:false};
  saveUsers(users);
}

// ---------- LOAD USER ----------
function loadUser(username){
  const users = getUsers();
  currentUser = username;
  balanceUSD = users[username].usd;
  balanceEUR = users[username].eur;

  document.getElementById("welcomeUser").textContent = "Welcome, " + username;
  loginScreen.style.display = "none";
  container.style.display = "block";

  updateBalance();
  loadHistory();

  if(username === adminUsername){
    adminLink.style.display = "block";
    adminFinanceControls.style.display = "block";
    showSection('admin');
    loadAdminDashboard();
  } else {
    adminLink.style.display = "none";
    adminFinanceControls.style.display = "none";
    showSection('home');
  }
}

// ---------- AUTO LOGIN ----------
const sessionUser = localStorage.getItem("loggedInUser");
if(sessionUser) loadUser(sessionUser);
else container.style.display = "none";

// ---------- REGISTER ----------
registerBtn.onclick = function(){
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  const users = getUsers();

  if(!username || !password){ loginError.textContent="Enter username and password"; return; }
  if(users[username]){ loginError.textContent="User already exists"; return; }

  users[username] = {password, usd:0, eur:0, history:[], banned:false};
  saveUsers(users);

  loginError.style.color="green";
  loginError.textContent="Registered! Now login.";
};

// ---------- LOGIN ----------
loginBtn.onclick = function(){
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  const users = getUsers();

  if(!users[username] || users[username].password !== password){
    loginError.style.color="red";
    loginError.textContent="Wrong username or password";
    return;
  }

  if(users[username].banned){
    loginError.style.color="red";
    loginError.textContent="This account has been banned by admin";
    return;
  }

  localStorage.setItem("loggedInUser", username);
  loadUser(username);
};

// ---------- LOGOUT ----------
function logout(){
  localStorage.removeItem("loggedInUser");
  location.reload();
}

// ---------- BALANCE + HISTORY ----------
function updateBalance(){
  balanceUSDSpan.textContent = balanceUSD.toFixed(2);
  balanceEURSpan.textContent = balanceEUR.toFixed(2);

  const users = getUsers();
  users[currentUser].usd = balanceUSD;
  users[currentUser].eur = balanceEUR;
  saveUsers(users);
}

function addTransaction(text){
  const timestamp = new Date().toLocaleString();
  const fullText = `[${timestamp}] ${text}`;
  const div = document.createElement("div");
  div.className = "transaction-item";
  div.textContent = fullText;
  transactionList.prepend(div);

  const users = getUsers();
  users[currentUser].history.unshift(fullText);
  saveUsers(users);
}

function loadHistory(){
  transactionList.innerHTML="";
  const h = getUsers()[currentUser].history || [];
  h.forEach(t => {
    const div = document.createElement("div");
    div.className = "transaction-item";
    div.textContent = t;
    transactionList.appendChild(div);
  });
}

// ---------- DEPOSIT ----------
document.getElementById("depositBtn").onclick = function(){
  if(currentUser !== adminUsername) return alert("Only admin can deposit");
  const amt = parseFloat(depositAmount.value);
  const cur = depositCurrency.value;
  if(amt>0){
    cur==="USD"?balanceUSD+=amt:balanceEUR+=amt;
    addTransaction(`💵 Admin Deposited ${amt} ${cur}`);
    updateBalance();
    depositAmount.value="";
  }
};

// ---------- WITHDRAW ----------
document.getElementById("withdrawBtn").onclick = function(){
  if(currentUser !== adminUsername) return alert("Only admin can withdraw");
  const amt = parseFloat(depositAmount.value);
  const cur = depositCurrency.value;
  if(cur==="USD" && balanceUSD>=amt){ balanceUSD-=amt; }
  else if(cur==="EUR" && balanceEUR>=amt){ balanceEUR-=amt; }
  else return alert("Not enough balance");
  addTransaction(`💸 Admin Withdrew ${amt} ${cur}`);
  updateBalance();
  depositAmount.value="";
};

// ---------- EXCHANGE ----------
document.getElementById("exchangeBtn").onclick = function(){
  const amt = parseFloat(exchangeAmount.value);
  const from = fromCurrency.value;
  const to = toCurrency.value;
  if(from===to) return;

  let rate = from==="USD"?0.9:1.1;
  let result = amt*rate;

  if(from==="USD" && balanceUSD>=amt){ balanceUSD-=amt; balanceEUR+=result; }
  else if(from==="EUR" && balanceEUR>=amt){ balanceEUR-=amt; balanceUSD+=result; }
  else return alert("Not enough balance");

  exchangeResult.textContent = "Received "+result.toFixed(2)+" "+to;
  addTransaction(`🔄 Exchanged ${amt} ${from} to ${result.toFixed(2)} ${to}`);
  updateBalance();
  exchangeAmount.value="";
};

// ---------- SEND MONEY ----------
transferBtn.onclick = function(){
  const recipient = transferUserInput.value.trim();
  const amt = parseFloat(transferAmountInput.value);
  const cur = transferCurrency.value;
  const users = getUsers();

  if(!recipient || isNaN(amt) || amt<=0) return alert("Enter valid transfer details");
  if(!users[recipient]) return alert("User not found");
  if(recipient===currentUser) return alert("Cannot send money to yourself");
  if(users[recipient].banned) return alert("Cannot send money to a banned user");
  if(cur==="USD" && balanceUSD<amt) return alert("Not enough USD");
  if(cur==="EUR" && balanceEUR<amt) return alert("Not enough EUR");

  if(cur==="USD") balanceUSD-=amt;
  else balanceEUR-=amt;

  if(cur==="USD") users[recipient].usd+=amt;
  else users[recipient].eur+=amt;

  users[recipient].history.unshift(`[${new Date().toLocaleString()}] ✉️ Received ${amt} ${cur} from ${currentUser}`);

  saveUsers(users);
  addTransaction(`✉️ Sent ${amt} ${cur} to ${recipient}`);
  updateBalance();

  transferUserInput.value="";
  transferAmountInput.value="";
};

// ---------- CLEAR HISTORY ----------
clearHistoryBtn.onclick = function(){
  transactionList.innerHTML="";
  const users = getUsers();
  users[currentUser].history=[];
  saveUsers(users);
};

// ---------- ADMIN DASHBOARD ----------
function loadAdminDashboard() {
  adminTableBody.innerHTML = "";
  const users = getUsers();

  let totalUSD = 0, totalEUR = 0;

  for (const username in users) {
    const user = users[username];

    totalUSD += user.usd;
    totalEUR += user.eur;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${username}</td>
      <td>${user.usd.toFixed(2)}</td>
      <td>${user.eur.toFixed(2)}</td>
      <td>${user.history.length}</td>
      <td>${user.banned ? "🚫 Banned" : "Active"}</td>
      <td>
        ${username !== "admin" ? `
          <button onclick="viewHistory('${username}')">History</button>
          <button onclick="toggleBan('${username}')">${user.banned ? "Unban" : "Ban"}</button>
          <button onclick="deleteUser('${username}')">Delete</button>
        ` : "Protected"}
      </td>
    `;
    adminTableBody.appendChild(row);
  }

  const totals = document.getElementById("systemTotals");
  totals.innerHTML = `Total USD: $${totalUSD.toFixed(2)} | Total EUR: €${totalEUR.toFixed(2)}`;
}

// ---------- ADMIN FUNCTIONS ----------
function deleteUser(username){
  if(username === "admin") return alert("Cannot delete admin!");
  if(!confirm("Delete user " + username + "?")) return;

  const users = getUsers();
  delete users[username];
  saveUsers(users);
  loadAdminDashboard();
}

function toggleBan(username){
  const users = getUsers();
  users[username].banned = !users[username].banned;
  saveUsers(users);
  loadAdminDashboard();
}

function viewHistory(username){
  const users = getUsers();
  const history = users[username].history.length ? users[username].history.join("\n") : "No transactions.";
  alert(`Transaction history for ${username}:\n\n${history}`);
}

// ---------- NAVIGATION ----------
function showSection(id){
  document.querySelectorAll(".content-section").forEach(s=>s.style.display="none");
  document.getElementById(id).style.display="block";
}
