from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.responses import JSONResponse, FileResponse, StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import io
import smtplib
import ssl
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime
import json
import base64
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication

# Google Drive imports
from google.auth.transport.requests import Request
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaIoBaseUpload
from google.oauth2.credentials import Credentials

# PDF generation imports
from reportlab.lib.pagesizes import A4, letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, cm
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.pdfgen import canvas

# QR Code imports
import qrcode
from PIL import Image

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="Baptist Seminary Application System")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Google Drive Configuration
SCOPES = ['https://www.googleapis.com/auth/drive.file']
CREDENTIALS_FILE = 'credentials.json'
TOKEN_FILE = 'token.json'

# Models
class PersonalInfo(BaseModel):
    full_name: str
    date_of_birth: str
    gender: str
    place_of_birth: str
    state: str
    nationality: str
    aadhar_number: str
    visa_details: Optional[str] = ""
    present_address: str
    permanent_address: str
    mobile_number: str
    email: EmailStr
    marital_status: str
    guardian_info: Optional[str] = ""

class AcademicInfo(BaseModel):
    education_records: List[dict]  # Contains program, institution, degree, year

class FamilyInfo(BaseModel):
    father_name: str
    father_age: int
    father_occupation: str
    father_mobile: str
    mother_name: str
    mother_age: int
    mother_occupation: str
    mother_mobile: str
    contact_address: str
    spouse_name: Optional[str] = ""
    marriage_date: Optional[str] = ""
    spouse_occupation: Optional[str] = ""
    spouse_mobile: Optional[str] = ""
    spouse_email: Optional[str] = ""
    children_info: Optional[str] = ""

class SpiritualInfo(BaseModel):
    trusted_jesus: bool
    baptized_immersion: bool
    church_name_address: str
    pastor_name_address: str
    pastor_mobile: str
    pastor_email: EmailStr
    church_association: str
    ministry_experience: bool
    ministry_details: Optional[str] = ""

class CommitmentInfo(BaseModel):
    read_doctrinal_statement: bool
    areas_not_understood: bool
    willing_to_study: bool

