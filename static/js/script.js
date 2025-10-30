// Wait for the DOM to be fully loaded
document.addEventListener("DOMContentLoaded", () => {
  
    // --- START FIREBASE CONFIG ---
    const firebaseConfig = {
        apiKey: "AIzaSyCdA_bqs5B1JlHkWhoIY2IRK2l_LxZqg1E",
        authDomain: "crm-kyrptonite.firebaseapp.com",
        projectId: "crm-kyrptonite",
        storageBucket: "crm-kyrptonite.firebasestorage.app",
        messagingSenderId: "300585852767",
        appId: "1:300585852767:web:3894c07229aa0aa1b1a0ea"
    };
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
    
    // --- NEW: References for Customer CRUD ---
    const customerList = document.getElementById("customer-list");
    const cancelEditBtn = document.getElementById("cancel-edit-btn");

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


    // --- NEW: Updated Customer Form (Handles Create and Update) ---
    if (customerForm) {
        customerForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            
            const customerData = {
                name: document.getElementById("cust-name").value,
                email: document.getElementById("cust-email").value,
                phone: document.getElementById("cust-phone").value,
                company: document.getElementById("cust-company").value,
            };
            
            // Check if we are updating or creating
            const customerId = document.getElementById("cust-id").value;
            let url = '/api/customer';
            let method = 'POST';

            if (customerId) {
                url = `/api/customer/${customerId}`;
                method = 'PUT';
            }

            // Call our Flask API
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': `Bearer ${await auth.currentUser.getIdToken()}` // Add this later
                },
                body: JSON.stringify(customerData)
            });

            if (response.ok) {
                alert(customerId ? 'Customer updated!' : 'Customer created!');
                resetCustomerForm(); // Reset form to create mode
                loadCustomers(); // Refresh the customer list
            } else {
                alert(customerId ? 'Error updating customer.' : 'Error creating customer.');
            }
        });
    }
    
    // --- NEW: Cancel Edit Button ---
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', resetCustomerForm);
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
    
    // --- NEW: Event Listeners for Customer List (Edit/Delete) ---
    if (customerList) {
        customerList.addEventListener('click', (e) => {
            if (e.target.classList.contains('edit-btn')) {
                const id = e.target.dataset.id;
                startEditCustomer(id);
            }
            if (e.target.classList.contains('delete-btn')) {
                const id = e.target.dataset.id;
                if (confirm('Are you sure you want to delete this customer? This cannot be undone.')) {
                    deleteCustomer(id);
                }
            }
        });
    }


    // --- Data Loading Functions ---

    // --- NEW: Updated to populate both dropdown and customer list ---
    async function loadCustomers() {
        const response = await fetch('/api/customers');
        const customers = await response.json();
        
        ticketCustomerSelect.innerHTML = '<option value="">Select a customer...</option>'; // Clear
        customerList.innerHTML = ''; // Clear

        customers.forEach(cust => {
            // Populate ticket dropdown
            const option = document.createElement('option');
            option.value = cust.id;
            option.textContent = `${cust.name} (${cust.email})`;
            ticketCustomerSelect.appendChild(option);

            // Populate customer list
            const li = document.createElement('li');
            li.style.borderBottom = '1px solid #eee'; // Adding some style
            li.style.padding = '10px 0';
            li.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>${cust.name}</strong>
                        <span style="display: block; font-size: 0.9rem; color: #555;">
                            ${cust.email} | ${cust.phone || 'No phone'} | ${cust.company || 'No company'}
                        </span>
                    </div>
                    <div>
                        <button class="edit-btn" data-id="${cust.id}" style="font-size: 0.8rem; padding: 5px 10px;">Edit</button>
                        <button class="delete-btn" data-id="${cust.id}" style="font-size: 0.8rem; padding: 5px 10px; background-color: #de350b; margin-left: 5px;">Delete</button>
                    </div>
                </div>
            `;
            customerList.appendChild(li);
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

    // --- NEW: Helper functions for Customer CRUD ---

    async function startEditCustomer(id) {
        // Fetch the single customer's data
        const response = await fetch(`/api/customer/${id}`);
        if (!response.ok) {
            alert('Error fetching customer details.');
            return;
        }
        const customer = await response.json();

        // Populate the form
        document.getElementById("cust-id").value = customer.id;
        document.getElementById("cust-name").value = customer.name;
        document.getElementById("cust-email").value = customer.email;
        document.getElementById("cust-phone").value = customer.phone;
        document.getElementById("cust-company").value = customer.company;
        
        // Change form to "Edit Mode"
        customerForm.closest('.card').querySelector('h3').textContent = `Edit Customer: ${customer.name}`;
        customerForm.querySelector('button[type="submit"]').textContent = 'Update Customer';
        cancelEditBtn.style.display = 'inline-block';
        
        // Scroll to the form
        customerForm.scrollIntoView({ behavior: 'smooth' });
    }

    function resetCustomerForm() {
        customerForm.reset();
        document.getElementById("cust-id").value = ''; // Clear the ID
        
        // Change form back to "Create Mode"
        customerForm.closest('.card').querySelector('h3').textContent = 'Create New Customer (Pillar 1)';
        customerForm.querySelector('button[type="submit"]').textContent = 'Create Customer';
        cancelEditBtn.style.display = 'none';
    }

    async function deleteCustomer(id) {
        const response = await fetch(`/api/customer/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            alert('Customer deleted.');
            loadCustomers(); // Refresh customer list
            loadTickets(); // Refresh tickets (in case one was associated)
        } else {
            alert('Error deleting customer.');
        }
    }

});