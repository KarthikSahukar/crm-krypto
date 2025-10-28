// Wait for the DOM to be fully loaded
document.addEventListener("DOMContentLoaded", () => {
  
    // --- START FIREBASE CONFIG ---
    // PASTE YOUR FIREBASE 'firebaseConfig' OBJECT HERE

// PASTE YOUR FIREBASE 'firebaseConfig' OBJECT HERE
    const firebaseConfig = {
        apiKey: "AIzaSyCdA_bqs5B1JlHkWhoIY2IRK2l_LxZqg1E",
        authDomain: "crm-kyrptonite.firebaseapp.com",
        projectId: "crm-kyrptonite",
        storageBucket: "crm-kyrptonite.firebasestorage.app",
        messagingSenderId: "YOUR_SENDER_ID",
        appId: "1:300585852767:web:3894c07229aa0aa1b1a0ea"
    };
// --- END FIREBASE CONFIG ---
    // --- END FIREBASE CONFIG ---

    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();

    // Get references to DOM elements
    const loginForm = document.getElementById("login-form");
    const signupButton = document.getElementById("signup-button");
    const loginError = document.getElementById("login-error");
    
    const logoutButton = document.getElementById("logout-button");
    const userEmail = document.getElementById("user-email");

    const customerForm = document.getElementById("customer-form");
    const ticketForm = document.getElementById("ticket-form");
    const ticketCustomerSelect = document.getElementById("ticket-customer");
    const ticketList = document.getElementById("ticket-list");

   

    // Listen for auth state changes
// --- Authentication (Sprint 1) ---

    // Listen for auth state changes
    auth.onAuthStateChanged(user => {
        if (user) {
            // User is signed in
            if (window.location.pathname === "/login") { // <--- FIXED
                window.location.href = "/"; // Redirect to dashboard
            }
            
            // Only run dashboard code if we are on the dashboard page
            if (window.location.pathname === "/") {
                if (userEmail) {
                    userEmail.textContent = user.email;
                }
                loadCustomers();
                loadTickets();
            }
        } else {
            // User is signed out
            if (window.location.pathname !== "/login") { // <--- FIXED
                window.location.href = "/login"; // Redirect to login
            }
        }
    });

    // Handle Login
    if (loginForm) {
        loginForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const email = document.getElementById("login-email").value;
            const pass = document.getElementById("login-password").value;

            auth.signInWithEmailAndPassword(email, pass)
                .then((userCredential) => {
                    // Signed in, onAuthStateChanged will handle redirect
                    loginError.textContent = "";
                })
                .catch((error) => {
                    loginError.textContent = error.message;
                });
        });
    }
    
    // Handle Test Sign-up
    if (signupButton) {
        signupButton.addEventListener("click", () => {
            const email = document.getElementById("login-email").value;
            const pass = document.getElementById("login-password").value;
            if (!email || !pass) {
                loginError.textContent = "Please enter email and password to sign up.";
                return;
            }
            auth.createUserWithEmailAndPassword(email, pass)
                .then(userCred => {
                    loginError.textContent = `Test user ${userCred.user.email} created! Please log in.`;
                })
                .catch(err => {
                    loginError.textContent = err.message;
                });
        });
    }

    // Handle Logout
    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            auth.signOut();
        });
    }



    
    if (customerForm) {
        customerForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const customerData = {
                name: document.getElementById("cust-name").value,
                email: document.getElementById("cust-email").value,
                phone: document.getElementById("cust-phone").value,
                company: document.getElementById("cust-company").value,
            };

            // Call our Flask API
            const response = await fetch('/api/customer', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': `Bearer ${await auth.currentUser.getIdToken()}` // Add this later
                },
                body: JSON.stringify(customerData)
            });

            if (response.ok) {
                alert('Customer created!');
                customerForm.reset();
                loadCustomers(); // Refresh the customer list
            } else {
                alert('Error creating customer.');
            }
        });
    }
    
    
    if (ticketForm) {
        ticketForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const ticketData = {
                customerId: document.getElementById("ticket-customer").value,
                subject: document.getElementById("ticket-subject").value,
                description: document.getElementById("ticket-desc").value,
            };

            const response = await fetch('/api/ticket', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ticketData)
            });

            if (response.ok) {
                alert('Ticket created!');
                ticketForm.reset();
                loadTickets(); // Refresh ticket list
            } else {
                alert('Error creating ticket.');
            }
        });
    }

    // --- Data Loading Functions ---

    async function loadCustomers() {
        const response = await fetch('/api/customers');
        const customers = await response.json();
        
        ticketCustomerSelect.innerHTML = '<option value="">Select a customer...</option>'; // Clear
        customers.forEach(cust => {
            const option = document.createElement('option');
            option.value = cust.id;
            option.textContent = `${cust.name} (${cust.email})`;
            ticketCustomerSelect.appendChild(option);
        });
    }

    async function loadTickets() {
        const response = await fetch('/api/tickets');
        const tickets = await response.json();
        
        ticketList.innerHTML = ''; // Clear
        tickets.forEach(ticket => {
            const li = document.createElement('li');
            li.innerHTML = `
                <strong>${ticket.subject}</strong>
                <span>Status: ${ticket.status} | Customer ID: ${ticket.customerId}</span>
            `;
            ticketList.appendChild(li);
        });
    }

});