class ApplicationForm(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    program_selected: str
    personal_info: PersonalInfo
    academic_info: AcademicInfo
    family_info: FamilyInfo
    spiritual_info: SpiritualInfo
    commitment_info: CommitmentInfo
    payment_screenshot_filename: Optional[str] = None
    submitted_at: datetime = Field(default_factory=datetime.utcnow)
    application_pdf_id: Optional[str] = None
    status: str = "submitted"

# Google Drive Service Class
class GoogleDriveService:
    def __init__(self):
        self.service = None
        self.folder_id = None
        
    async def authenticate(self):
        """Authenticate with Google Drive API"""
        creds = None
        
        # Check if token file exists
        if os.path.exists(TOKEN_FILE):
            creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
        
        # If no valid credentials, get them
        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
            else:
                # This will need to be done manually first time
                if os.path.exists(CREDENTIALS_FILE):
                    flow = InstalledAppFlow.from_client_secrets_file(CREDENTIALS_FILE, SCOPES)
                    creds = flow.run_local_server(port=0)
            
            # Save credentials for next run
            with open(TOKEN_FILE, 'w') as token:
                token.write(creds.to_json())
        
        self.service = build('drive', 'v3', credentials=creds)
        return self.service
    
    async def create_folder(self, folder_name: str):
        """Create folder in Google Drive"""
        if not self.service:
            await self.authenticate()
            
        folder_metadata = {
            'name': folder_name,
            'mimeType': 'application/vnd.google-apps.folder'
        }
        
        try:
            folder = self.service.files().create(body=folder_metadata, fields='id').execute()
            self.folder_id = folder.get('id')
            return self.folder_id
        except HttpError as error:
            print(f'An error occurred creating folder: {error}')
            return None
    
    async def upload_file(self, file_content: bytes, filename: str, mime_type: str):
        """Upload file to Google Drive"""
        if not self.service:
            await self.authenticate()
            
        file_metadata = {
            'name': filename,
            'parents': [self.folder_id] if self.folder_id else []
        }
        
        media = MediaIoBaseUpload(
            io.BytesIO(file_content),
            mimetype=mime_type,
            resumable=True
        )
        
        try:
            file = self.service.files().create(
                body=file_metadata,
                media_body=media,
                fields='id'
            ).execute()
            return file.get('id')
        except HttpError as error:
            print(f'An error occurred uploading file: {error}')
            return None

# Initialize Google Drive service
drive_service = GoogleDriveService()

# PDF Generation Functions
def create_application_pdf(application: ApplicationForm, photo_data: bytes = None) -> bytes:
    """Generate PDF from application data"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=72, leftMargin=72, topMargin=72, bottomMargin=72)
    
    # Get styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('CustomTitle', parent=styles['Heading1'], fontSize=16, spaceAfter=30, alignment=TA_CENTER)
    heading_style = ParagraphStyle('CustomHeading', parent=styles['Heading2'], fontSize=14, spaceAfter=12, textColor=colors.darkblue)
    
    # Build PDF content
    story = []
    
    # Header
    story.append(Paragraph("BAPTIST SEMINARY OF SOUTH INDIA", title_style))
    story.append(Paragraph("No. 24/1, Kachamarnahalli Village, Gunjur P.O, Bangalore 560087", styles['Normal']))
    story.append(Paragraph("Phone: +91 99016 66822, Email: bssibangalore@gmail.com", styles['Normal']))
    story.append(Paragraph("<b>Application Form</b>", styles['Normal']))
    story.append(Spacer(1, 20))
    
    story.append(Paragraph("STUDENT APPLICATION FORM", heading_style))
    story.append(Spacer(1, 12))
    
    # Program Selection
    story.append(Paragraph(f"<b>Program Applied For:</b> {application.program_selected}", styles['Normal']))
    story.append(Spacer(1, 12))
    
    # Personal Information
    story.append(Paragraph("PERSONAL INFORMATION", heading_style))
    pi = application.personal_info
    
    personal_data = [
        ["Full Name", pi.full_name],
        ["Date of Birth", pi.date_of_birth],
        ["Gender", pi.gender],
        ["Place of Birth", pi.place_of_birth],
        ["State", pi.state],
        ["Nationality", pi.nationality],
        ["Aadhar Number", pi.aadhar_number],
        ["Visa Details", pi.visa_details or "N/A"],
        ["Present Address", pi.present_address],
        ["Permanent Address", pi.permanent_address],
        ["Mobile Number", pi.mobile_number],
        ["Email", pi.email],
        ["Marital Status", pi.marital_status],
        ["Guardian Info", pi.guardian_info or "N/A"]
    ]
    
    personal_table = Table(personal_data, colWidths=[2*inch, 4*inch])
    personal_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    story.append(personal_table)
    story.append(Spacer(1, 20))
    
    # Academic Information
    story.append(Paragraph("ACADEMIC INFORMATION", heading_style))
    
    academic_data = [["Program/Course", "Institution", "Degree", "Year"]]
    for record in application.academic_info.education_records:
        academic_data.append([
            record.get('program', ''),
            record.get('institution', ''),
            record.get('degree', ''),
            str(record.get('year', ''))
        ])
    
    academic_table = Table(academic_data, colWidths=[1.5*inch, 2.5*inch, 1.5*inch, 0.8*inch])
    academic_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    story.append(academic_table)
    story.append(Spacer(1, 20))
    
    # Family Information
    story.append(Paragraph("FAMILY INFORMATION", heading_style))
    fi = application.family_info
    
    family_data = [
        ["Father's Name", fi.father_name],
        ["Father's Age", str(fi.father_age)],
        ["Father's Occupation", fi.father_occupation],
        ["Father's Mobile", f"+91 {fi.father_mobile}"],
        ["Mother's Name", fi.mother_name],
        ["Mother's Age", str(fi.mother_age)],
        ["Mother's Occupation", fi.mother_occupation],
        ["Mother's Mobile", f"+91 {fi.mother_mobile}"],
        ["Contact Address", fi.contact_address]
    ]
    
    if fi.spouse_name:
        family_data.extend([
            ["Spouse Name", fi.spouse_name],
            ["Marriage Date", fi.marriage_date],
            ["Spouse Occupation", fi.spouse_occupation],
            ["Spouse Mobile", fi.spouse_mobile],
            ["Spouse Email", fi.spouse_email]
        ])
    
    if fi.children_info:
        family_data.append(["Children Info", fi.children_info])
    
    family_table = Table(family_data, colWidths=[2*inch, 4*inch])
    family_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    story.append(family_table)
    story.append(Spacer(1, 20))
    
    # Spiritual Life
    story.append(Paragraph("SPIRITUAL LIFE", heading_style))
    si = application.spiritual_info
    
    spiritual_data = [
        ["Trusted Jesus as Savior", "Yes" if si.trusted_jesus else "No"],
        ["Baptized by Immersion", "Yes" if si.baptized_immersion else "No"],
        ["Church Name & Address", si.church_name_address],
        ["Pastor Name & Address", si.pastor_name_address],
        ["Pastor Mobile", si.pastor_mobile],
        ["Pastor Email", si.pastor_email],
        ["Church Association", si.church_association],
        ["Has Ministry Experience", "Yes" if si.ministry_experience else "No"]
    ]
    
    if si.ministry_details:
        spiritual_data.append(["Ministry Details", si.ministry_details])
    
    spiritual_table = Table(spiritual_data, colWidths=[2*inch, 4*inch])
    spiritual_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    story.append(spiritual_table)
    story.append(Spacer(1, 20))
    
    # Commitment
    story.append(Paragraph("COMMITMENT AND PLEDGE", heading_style))
    ci = application.commitment_info
    
    commitment_data = [
        ["Read Doctrinal Statement", "Yes" if ci.read_doctrinal_statement else "No"],
        ["Areas Not Understood", "Yes" if ci.areas_not_understood else "No"],
        ["Willing to Study", "Yes" if ci.willing_to_study else "No"]
    ]
    
    commitment_table = Table(commitment_data, colWidths=[2*inch, 4*inch])
    commitment_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    story.append(commitment_table)
    story.append(Spacer(1, 20))
    
    # Submission Info
    story.append(Paragraph(f"<b>Application ID:</b> {application.id}", styles['Normal']))
    story.append(Paragraph(f"<b>Submitted On:</b> {application.submitted_at.strftime('%B %d, %Y at %I:%M %p')}", styles['Normal']))
    
    # Build PDF
    doc.build(story)
    
    pdf_data = buffer.getvalue()
    buffer.close()
    return pdf_data

# Email Functions
async def send_email(to_email: str, subject: str, body: str, attachment_data: bytes = None, attachment_name: str = None):
    """Send email with optional attachment"""
    try:
        smtp_server = "smtp.gmail.com"
        smtp_port = 587
        sender_email = os.getenv("GMAIL_EMAIL")
        sender_password = os.getenv("GMAIL_APP_PASSWORD")
        
        if not sender_email or not sender_password:
            raise HTTPException(status_code=500, detail="Email configuration not found")
        
        message = MIMEMultipart()
        message["From"] = sender_email
        message["To"] = to_email
        message["Subject"] = subject
        
        message.attach(MIMEText(body, "html"))
        
        # Add attachment if provided
        if attachment_data and attachment_name:
            part = MIMEApplication(attachment_data, _subtype='pdf')
            part.add_header('Content-Disposition', f'attachment; filename="{attachment_name}"')
            message.attach(part)
        
        # Create SSL context and send email
        context = ssl.create_default_context()
        
        with smtplib.SMTP(smtp_server, smtp_port) as server:
            server.starttls(context=context)
            server.login(sender_email, sender_password)
            server.send_message(message)
        
        return True
        
    except Exception as e:
        print(f"Email sending failed: {e}")
        return False

# Generate QR Code for Payment
def generate_payment_qr(amount: int = 500) -> str:
    """Generate UPI payment QR code"""
    upi_id = "paytmqr5j5rrw@ptys"  # Updated UPI ID
    upi_string = f"upi://pay?pa={upi_id}&am={amount}&cu=INR&tn=Seminary Application Fee"
    
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(upi_string)
    qr.make(fit=True)
    
    qr_img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    img_buffer = io.BytesIO()
    qr_img.save(img_buffer, format='PNG')
    img_str = base64.b64encode(img_buffer.getvalue()).decode()
    
    return img_str

# API Routes
@api_router.post("/applications/submit")
async def submit_application(
    background_tasks: BackgroundTasks,
    application_data: str = Form(...),
    photo: UploadFile = File(...),
    payment_screenshot: UploadFile = File(...),
    documents: List[UploadFile] = File(...)
):
    """Submit complete application with files"""
    try:
        # Parse application data
        app_data = json.loads(application_data)
        application = ApplicationForm(**app_data)
        
        # Read files
        photo_data = None
        if photo and photo.filename != 'placeholder.txt':
            photo_data = await photo.read()
        
        payment_data = await payment_screenshot.read()
        
        # Store payment screenshot filename
        application.payment_screenshot_filename = payment_screenshot.filename
        
        # Generate PDF
        pdf_data = create_application_pdf(application, photo_data)
        
        # Create PDF filename (define outside try block)
        pdf_filename = f"Application_{application.id}_{application.personal_info.full_name.replace(' ', '_')}.pdf"
        
        # Initialize Google Drive and create folder
        try:
            await drive_service.authenticate()
            folder_name = f"Seminary_Applications_{datetime.now().strftime('%Y_%m_%d')}"
            folder_id = await drive_service.create_folder(folder_name)
            
            # Upload PDF to Google Drive
            pdf_file_id = await drive_service.upload_file(pdf_data, pdf_filename, "application/pdf")
            application.application_pdf_id = pdf_file_id
            
            # Upload documents
            for doc in documents:
                doc_data = await doc.read()
                await drive_service.upload_file(doc_data, f"{application.id}_{doc.filename}", doc.content_type)
            
            # Upload payment screenshot
            await drive_service.upload_file(payment_data, f"{application.id}_payment_{payment_screenshot.filename}", payment_screenshot.content_type)
            
        except Exception as e:
            print(f"Google Drive upload failed: {e}")
            # Continue with email sending even if Google Drive fails
        
        # Save to database
        app_dict = application.dict()
        await db.applications.insert_one(app_dict)
        
        # Send emails in background
        background_tasks.add_task(send_application_emails, application, pdf_data, pdf_filename)
        
        return JSONResponse({
            "success": True,
            "message": "Application submitted successfully!",
            "application_id": application.id
        })
        
    except Exception as e:
        print(f"Submission error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Submission failed: {str(e)}")

async def send_application_emails(application: ApplicationForm, pdf_data: bytes, pdf_filename: str):
    """Send emails to admin and applicant"""
    try:
        # Email to admin
        admin_subject = f"New Application Submission - {application.personal_info.full_name}"
        admin_body = f"""
        <html>
        <body>
            <h2>New Seminary Application Received</h2>
            <p><strong>Application ID:</strong> {application.id}</p>
            <p><strong>Applicant Name:</strong> {application.personal_info.full_name}</p>
            <p><strong>Program:</strong> {application.program_selected}</p>
            <p><strong>Email:</strong> {application.personal_info.email}</p>
            <p><strong>Mobile:</strong> {application.personal_info.mobile_number}</p>
            <p><strong>Submitted On:</strong> {application.submitted_at.strftime('%B %d, %Y at %I:%M %p')}</p>
            
            <p>Please find the complete application attached as PDF.</p>
            
            <p>Best regards,<br>Seminary Application System</p>
        </body>
        </html>
        """
        
        await send_email("bssibangalore@gmail.com", admin_subject, admin_body, pdf_data, pdf_filename)
        
        # Email to applicant
        applicant_subject = "Application Submitted Successfully - Baptist Seminary of South India"
        applicant_body = f"""
        <html>
        <body>
            <h2>Dear {application.personal_info.full_name},</h2>
            
            <p>Thank you for submitting your application to Baptist Seminary of South India.</p>
            
            <p><strong>Application Details:</strong></p>
            <ul>
                <li><strong>Application ID:</strong> {application.id}</li>
                <li><strong>Program Applied:</strong> {application.program_selected}</li>
                <li><strong>Submitted On:</strong> {application.submitted_at.strftime('%B %d, %Y at %I:%M %p')}</li>
            </ul>
            
            <p>Your application has been received and is now under review. We will contact you soon regarding the admission process.</p>
            
            <p>Please keep this email for your records. A copy of your application is attached.</p>
            
            <p>For any queries, please contact us at bssibangalore@gmail.com or call +91-80-23630902.</p>
            
            <p>May God bless you!</p>
            
            <p>Best regards,<br>
            Admissions Office<br>
            Baptist Seminary of South India<br>
            Bangalore - 560024</p>
        </body>
        </html>
        """
        
        await send_email(application.personal_info.email, applicant_subject, applicant_body, pdf_data, pdf_filename)
        
    except Exception as e:
        print(f"Email sending failed: {e}")

@api_router.get("/payment/qr")
async def get_payment_qr():
    """Get payment QR code"""
    try:
        qr_code = generate_payment_qr(500)
        return JSONResponse({
            "qr_code": qr_code,
            "amount": 500,
            "currency": "INR"
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"QR generation failed: {str(e)}")

@api_router.get("/")
async def root():
    return {"message": "Baptist Seminary Application System"}

@api_router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat()
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()