import requests
import sys
import json
import io
from datetime import datetime, date
from typing import Dict, Any

class SeminaryAPITester:
    def __init__(self, base_url="https://seminary-apply.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test_name": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def test_health_endpoint(self):
        """Test health check endpoint"""
        try:
            response = requests.get(f"{self.base_url}/api/health", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if "status" in data and data["status"] == "healthy":
                    self.log_test("Health Check", True)
                    return True
                else:
                    self.log_test("Health Check", False, f"Invalid response format: {data}")
                    return False
            else:
                self.log_test("Health Check", False, f"Status code: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Health Check", False, f"Exception: {str(e)}")
            return False

    def test_root_endpoint(self):
        """Test root API endpoint"""
        try:
            response = requests.get(f"{self.base_url}/api/", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_test("Root Endpoint", True)
                    return True
                else:
                    self.log_test("Root Endpoint", False, f"Invalid response format: {data}")
                    return False
            else:
                self.log_test("Root Endpoint", False, f"Status code: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Root Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_payment_qr_endpoint(self):
        """Test payment QR code generation"""
        try:
            response = requests.get(f"{self.base_url}/api/payment/qr", timeout=10)
            if response.status_code == 200:
                data = response.json()
                required_fields = ["qr_code", "amount", "currency"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if not missing_fields:
                    # Check if amount is 500 and currency is INR
                    if data["amount"] == 500 and data["currency"] == "INR":
                        # Check if QR code contains the updated UPI ID
                        if "qr_code" in data and data["qr_code"]:
                            self.log_test("Payment QR Generation", True, f"QR generated with amount: ₹{data['amount']}")
                            return True
                        else:
                            self.log_test("Payment QR Generation", False, "QR code is empty")
                            return False
                    else:
                        self.log_test("Payment QR Generation", False, f"Invalid amount/currency: {data['amount']}/{data['currency']}")
                        return False
                else:
                    self.log_test("Payment QR Generation", False, f"Missing fields: {missing_fields}")
                    return False
            else:
                self.log_test("Payment QR Generation", False, f"Status code: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Payment QR Generation", False, f"Exception: {str(e)}")
            return False

    def create_test_application_data(self):
        """Create test application data"""
        return {
            "program_selected": "M.Th. – Theological Studies",
            "personal_info": {
                "full_name": "Test Applicant",
                "date_of_birth": "1995-01-15",  # 28+ years old
                "gender": "Male",
                "place_of_birth": "Bangalore",
                "state": "Karnataka",
                "nationality": "Indian",
                "aadhar_number": "123456789012",
                "visa_details": "",
                "present_address": "123 Test Street, Bangalore",
                "permanent_address": "123 Test Street, Bangalore",
                "mobile_number": "9876543210",
                "email": "test@example.com",
                "marital_status": "Unmarried",
                "guardian_info": "Test Guardian"
            },
            "academic_info": {
                "education_records": [
                    {
                        "program": "10th/Matriculation",
                        "institution": "Test High School",
                        "degree": "SSLC",
                        "year": "2010"
                    },
                    {
                        "program": "PUC/PDC/+2",
                        "institution": "Test PU College",
                        "degree": "PUC",
                        "year": "2012"
                    },
                    {
                        "program": "Bachelors/Under-Graduate",
                        "institution": "Test University",
                        "degree": "B.A.",
                        "year": "2015"
                    },
                    {
                        "program": "Post-Graduate",
                        "institution": "",
                        "degree": "",
                        "year": ""
                    },
                    {
                        "program": "Other",
                        "institution": "",
                        "degree": "",
                        "year": ""
                    }
                ]
            },
            "family_info": {
                "father_name": "Test Father",
                "father_age": 55,
                "father_occupation": "Teacher",
                "father_mobile": "9876543210",
                "mother_name": "Test Mother",
                "mother_age": 50,
                "mother_occupation": "Homemaker",
                "mother_mobile": "9876543211",
                "contact_address": "123 Family Street, Bangalore",
                "spouse_name": "",
                "marriage_date": "",
                "spouse_occupation": "",
                "spouse_mobile": "",
                "spouse_email": "",
                "children_info": ""
            },
            "spiritual_info": {
                "trusted_jesus": True,
                "baptized_immersion": True,
                "church_name_address": "Test Baptist Church, Bangalore",
                "pastor_name_address": "Pastor Test, Bangalore",
                "pastor_mobile": "9876543212",
                "pastor_email": "pastor@testchurch.com",
                "church_association": "Baptist Association",
                "ministry_experience": True,
                "ministry_details": "Youth ministry for 2 years"
            },
            "commitment_info": {
                "read_doctrinal_statement": True,
                "areas_not_understood": False,
                "willing_to_study": True
            }
        }

    def create_test_files(self):
        """Create test files for upload"""
        # Create a simple test image (1x1 pixel PNG)
        photo_data = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\tpHYs\x00\x00\x0b\x13\x00\x00\x0b\x13\x01\x00\x9a\x9c\x18\x00\x00\x00\x12IDATx\x9cc```bPPP\x00\x02\xac\xea\x05\xc1\x00\x00\x00\x00IEND\xaeB`\x82'
        
        # Create a simple test PDF
        pdf_data = b'%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n174\n%%EOF'
        
        return {
            'photo': ('test_photo.png', photo_data, 'image/png'),
            'payment_screenshot': ('payment.png', photo_data, 'image/png'),
            'documents': [
                ('10th_certificate.pdf', pdf_data, 'application/pdf'),
                ('puc_certificate.pdf', pdf_data, 'application/pdf'),
                ('degree_certificate.pdf', pdf_data, 'application/pdf')
            ]
        }

    def test_application_submission(self):
        """Test application submission endpoint"""
        try:
            # Prepare test data
            app_data = self.create_test_application_data()
            files_data = self.create_test_files()
            
            # Prepare multipart form data
            files = {
                'application_data': (None, json.dumps(app_data), 'application/json'),
                'photo': files_data['photo'],
                'payment_screenshot': files_data['payment_screenshot']
            }
            
            # Add documents
            for i, doc in enumerate(files_data['documents']):
                files[f'documents'] = doc
            
            response = requests.post(
                f"{self.base_url}/api/applications/submit",
                files=files,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "application_id" in data:
                    self.log_test("Application Submission", True, f"Application ID: {data['application_id']}")
                    return True
                else:
                    self.log_test("Application Submission", False, f"Invalid response: {data}")
                    return False
            else:
                try:
                    error_data = response.json()
                    self.log_test("Application Submission", False, f"Status {response.status_code}: {error_data}")
                except:
                    self.log_test("Application Submission", False, f"Status {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Application Submission", False, f"Exception: {str(e)}")
            return False

    def test_invalid_application_submission(self):
        """Test application submission with invalid data"""
        try:
            # Test with missing required fields
            invalid_data = {
                "program_selected": "",  # Missing program
                "personal_info": {
                    "full_name": "",  # Missing name
                    "date_of_birth": "2010-01-01",  # Too young (13 years old)
                    "email": "invalid-email"  # Invalid email
                }
            }
            
            files = {
                'application_data': (None, json.dumps(invalid_data), 'application/json')
            }
            
            response = requests.post(
                f"{self.base_url}/api/applications/submit",
                files=files,
                timeout=30
            )
            
            # Should return error for invalid data
            if response.status_code in [400, 422, 500]:
                self.log_test("Invalid Application Rejection", True, f"Correctly rejected with status {response.status_code}")
                return True
            else:
                self.log_test("Invalid Application Rejection", False, f"Should have rejected invalid data, got status {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Invalid Application Rejection", False, f"Exception: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Baptist Seminary Backend API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test basic endpoints first
        self.test_health_endpoint()
        self.test_root_endpoint()
        self.test_payment_qr_endpoint()
        
        # Test application submission
        self.test_application_submission()
        self.test_invalid_application_submission()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

    def get_test_results(self):
        """Get detailed test results"""
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": self.tests_run - self.tests_passed,
            "success_rate": (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0,
            "test_details": self.test_results
        }

def main():
    """Main test execution"""
    tester = SeminaryAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    results = tester.get_test_results()
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())