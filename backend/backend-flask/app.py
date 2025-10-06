# backend-flask/app.py
import os
import datetime
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
from dotenv import load_dotenv
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
import io
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "http://localhost:3001", "methods": ["GET", "POST", "OPTIONS"]}})

# Database connection
def get_db_connection():
    try:
        connection = mysql.connector.connect(
            host=os.getenv('DB_HOST', '127.0.0.1'),
            user=os.getenv('DB_USER', 'root'),
            password=os.getenv('DB_PASSWORD', 'swathi458'),
            database=os.getenv('DB_NAME', 'customer_management'),
            port=int(os.getenv('DB_PORT', 3306))
        )
        print("Database connected successfully")  # Debug log
        return connection
    except Error as e:
        print(f"Database connection error: {e}")
        return None

# Report Routes
def get_query_by_type(report_type):
    if report_type == 'week':
        return "SELECT WEEK(created_at, 1) AS week, COUNT(*) AS count FROM customers WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH) GROUP BY WEEK(created_at, 1)"
    elif report_type == 'month':
        return "SELECT MONTH(created_at) AS month, COUNT(*) AS count FROM customers WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 YEAR) GROUP BY MONTH(created_at)"
    elif report_type == 'year':
        return "SELECT YEAR(created_at) AS year, COUNT(*) AS count FROM customers GROUP BY YEAR(created_at)"
    else:
        return "SELECT * FROM customers"

@app.route('/api/report/download', methods=['GET'])
def download_report():
    report_type = request.args.get('type', 'all')
    query = get_query_by_type(report_type)
    
    conn = get_db_connection()
    if not conn:
        return jsonify({'message': 'Database connection error'}), 500
    
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(query)
        results = cursor.fetchall()
        print(f"Report query results: {results}")  # Debug log to check data
        
        # Generate PDF
        buffer = io.BytesIO()
        pdf = canvas.Canvas(buffer, pagesize=letter)
        pdf.setFont("Helvetica-Bold", 20)
        pdf.drawString(100, 750, f"Customer {report_type.capitalize()} Report")
        
        y = 700
        if not results:
            pdf.drawString(100, y, "No data available. Add customers to the database.")
        else:
            for row in results:
                if report_type == 'week':
                    text = f"Week {row['week']}: {row['count']} customers"
                elif report_type == 'month':
                    text = f"Month {row['month']}: {row['count']} customers"
                elif report_type == 'year':
                    text = f"Year {row['year']}: {row['count']} customers"
                else:
                    text = f"{row['name']} - {row['email']}"
                pdf.drawString(100, y, text)
                y -= 20
                if y < 50:
                    pdf.showPage()
                    y = 750
        
        pdf.save()
        buffer.seek(0)
        
        filename = f"CustomerReport_{report_type}.pdf"
        return send_file(buffer, as_attachment=True, download_name=filename, mimetype='application/pdf')
    except Exception as e:  # Broader catch for any errors
        print(f"Report generation error: {e}")
        return jsonify({'message': 'Error generating report', 'details': str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# Email Routes
@app.route('/api/email/send', methods=['POST'])
def send_email():
    data = request.json
    subject = data.get('subject')
    message = data.get('message')
    recipients = data.get('recipients')
    
    if not all([subject, message, recipients]):
        print("Missing required fields")  # Debug log
        return jsonify({'error': 'Missing required fields'}), 400
    
    if not isinstance(recipients, list):
        recipients = [recipients]
    
    email_user = os.getenv('EMAIL_USER', 'swathidumpa2004@gmail.com')
    email_pass = os.getenv('EMAIL_PASS')
    
    if not email_pass:
        print("EMAIL_PASS not set in .env")  # Debug log
        return jsonify({'error': 'EMAIL_PASS not configured'}), 500
    
    try:
        # Verify SMTP connection first
        server = smtplib.SMTP_SSL('smtp.gmail.com', 465)
        server.login(email_user, email_pass)
        print("SMTP login successful")  # Debug log
        
        msg = MIMEMultipart()
        msg['From'] = f"StoreFriend <{email_user}>"
        msg['To'] = ', '.join(recipients)
        msg['Subject'] = subject
        msg.attach(MIMEText(message, 'plain'))
        msg.attach(MIMEText(message.replace('\n', '<br>'), 'html'))
        
        server.sendmail(email_user, recipients, msg.as_string())
        server.quit()
        
        print(f"Email sent to {recipients}")  # Debug log
        return jsonify({'success': True, 'message': 'Email sent successfully'}), 200
    except smtplib.SMTPAuthenticationError as auth_err:
        print(f"SMTP Authentication Error: {auth_err}")  # Specific log for auth issues
        return jsonify({'error': 'SMTP Authentication failed. Check App Password and 2FA.', 'details': str(auth_err)}), 401
    except Exception as e:
        print(f"Email sending error: {e}")
        return jsonify({'error': 'Failed to send email', 'details': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)