
from flask import Flask, jsonify
from flask_cors import CORS
from db import get_db_connection

app = Flask(__name__)
CORS(app)


@app.route("/")
def home():
    return jsonify({
        "message": "Smart Food Expiry Management System API is running!"
    })


@app.route("/api/health")
def health():
    connection = get_db_connection()

    if connection:
        connection.close()
        return jsonify({
            "success": True,
            "message": "MySQL connected successfully!"
        })

    return jsonify({
        "success": False,
        "message": "Database connection failed"
    }), 500


@app.route("/api/food-items")
def food_items():
    connection = get_db_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    cursor.execute("""
        SELECT fi.item_id, fi.item_name,
               c.category_name, fi.unit
        FROM Food_Items fi
        JOIN Categories c
        ON fi.category_id = c.category_id
    """)

    result = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(result)


@app.route("/api/inventory")
def inventory():
    connection = get_db_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    cursor.execute("SELECT * FROM Inventory_Details")

    result = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(result)


@app.route("/api/alerts")
def alerts():
    connection = get_db_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    cursor.execute("SELECT * FROM Expiry_Alert_Details")

    result = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(result)


@app.route("/api/donations")
def donations():
    connection = get_db_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    cursor.execute("SELECT * FROM Donation_Report")

    result = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(result)


@app.route("/api/wastage")
def wastage():
    connection = get_db_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    cursor.execute("SELECT * FROM Wastage_Report")

    result = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
