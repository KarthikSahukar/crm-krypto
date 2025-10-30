import firebase_admin
from firebase_admin import credentials, firestore, auth
from flask import Flask, request, jsonify, render_template, redirect, url_for
from functools import wraps # --- NEW ---

# Initialize Flask App
app = Flask(__name__)

# Initialize Firebase Admin SDK
# Make sure 'serviceAccountKey.json' is in the same directory
try:
    cred = credentials.Certificate('serviceAccountKey.json')
    firebase_admin.initialize_app(cred)
    db = firestore.client()
    print("Firebase Admin SDK initialized successfully.")
except ValueError:
    print("Firebase Admin SDK already initialized.")
except FileNotFoundError:
    print("FATAL ERROR: serviceAccountKey.json not found.")
    exit(1)


# --- Helper Function for Auth ---
# This decorator will protect routes
def check_auth(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        id_token = request.headers.get('Authorization')
        if not id_token:
            return jsonify({"error": "Authorization token required"}), 401
        
        try:
            # Verify the token
            decoded_token = auth.verify_id_token(id_token.split(' ')[1]) # Remove "Bearer "
            request.user = decoded_token # Add user info to the request
        except Exception as e:
            return jsonify({"error": "Invalid or expired token", "details": str(e)}), 401
        
        return f(*args, **kwargs)
    return decorated_function

# --- HTML Rendering Routes ---

@app.route('/')
def dashboard():
    """Renders the main dashboard page."""
    return render_template('index.html')

@app.route('/login')
def login_page():
    """Renders the login page."""
    return render_template('login.html')

# --- API Routes (The "Brain") ---

# Pillar 1: Create Customer 
@app.route('/api/customer', methods=['POST'])
# @check_auth # We'll add auth protection in the next step
def create_customer():
    """Creates a new customer in the database."""
    try:
        data = request.json
        # Basic validation
        if not data.get('name') or not data.get('email'):
            return jsonify({"error": "Name and email are required"}), 400
        
        # Add to Firestore
        customer_ref = db.collection('customers').document()
        customer_ref.set({
            'name': data.get('name'),
            'email': data.get('email'),
            'phone': data.get('phone', ''),
            'company': data.get('company', ''),
            'createdAt': firestore.SERVER_TIMESTAMP
        })
        
        # [cite_start]Logging (Sprint 1: Logging baseline [cite: 21])
        db.collection('logs').add({
            'action': 'CREATE_CUSTOMER',
            'customerId': customer_ref.id,
            'timestamp': firestore.SERVER_TIMESTAMP,
            # 'user': request.user['uid'] # Add this once auth is enforced
        })
        
        return jsonify({"success": True, "id": customer_ref.id}), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# --- NEW: GET, UPDATE, DELETE for Customer (Pillar 1) ---

@app.route('/api/customer/<customer_id>', methods=['GET'])
# @check_auth
def get_customer(customer_id):
    """Gets a single customer by their ID."""
    try:
        doc = db.collection('customers').document(customer_id).get()
        if not doc.exists:
            return jsonify({"error": "Customer not found"}), 404
        
        customer = doc.to_dict()
        customer['id'] = doc.id
        return jsonify(customer), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/customer/<customer_id>', methods=['PUT'])
# @check_auth
def update_customer(customer_id):
    """Updates an existing customer."""
    try:
        data = request.json
        customer_ref = db.collection('customers').document(customer_id)
        
        if not customer_ref.get().exists:
            return jsonify({"error": "Customer not found"}), 404
            
        # Basic validation
        if not data.get('name') or not data.get('email'):
            return jsonify({"error": "Name and email are required"}), 400
        
        # Update in Firestore
        customer_ref.update({
            'name': data.get('name'),
            'email': data.get('email'),
            'phone': data.get('phone', ''),
            'company': data.get('company', ''),
        })
        
        # Logging
        db.collection('logs').add({
            'action': 'UPDATE_CUSTOMER',
            'customerId': customer_ref.id,
            'timestamp': firestore.SERVER_TIMESTAMP,
            # 'user': request.user['uid']
        })
        
        return jsonify({"success": True, "id": customer_ref.id}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/customer/<customer_id>', methods=['DELETE'])
# @check_auth
def delete_customer(customer_id):
    """Deletes a customer."""
    try:
        customer_ref = db.collection('customers').document(customer_id)
        
        if not customer_ref.get().exists:
            return jsonify({"error": "Customer not found"}), 404
            
        customer_ref.delete()
        
        # Logging
        db.collection('logs').add({
            'action': 'DELETE_CUSTOMER',
            'customerId': customer_id,
            'timestamp': firestore.SERVER_TIMESTAMP,
            # 'user': request.user['uid']
        })
        
        # Note: You might also want to delete associated tickets or handle them.
        # For now, we'll just delete the customer.
        
        return jsonify({"success": True}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# --- END NEW ---


# Pillar 2: Create Support Ticket 
@app.route('/api/ticket', methods=['POST'])
# @check_auth
def create_ticket():
    """Creates a new support ticket."""
    try:
        data = request.json
        if not data.get('subject') or not data.get('customerId'):
            return jsonify({"error": "Subject and customerId are required"}), 400

        ticket_ref = db.collection('tickets').document()
        ticket_ref.set({
            'subject': data.get('subject'),
            'description': data.get('description', ''),
            'customerId': data.get('customerId'),
            'status': 'open', # Default status
            'createdAt': firestore.SERVER_TIMESTAMP
        })
        
        # Logging
        db.collection('logs').add({
            'action': 'CREATE_TICKET',
            'ticketId': ticket_ref.id,
            'timestamp': firestore.SERVER_TIMESTAMP,
            # 'user': request.user['uid']
        })
        
        return jsonify({"success": True, "id": ticket_ref.id}), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# --- Routes to GET data (for the dashboard) ---

@app.route('/api/customers', methods=['GET'])
def get_customers():
    customers = []
    # --- NEW: Order by name ---
    docs = db.collection('customers').order_by('name').stream()
    for doc in docs:
        customer = doc.to_dict()
        customer['id'] = doc.id
        customers.append(customer)
    return jsonify(customers), 200

@app.route('/api/tickets', methods=['GET'])
def get_tickets():
    tickets = []
    docs = db.collection('tickets').order_by('createdAt', direction=firestore.Query.DESCENDING).stream()
    for doc in docs:
        ticket = doc.to_dict()
        ticket['id'] = doc.id
        tickets.append(ticket)
    return jsonify(tickets), 200


if __name__ == '__main__':
    app.run(debug=True)