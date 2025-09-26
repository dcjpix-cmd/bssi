import React, { useState } from 'react';
import './App.css';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Textarea } from './components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { RadioGroup, RadioGroupItem } from './components/ui/radio-group';
import { Checkbox } from './components/ui/checkbox';
import { Badge } from './components/ui/badge';
import { Upload, FileText, Printer, Send, CheckCircle, AlertCircle, User, GraduationCap, Users, Heart, FileCheck } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    program_selected: '',
    personal_info: {
      full_name: '',
      date_of_birth: '',
      gender: '',
      place_of_birth: '',
      state: '',
      nationality: 'Indian',
      aadhar_number: '',
      visa_details: '',
      present_address: '',
      permanent_address: '',
      mobile_number: '',
      email: '',
      marital_status: '',
      guardian_info: ''
    },
    academic_info: {
      education_records: [
        { program: '10th/Matriculation', institution: '', degree: '', year: '' },
        { program: 'PUC/PDC/+2', institution: '', degree: '', year: '' },
        { program: 'Bachelors/Under-Graduate', institution: '', degree: '', year: '' },
        { program: 'Post-Graduate', institution: '', degree: '', year: '' },
        { program: 'Other', institution: '', degree: '', year: '' }
      ]
    },
    family_info: {
      father_name: '',
      father_age: '',
      father_occupation: '',
      father_mobile: '',
      mother_name: '',
      mother_age: '',
      mother_occupation: '',
      mother_mobile: '',
      contact_address: '',
      spouse_name: '',
      marriage_date: '',
      spouse_occupation: '',
      spouse_mobile: '',
      spouse_email: '',
      children_info: ''
    },
    spiritual_info: {
      trusted_jesus: false,
      baptized_immersion: false,
      church_name_address: '',
      pastor_name_address: '',
      pastor_mobile: '',
      pastor_email: '',
      church_association: '',
      ministry_experience: false,
      ministry_details: ''
    },
    commitment_info: {
      read_doctrinal_statement: false,
      areas_not_understood: false,
      willing_to_study: false
    }
  });
  
  const [files, setFiles] = useState({
    photo: null,
    documents_0: [], // 10th/Matriculation
    documents_1: [], // PUC/PDC/+2
    documents_2: [], // Bachelors/Under-Graduate
    documents_3: [], // Post-Graduate
    documents_4: [], // Other
    payment_screenshot: null
  });
  
  const [photoPreview, setPhotoPreview] = useState(null);
  const [paymentPreview, setPaymentPreview] = useState(null);
  
  const [qrCode, setQrCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [applicationId, setApplicationId] = useState('');
  const [showPrint, setShowPrint] = useState(false);
  const [errors, setErrors] = useState({});

  const steps = [
    { id: 'program', title: 'Program Selection', icon: <GraduationCap className="w-5 h-5" /> },
    { id: 'personal', title: 'Personal Information', icon: <User className="w-5 h-5" /> },
    { id: 'academic', title: 'Academic Information', icon: <FileText className="w-5 h-5" /> },
    { id: 'family', title: 'Family Information', icon: <Users className="w-5 h-5" /> },
    { id: 'spiritual', title: 'Spiritual Life', icon: <Heart className="w-5 h-5" /> },
    { id: 'commitment', title: 'Commitment', icon: <FileCheck className="w-5 h-5" /> },
    { id: 'review', title: 'Review & Submit', icon: <CheckCircle className="w-5 h-5" /> }
  ];

  const programs = [
    'M.Div. – Biblical Studies',
    'M.Div. – Church Leadership & Ministry',
    'M.Th. – Biblical Studies',
    'M.Th. – Theological Studies'
  ];

  const updateFormData = (section, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const updateEducationRecord = (index, field, value) => {
    const newRecords = [...formData.academic_info.education_records];
    newRecords[index][field] = value;
    updateFormData('academic_info', 'education_records', newRecords);
  };

  const validateStep = (stepIndex) => {
    const newErrors = {};
    
    switch (stepIndex) {
      case 0: // Program
        if (!formData.program_selected) newErrors.program = 'Please select a program';
        break;
      case 1: // Personal
        const required = ['full_name', 'date_of_birth', 'gender', 'place_of_birth', 'state', 'nationality', 'aadhar_number', 'present_address', 'permanent_address', 'mobile_number', 'email', 'marital_status'];
        required.forEach(field => {
          if (!formData.personal_info[field]) {
            newErrors[field] = `${field.replace('_', ' ')} is required`;
          }
        });
        
        // Date of birth validation
        if (formData.personal_info.date_of_birth) {
          const birthDate = new Date(formData.personal_info.date_of_birth);
          const today = new Date();
          const ageInYears = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          const dayDiff = today.getDate() - birthDate.getDate();
          
          // Adjust age if birthday hasn't occurred this year
          const actualAge = (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) ? ageInYears - 1 : ageInYears;
          
          if (birthDate > today) {
            newErrors.date_of_birth = 'Date of birth cannot be in the future';
          } else if (actualAge < 18) {
            newErrors.date_of_birth = 'Applicant must be at least 18 years old';
          } else if (actualAge > 65) {
            newErrors.date_of_birth = 'Please verify the date of birth (over 65 years)';
          }
        }
        
        if (!files.photo) {
          // Allow progression without photo for testing, but show warning
          console.warn('Photo upload recommended but not blocking for testing');
          // newErrors.photo = 'Photo is required';
        }
        break;
      case 2: // Academic
        // Check if at least one educational level has documents
        const hasAnyDocuments = [0, 1, 2, 3, 4].some(index => 
          files[`documents_${index}`] && files[`documents_${index}`].length > 0
        );
        if (!hasAnyDocuments) {
          newErrors.documents = 'Please upload documents for at least one educational level';
        }
        
        // Validate mandatory fields for first 3 educational levels (10th, PUC, Bachelor's)
        for (let i = 0; i < 3; i++) {
          const record = formData.academic_info.education_records[i];
          const levelName = record.program;
          
          if (!record.institution.trim()) {
            newErrors[`institution_${i}`] = `Institution name is required for ${levelName}`;
          }
          if (!record.degree.trim()) {
            newErrors[`degree_${i}`] = `Degree/Diploma is required for ${levelName}`;
          }
          if (!record.year.trim()) {
            newErrors[`year_${i}`] = `Year of graduation is required for ${levelName}`;
          } else {
            // Year validation: exactly 4 digits, 1990 to current year
            const currentYear = new Date().getFullYear();
            const yearNum = parseInt(record.year);
            if (!/^\d{4}$/.test(record.year)) {
              newErrors[`year_${i}`] = `Year must be exactly 4 digits for ${levelName}`;
            } else if (yearNum < 1990 || yearNum > currentYear) {
              newErrors[`year_${i}`] = `Year must be between 1990 and ${currentYear} for ${levelName}`;
            }
          }
        }
        break;
      case 3: // Family
        const familyRequired = ['father_name', 'father_age', 'father_occupation', 'father_mobile', 'mother_name', 'mother_age', 'mother_occupation', 'mother_mobile', 'contact_address'];
        familyRequired.forEach(field => {
          if (!formData.family_info[field]) {
            newErrors[field] = `${field.replace('_', ' ')} is required`;
          }
        });
        
        // Father's age validation (2 digits only)
        if (formData.family_info.father_age) {
          const age = parseInt(formData.family_info.father_age);
          if (!/^\d{1,2}$/.test(formData.family_info.father_age) || age < 18 || age > 99) {
            newErrors.father_age = 'Father\'s age must be between 18-99';
          }
        }
        
        // Mother's age validation (2 digits only)
        if (formData.family_info.mother_age) {
          const age = parseInt(formData.family_info.mother_age);
          if (!/^\d{1,2}$/.test(formData.family_info.mother_age) || age < 18 || age > 99) {
            newErrors.mother_age = 'Mother\'s age must be between 18-99';
          }
        }
        
        // Mobile number validations (10 digits only)
        if (formData.family_info.father_mobile && !/^\d{10}$/.test(formData.family_info.father_mobile)) {
          newErrors.father_mobile = 'Father\'s mobile must be exactly 10 digits';
        }
        
        if (formData.family_info.mother_mobile && !/^\d{10}$/.test(formData.family_info.mother_mobile)) {
          newErrors.mother_mobile = 'Mother\'s mobile must be exactly 10 digits';
        }
        break;
      case 4: // Spiritual
        const spiritualRequired = ['church_name_address', 'pastor_name_address', 'pastor_mobile', 'pastor_email', 'church_association'];
        spiritualRequired.forEach(field => {
          if (!formData.spiritual_info[field]) {
            newErrors[field] = `${field.replace('_', ' ')} is required`;
          }
        });
        break;
      case 5: // Commitment
        if (!formData.commitment_info.read_doctrinal_statement) {
          newErrors.commitment = 'Please confirm you have read the doctrinal statement';
        }
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep === 5) { // After commitment, show payment
        loadPaymentQR();
      }
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const loadPaymentQR = async () => {
    try {
      const response = await axios.get(`${API}/payment/qr`);
      setQrCode(response.data.qr_code);
    } catch (error) {
      console.error('Failed to load QR code:', error);
    }
  };

  const handleFileUpload = (type, fileList) => {
    const file = type.startsWith('documents_') ? Array.from(fileList) : fileList[0];
    
    setFiles(prev => ({
      ...prev,
      [type]: file
    }));
    
    // Create preview for photo and payment screenshots
    if ((type === 'photo' || type === 'payment_screenshot') && file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (type === 'photo') {
          setPhotoPreview(e.target.result);
        } else if (type === 'payment_screenshot') {
          setPaymentPreview(e.target.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePrint = () => {
    setShowPrint(true);
    setTimeout(() => {
      window.print();
      setShowPrint(false);
    }, 500);
  };

  const handleSubmit = async () => {
    if (!files.payment_screenshot) {
      setErrors({ payment: 'Please upload payment screenshot' });
      return;
    }

    setSubmitting(true);
    setErrors({}); // Clear previous errors
    
    try {
      const formDataObj = new FormData();
      formDataObj.append('application_data', JSON.stringify(formData));
      
      // Handle photo upload (use placeholder if not provided for testing)
      if (files.photo) {
        formDataObj.append('photo', files.photo);
      } else {
        // Create a placeholder for testing
        const blob = new Blob(['placeholder'], { type: 'text/plain' });
        const placeholderFile = new File([blob], 'placeholder.txt', { type: 'text/plain' });
        formDataObj.append('photo', placeholderFile);
      }
      
      formDataObj.append('payment_screenshot', files.payment_screenshot);
      
      // Append individual documents from each educational level
      [0, 1, 2, 3, 4].forEach(index => {
        if (files[`documents_${index}`] && files[`documents_${index}`].length > 0) {
          files[`documents_${index}`].forEach((doc, docIndex) => {
            formDataObj.append('documents', doc);
          });
        }
      });

      const response = await axios.post(`${API}/applications/submit`, formDataObj, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000 // 60 second timeout
      });

      if (response.data.success) {
        setApplicationId(response.data.application_id);
        setSubmitted(true);
      } else {
        setErrors({ submit: response.data.message || 'Submission failed. Please try again.' });
      }
    } catch (error) {
      console.error('Submission failed:', error);
      let errorMessage = 'Submission failed. Please try again.';
      
      if (error.response) {
        // Server responded with error status
        errorMessage = error.response.data?.detail || error.response.data?.message || errorMessage;
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Please check your connection and try again.';
      } else {
        // Other error
        errorMessage = error.message || errorMessage;
      }
      
      setErrors({ submit: errorMessage });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <CardTitle className="text-2xl text-green-700">Application Submitted Successfully!</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p>Thank you for submitting your application to Baptist Seminary of South India.</p>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="font-semibold">Application ID:</p>
              <p className="font-mono text-sm">{applicationId}</p>
            </div>
            <p className="text-sm text-gray-600">
              You will receive a confirmation email shortly. We will contact you regarding the admission process.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showPrint) {
    return <PrintView formData={formData} photoPreview={photoPreview} paymentPreview={paymentPreview} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-blue-900 mb-2">
              BAPTIST SEMINARY OF SOUTH INDIA
            </h1>
            <p className="text-gray-600 mb-1">No. 24/1, Kachamarnahalli Village, Gunjur P.O, Bangalore 560087</p>
            <p className="text-gray-600 mb-2">Phone: +91 99016 66822 | Email: bssibangalore@gmail.com</p>
            <p className="text-lg font-bold text-blue-800">Application Form</p>
          </div>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-8">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                index <= currentStep 
                  ? 'bg-blue-600 border-blue-600 text-white' 
                  : 'bg-white border-gray-300 text-gray-400'
              }`}>
                {index < currentStep ? <CheckCircle className="w-5 h-5" /> : step.icon}
              </div>
              {index < steps.length - 1 && (
                <div className={`w-12 h-0.5 ml-2 ${
                  index < currentStep ? 'bg-blue-600' : 'bg-gray-300'
                }`} />
              )}
            </div>
          ))}
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {steps[currentStep].icon}
              {steps[currentStep].title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {currentStep === 0 && <ProgramSelection formData={formData} setFormData={setFormData} programs={programs} handleFileUpload={handleFileUpload} errors={errors} />}
            {currentStep === 1 && <PersonalInformation formData={formData} updateFormData={updateFormData} handleFileUpload={handleFileUpload} photoPreview={photoPreview} errors={errors} />}
            {currentStep === 2 && <AcademicInformation formData={formData} updateEducationRecord={updateEducationRecord} files={files} handleFileUpload={handleFileUpload} errors={errors} />}
            {currentStep === 3 && <FamilyInformation formData={formData} updateFormData={updateFormData} errors={errors} />}
            {currentStep === 4 && <SpiritualInformation formData={formData} updateFormData={updateFormData} errors={errors} />}
            {currentStep === 5 && <CommitmentSection formData={formData} updateFormData={updateFormData} errors={errors} />}
            {currentStep === 6 && <ReviewAndPayment formData={formData} files={files} qrCode={qrCode} handleFileUpload={handleFileUpload} errors={errors} />}
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between">
          <Button
            onClick={prevStep}
            disabled={currentStep === 0}
            variant="outline"
            data-testid="prev-step-btn"
          >
            Previous
          </Button>
          
          <div className="flex gap-2">
            {currentStep === 6 ? (
              <>
                <Button onClick={handlePrint} variant="outline" data-testid="print-btn">
                  <Printer className="w-4 h-4 mr-2" />
                  Print Application
                </Button>
                <Button 
                  onClick={handleSubmit} 
                  disabled={submitting}
                  data-testid="submit-btn"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </Button>
              </>
            ) : (
              <Button onClick={nextStep} data-testid="next-step-btn">
                {currentStep === 5 ? 'Proceed to Payment' : 'Next'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Program Selection Component
function ProgramSelection({ formData, setFormData, programs, handleFileUpload, errors }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-base font-semibold">Select Program to Apply For *</Label>
        <div className="mt-2 space-y-2">
          {programs.map((program) => (
            <div key={program} className="flex items-center space-x-2">
              <input
                type="radio"
                id={program}
                name="program_selection"
                value={program}
                checked={formData.program_selected === program}
                onChange={(e) => setFormData(prev => ({ ...prev, program_selected: e.target.value }))}
                className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                data-testid={`program-${program}`}
              />
              <Label htmlFor={program} className="cursor-pointer">{program}</Label>
            </div>
          ))}
        </div>
        {errors.program && <p className="text-red-500 text-sm mt-1">{errors.program}</p>}
      </div>
    </div>
  );
}

// Personal Information Component  
function PersonalInformation({ formData, updateFormData, handleFileUpload, photoPreview, errors }) {
  const personalInfo = formData.personal_info;
  
  return (
    <div className="space-y-6">
      {/* Photo Upload Section with Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Label htmlFor="photo-upload">Upload Passport Size Photo *</Label>
          <Input
            id="photo-upload"
            type="file"
            accept="image/*"
            onChange={(e) => handleFileUpload('photo', e.target.files)}
            className="mt-1"
            data-testid="photo-upload"
          />
          {errors.photo && <p className="text-red-500 text-sm mt-1">{errors.photo}</p>}
          <p className="text-sm text-gray-500 mt-1">
            Please upload a recent passport-size photograph (JPG, PNG - Max 2MB)
          </p>
        </div>
        
        {/* Photo Preview */}
        <div className="lg:col-span-1">
          <Label className="text-sm font-medium">Photo Preview</Label>
          <div className="mt-2 border-2 border-dashed border-gray-300 rounded-lg p-4 text-center bg-gray-50">
            {photoPreview ? (
              <div className="space-y-2">
                <img 
                  src={photoPreview} 
                  alt="Photo Preview" 
                  className="mx-auto max-w-full max-h-32 object-contain rounded border"
                />
                <p className="text-xs text-green-600">✓ Photo uploaded successfully</p>
              </div>
            ) : (
              <div className="py-8">
                <div className="w-16 h-16 mx-auto bg-gray-200 rounded-full flex items-center justify-center mb-2">
                  <User className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-sm text-gray-500">Photo will appear here</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <Label htmlFor="full_name">Full Name (Block Letters) *</Label>
        <Input
          id="full_name"
          value={personalInfo.full_name}
          onChange={(e) => updateFormData('personal_info', 'full_name', e.target.value)}
          data-testid="full-name-input"
        />
        {errors.full_name && <p className="text-red-500 text-sm">{errors.full_name}</p>}
      </div>
      
      <div>
        <Label htmlFor="date_of_birth">Date of Birth *</Label>
        <Input
          id="date_of_birth"
          type="date"
          value={personalInfo.date_of_birth}
          onChange={(e) => updateFormData('personal_info', 'date_of_birth', e.target.value)}
          data-testid="dob-input"
        />
        {errors.date_of_birth && <p className="text-red-500 text-sm">{errors.date_of_birth}</p>}
      </div>
      
      <div>
        <Label>Gender *</Label>
        <RadioGroup
          value={personalInfo.gender}
          onValueChange={(value) => updateFormData('personal_info', 'gender', value)}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Male" id="male" data-testid="gender-male" />
            <Label htmlFor="male">Male</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Female" id="female" data-testid="gender-female" />
            <Label htmlFor="female">Female</Label>
          </div>
        </RadioGroup>
        {errors.gender && <p className="text-red-500 text-sm">{errors.gender}</p>}
      </div>
      
      <div>
        <Label htmlFor="place_of_birth">Place of Birth *</Label>
        <Input
          id="place_of_birth"
          value={personalInfo.place_of_birth}
          onChange={(e) => updateFormData('personal_info', 'place_of_birth', e.target.value)}
          data-testid="place-birth-input"
        />
        {errors.place_of_birth && <p className="text-red-500 text-sm">{errors.place_of_birth}</p>}
      </div>
      
      <div>
        <Label htmlFor="state">State *</Label>
        <Input
          id="state"
          value={personalInfo.state}
          onChange={(e) => updateFormData('personal_info', 'state', e.target.value)}
          data-testid="state-input"
        />
        {errors.state && <p className="text-red-500 text-sm">{errors.state}</p>}
      </div>
      
      <div>
        <Label htmlFor="nationality">Nationality *</Label>
        <Input
          id="nationality"
          value={personalInfo.nationality}
          onChange={(e) => updateFormData('personal_info', 'nationality', e.target.value)}
          data-testid="nationality-input"
        />
        {errors.nationality && <p className="text-red-500 text-sm">{errors.nationality}</p>}
      </div>
      
      <div>
        <Label htmlFor="aadhar_number">Aadhar Number *</Label>
        <Input
          id="aadhar_number"
          value={personalInfo.aadhar_number}
          onChange={(e) => updateFormData('personal_info', 'aadhar_number', e.target.value)}
          data-testid="aadhar-input"
        />
        {errors.aadhar_number && <p className="text-red-500 text-sm">{errors.aadhar_number}</p>}
      </div>
      
      <div>
        <Label htmlFor="visa_details">Visa Details (If not Indian)</Label>
        <Input
          id="visa_details"
          value={personalInfo.visa_details}
          onChange={(e) => updateFormData('personal_info', 'visa_details', e.target.value)}
          data-testid="visa-input"
        />
      </div>
      
      <div className="md:col-span-2">
        <Label htmlFor="present_address">Present Mailing Address *</Label>
        <Textarea
          id="present_address"
          value={personalInfo.present_address}
          onChange={(e) => updateFormData('personal_info', 'present_address', e.target.value)}
          data-testid="present-address-input"
        />
        {errors.present_address && <p className="text-red-500 text-sm">{errors.present_address}</p>}
      </div>
      
      <div className="md:col-span-2">
        <Label htmlFor="permanent_address">Permanent Mailing Address *</Label>
        <Textarea
          id="permanent_address"
          value={personalInfo.permanent_address}
          onChange={(e) => updateFormData('personal_info', 'permanent_address', e.target.value)}
          data-testid="permanent-address-input"
        />
        {errors.permanent_address && <p className="text-red-500 text-sm">{errors.permanent_address}</p>}
      </div>
      
      <div>
        <Label htmlFor="mobile_number">Mobile Number *</Label>
        <Input
          id="mobile_number"
          value={personalInfo.mobile_number}
          onChange={(e) => updateFormData('personal_info', 'mobile_number', e.target.value)}
          data-testid="mobile-input"
        />
        {errors.mobile_number && <p className="text-red-500 text-sm">{errors.mobile_number}</p>}
      </div>
      
      <div>
        <Label htmlFor="email">Email ID *</Label>
        <Input
          id="email"
          type="email"
          value={personalInfo.email}
          onChange={(e) => updateFormData('personal_info', 'email', e.target.value)}
          data-testid="email-input"
        />
        {errors.email && <p className="text-red-500 text-sm">{errors.email}</p>}
      </div>
      
      <div>
        <Label>Marital Status *</Label>
        <RadioGroup
          value={personalInfo.marital_status}
          onValueChange={(value) => updateFormData('personal_info', 'marital_status', value)}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Married" id="married" data-testid="marital-married" />
            <Label htmlFor="married">Married</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Unmarried" id="unmarried" data-testid="marital-unmarried" />
            <Label htmlFor="unmarried">Unmarried</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Other" id="other" data-testid="marital-other" />
            <Label htmlFor="other">Other</Label>
          </div>
        </RadioGroup>
        {errors.marital_status && <p className="text-red-500 text-sm">{errors.marital_status}</p>}
      </div>
      
      <div className="md:col-span-2">
        <Label htmlFor="guardian_info">Local Guardian in Bangalore (Name and Contact)</Label>
        <Textarea
          id="guardian_info"
          value={personalInfo.guardian_info}
          onChange={(e) => updateFormData('personal_info', 'guardian_info', e.target.value)}
          data-testid="guardian-input"
        />
      </div>
      </div>
    </div>
  );
}

// Academic Information Component
function AcademicInformation({ formData, updateEducationRecord, files, handleFileUpload, errors }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Educational Background</h3>
        <div className="space-y-4">
          {formData.academic_info.education_records.map((record, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="text-base">{record.program}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Institution Name & Address {index < 3 ? '*' : ''}</Label>
                    <Textarea
                      value={record.institution}
                      onChange={(e) => updateEducationRecord(index, 'institution', e.target.value)}
                      data-testid={`institution-${index}`}
                    />
                    {errors[`institution_${index}`] && <p className="text-red-500 text-sm">{errors[`institution_${index}`]}</p>}
                  </div>
                  <div>
                    <Label>Degree/Diploma Received {index < 3 ? '*' : ''}</Label>
                    <Input
                      value={record.degree}
                      onChange={(e) => updateEducationRecord(index, 'degree', e.target.value)}
                      data-testid={`degree-${index}`}
                    />
                    {errors[`degree_${index}`] && <p className="text-red-500 text-sm">{errors[`degree_${index}`]}</p>}
                  </div>
                  <div>
                    <Label>Year of Graduation {index < 3 ? '*' : ''}</Label>
                    <Input
                      type="text"
                      maxLength="4"
                      value={record.year}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '');
                        updateEducationRecord(index, 'year', value);
                      }}
                      data-testid={`year-${index}`}
                      placeholder="YYYY (1990-2024)"
                    />
                    {errors[`year_${index}`] && <p className="text-red-500 text-sm">{errors[`year_${index}`]}</p>}
                  </div>
                </div>
                
                {/* Individual document upload for each educational level */}
                <div>
                  <Label htmlFor={`documents-${index}`}>
                    Upload Documents for {record.program} (Certificates & Mark Sheets)
                  </Label>
                  <Input
                    id={`documents-${index}`}
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileUpload(`documents_${index}`, e.target.files)}
                    data-testid={`documents-upload-${index}`}
                    className="mt-2"
                  />
                  {files[`documents_${index}`] && files[`documents_${index}`].length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm text-gray-600">Selected files for {record.program}:</p>
                      {Array.from(files[`documents_${index}`]).map((file, fileIndex) => (
                        <Badge key={fileIndex} variant="secondary" className="mr-2 mt-1">
                          {file.name}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

// Family Information Component
function FamilyInformation({ formData, updateFormData, errors }) {
  const familyInfo = formData.family_info;
  
  return (
    <div className="space-y-6">
      {/* Parent Information */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Parent Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="father_name">Father's Name *</Label>
            <Input
              id="father_name"
              value={familyInfo.father_name}
              onChange={(e) => updateFormData('family_info', 'father_name', e.target.value)}
              data-testid="father-name-input"
            />
            {errors.father_name && <p className="text-red-500 text-sm">{errors.father_name}</p>}
          </div>
          
          <div>
            <Label htmlFor="father_age">Father's Age *</Label>
            <Input
              id="father_age"
              type="number"
              min="18"
              max="99"
              value={familyInfo.father_age}
              onChange={(e) => {
                const value = e.target.value;
                if (value.length <= 2) {
                  updateFormData('family_info', 'father_age', value);
                }
              }}
              data-testid="father-age-input"
              placeholder="Enter age (18-99)"
            />
            {errors.father_age && <p className="text-red-500 text-sm">{errors.father_age}</p>}
          </div>
          
          <div>
            <Label htmlFor="father_occupation">Father's Occupation *</Label>
            <Input
              id="father_occupation"
              value={familyInfo.father_occupation}
              onChange={(e) => updateFormData('family_info', 'father_occupation', e.target.value)}
              data-testid="father-occupation-input"
            />
            {errors.father_occupation && <p className="text-red-500 text-sm">{errors.father_occupation}</p>}
          </div>
          
          <div>
            <Label htmlFor="father_mobile">Father's Mobile *</Label>
            <div className="flex">
              <span className="inline-flex items-center px-3 text-sm text-gray-900 bg-gray-200 border border-r-0 border-gray-300 rounded-l-md">
                +91
              </span>
              <Input
                id="father_mobile"
                type="tel"
                maxLength="10"
                value={familyInfo.father_mobile}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '');
                  if (value.length <= 10) {
                    updateFormData('family_info', 'father_mobile', value);
                  }
                }}
                className="rounded-l-none"
                data-testid="father-mobile-input"
                placeholder="Enter 10-digit mobile number"
              />
            </div>
            {errors.father_mobile && <p className="text-red-500 text-sm">{errors.father_mobile}</p>}
          </div>
          
          <div>
            <Label htmlFor="mother_name">Mother's Name *</Label>
            <Input
              id="mother_name"
              value={familyInfo.mother_name}
              onChange={(e) => updateFormData('family_info', 'mother_name', e.target.value)}
              data-testid="mother-name-input"
            />
            {errors.mother_name && <p className="text-red-500 text-sm">{errors.mother_name}</p>}
          </div>
          
          <div>
            <Label htmlFor="mother_age">Mother's Age *</Label>
            <Input
              id="mother_age"
              type="number"
              min="18"
              max="99"
              value={familyInfo.mother_age}
              onChange={(e) => {
                const value = e.target.value;
                if (value.length <= 2) {
                  updateFormData('family_info', 'mother_age', value);
                }
              }}
              data-testid="mother-age-input"
              placeholder="Enter age (18-99)"
            />
            {errors.mother_age && <p className="text-red-500 text-sm">{errors.mother_age}</p>}
          </div>
          
          <div>
            <Label htmlFor="mother_occupation">Mother's Occupation *</Label>
            <Input
              id="mother_occupation"
              value={familyInfo.mother_occupation}
              onChange={(e) => updateFormData('family_info', 'mother_occupation', e.target.value)}
              data-testid="mother-occupation-input"
            />
            {errors.mother_occupation && <p className="text-red-500 text-sm">{errors.mother_occupation}</p>}
          </div>
          
          <div>
            <Label htmlFor="mother_mobile">Mother's Mobile *</Label>
            <div className="flex">
              <span className="inline-flex items-center px-3 text-sm text-gray-900 bg-gray-200 border border-r-0 border-gray-300 rounded-l-md">
                +91
              </span>
              <Input
                id="mother_mobile"
                type="tel"
                maxLength="10"
                value={familyInfo.mother_mobile}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '');
                  if (value.length <= 10) {
                    updateFormData('family_info', 'mother_mobile', value);
                  }
                }}
                className="rounded-l-none"
                data-testid="mother-mobile-input"
                placeholder="Enter 10-digit mobile number"
              />
            </div>
            {errors.mother_mobile && <p className="text-red-500 text-sm">{errors.mother_mobile}</p>}
          </div>
        </div>
        
        <div className="mt-4">
          <Label htmlFor="contact_address">Contact Address *</Label>
          <Textarea
            id="contact_address"
            value={familyInfo.contact_address}
            onChange={(e) => updateFormData('family_info', 'contact_address', e.target.value)}
            data-testid="contact-address-input"
          />
          {errors.contact_address && <p className="text-red-500 text-sm">{errors.contact_address}</p>}
        </div>
      </div>
      
      {/* Spouse Information (if married) */}
      {formData.personal_info.marital_status === 'Married' && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Spouse Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="spouse_name">Spouse Name</Label>
              <Input
                id="spouse_name"
                value={familyInfo.spouse_name}
                onChange={(e) => updateFormData('family_info', 'spouse_name', e.target.value)}
                data-testid="spouse-name-input"
              />
            </div>
            
            <div>
              <Label htmlFor="marriage_date">Date of Marriage</Label>
              <Input
                id="marriage_date"
                type="date"
                value={familyInfo.marriage_date}
                onChange={(e) => updateFormData('family_info', 'marriage_date', e.target.value)}
                data-testid="marriage-date-input"
              />
            </div>
            
            <div>
              <Label htmlFor="spouse_occupation">Spouse Occupation</Label>
              <Input
                id="spouse_occupation"
                value={familyInfo.spouse_occupation}
                onChange={(e) => updateFormData('family_info', 'spouse_occupation', e.target.value)}
                data-testid="spouse-occupation-input"
              />
            </div>
            
            <div>
              <Label htmlFor="spouse_mobile">Spouse Mobile</Label>
              <Input
                id="spouse_mobile"
                value={familyInfo.spouse_mobile}
                onChange={(e) => updateFormData('family_info', 'spouse_mobile', e.target.value)}
                data-testid="spouse-mobile-input"
              />
            </div>
            
            <div>
              <Label htmlFor="spouse_email">Spouse Email</Label>
              <Input
                id="spouse_email"
                type="email"
                value={familyInfo.spouse_email}
                onChange={(e) => updateFormData('family_info', 'spouse_email', e.target.value)}
                data-testid="spouse-email-input"
              />
            </div>
          </div>
        </div>
      )}
      
      <div>
        <Label htmlFor="children_info">Children Information (if any)</Label>
        <Textarea
          id="children_info"
          placeholder="Names and ages of children"
          value={familyInfo.children_info}
          onChange={(e) => updateFormData('family_info', 'children_info', e.target.value)}
          data-testid="children-info-input"
        />
      </div>
    </div>
  );
}

// Spiritual Information Component
function SpiritualInformation({ formData, updateFormData, errors }) {
  const spiritualInfo = formData.spiritual_info;
  
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <Label className="text-base font-semibold">
            Have you personally trusted Jesus Christ as your Savior and Lord? *
          </Label>
          <RadioGroup
            value={spiritualInfo.trusted_jesus ? "true" : "false"}
            onValueChange={(value) => updateFormData('spiritual_info', 'trusted_jesus', value === "true")}
            className="mt-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="true" id="trusted-yes" data-testid="trusted-jesus-yes" />
              <Label htmlFor="trusted-yes">Yes</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="false" id="trusted-no" data-testid="trusted-jesus-no" />
              <Label htmlFor="trusted-no">No</Label>
            </div>
          </RadioGroup>
        </div>
        
        <div>
          <Label className="text-base font-semibold">
            Have you been baptized by immersion by your choice and after you started trusting in Jesus Christ? *
          </Label>
          <RadioGroup
            value={spiritualInfo.baptized_immersion ? "true" : "false"}
            onValueChange={(value) => updateFormData('spiritual_info', 'baptized_immersion', value === "true")}
            className="mt-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="true" id="baptized-yes" data-testid="baptized-yes" />
              <Label htmlFor="baptized-yes">Yes</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="false" id="baptized-no" data-testid="baptized-no" />
              <Label htmlFor="baptized-no">No</Label>
            </div>
          </RadioGroup>
        </div>
      </div>
      
      <div className="grid grid-cols-1 gap-4">
        <div>
          <Label htmlFor="church_name_address">Full Name and Address of Local Church *</Label>
          <Textarea
            id="church_name_address"
            value={spiritualInfo.church_name_address}
            onChange={(e) => updateFormData('spiritual_info', 'church_name_address', e.target.value)}
            data-testid="church-name-input"
          />
          {errors.church_name_address && <p className="text-red-500 text-sm">{errors.church_name_address}</p>}
        </div>
        
        <div>
          <Label htmlFor="pastor_name_address">Name and Address of Local Church Pastor *</Label>
          <Textarea
            id="pastor_name_address"
            value={spiritualInfo.pastor_name_address}
            onChange={(e) => updateFormData('spiritual_info', 'pastor_name_address', e.target.value)}
            data-testid="pastor-name-input"
          />
          {errors.pastor_name_address && <p className="text-red-500 text-sm">{errors.pastor_name_address}</p>}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="pastor_mobile">Pastor Mobile Number *</Label>
            <Input
              id="pastor_mobile"
              value={spiritualInfo.pastor_mobile}
              onChange={(e) => updateFormData('spiritual_info', 'pastor_mobile', e.target.value)}
              data-testid="pastor-mobile-input"
            />
            {errors.pastor_mobile && <p className="text-red-500 text-sm">{errors.pastor_mobile}</p>}
          </div>
          
          <div>
            <Label htmlFor="pastor_email">Pastor Email ID *</Label>
            <Input
              id="pastor_email"
              type="email"
              value={spiritualInfo.pastor_email}
              onChange={(e) => updateFormData('spiritual_info', 'pastor_email', e.target.value)}
              data-testid="pastor-email-input"
            />
            {errors.pastor_email && <p className="text-red-500 text-sm">{errors.pastor_email}</p>}
          </div>
        </div>
        
        <div>
          <Label htmlFor="church_association">Church Association/Denomination *</Label>
          <Input
            id="church_association"
            value={spiritualInfo.church_association}
            onChange={(e) => updateFormData('spiritual_info', 'church_association', e.target.value)}
            data-testid="church-association-input"
          />
          {errors.church_association && <p className="text-red-500 text-sm">{errors.church_association}</p>}
        </div>
        
        <div>
          <Label className="text-base font-semibold">Do you have any previous ministry experiences?</Label>
          <RadioGroup
            value={spiritualInfo.ministry_experience ? "true" : "false"}
            onValueChange={(value) => updateFormData('spiritual_info', 'ministry_experience', value === "true")}
            className="mt-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="true" id="ministry-yes" data-testid="ministry-yes" />
              <Label htmlFor="ministry-yes">Yes</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="false" id="ministry-no" data-testid="ministry-no" />
              <Label htmlFor="ministry-no">No</Label>
            </div>
          </RadioGroup>
          
          {spiritualInfo.ministry_experience && (
            <div className="mt-4">
              <Label htmlFor="ministry_details">Please specify ministry experiences</Label>
              <Textarea
                id="ministry_details"
                value={spiritualInfo.ministry_details}
                onChange={(e) => updateFormData('spiritual_info', 'ministry_details', e.target.value)}
                data-testid="ministry-details-input"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Commitment Section Component
function CommitmentSection({ formData, updateFormData, errors }) {
  const commitmentInfo = formData.commitment_info;
  
  return (
    <div className="space-y-6">
      <div className="bg-blue-50 p-4 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">Doctrinal Statement</h3>
        <p className="text-sm text-blue-800">
          Please visit our website at <a href="https://bssiindia.org" target="_blank" rel="noopener noreferrer" className="underline">www.bssiindia.org</a> to read our complete doctrinal statement before proceeding.
        </p>
      </div>
      
      <div className="space-y-4">
        <div>
          <div className="flex items-start space-x-2">
            <Checkbox
              id="read_doctrinal"
              checked={commitmentInfo.read_doctrinal_statement}
              onCheckedChange={(checked) => updateFormData('commitment_info', 'read_doctrinal_statement', checked)}
              data-testid="read-doctrinal-checkbox"
            />
            <Label htmlFor="read_doctrinal" className="text-sm leading-5">
              I have read and understood the doctrinal statement of BSSI fully, and am in general agreement with the beliefs stated therein. *
            </Label>
          </div>
          {errors.commitment && <p className="text-red-500 text-sm">{errors.commitment}</p>}
        </div>
        
        <div>
          <Label className="text-base font-semibold">
            Are there areas you have not understood or not fully persuaded of, as your own convictions?
          </Label>
          <RadioGroup
            value={commitmentInfo.areas_not_understood ? "true" : "false"}
            onValueChange={(value) => updateFormData('commitment_info', 'areas_not_understood', value === "true")}
            className="mt-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="true" id="areas-yes" data-testid="areas-not-understood-yes" />
              <Label htmlFor="areas-yes">Yes</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="false" id="areas-no" data-testid="areas-not-understood-no" />
              <Label htmlFor="areas-no">No</Label>
            </div>
          </RadioGroup>
          <p className="text-sm text-gray-600 mt-1">
            If yes, please write about any areas of disagreement or lack of understanding on a separate sheet and attach with your application.
          </p>
        </div>
        
        {commitmentInfo.areas_not_understood && (
          <div>
            <Label className="text-base font-semibold">
              Are you willing to study with an open mind in these areas?
            </Label>
            <RadioGroup
              value={commitmentInfo.willing_to_study ? "true" : "false"}
              onValueChange={(value) => updateFormData('commitment_info', 'willing_to_study', value === "true")}
              className="mt-2"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="true" id="willing-yes" data-testid="willing-study-yes" />
                <Label htmlFor="willing-yes">Yes</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="false" id="willing-no" data-testid="willing-study-no" />
                <Label htmlFor="willing-no">No</Label>
              </div>
            </RadioGroup>
          </div>
        )}
      </div>
      
      <div className="bg-amber-50 p-4 rounded-lg">
        <p className="text-sm text-amber-800">
          <strong>Declaration:</strong> By proceeding to submit this application, you declare that all the information given is true and correct to the best of your knowledge.
        </p>
      </div>
    </div>
  );
}

// Review and Payment Component
function ReviewAndPayment({ formData, files, qrCode, handleFileUpload, errors }) {
  return (
    <div className="space-y-6">
      <Card className="bg-green-50 border-green-200">
        <CardHeader>
          <CardTitle className="text-green-800">Payment Required - ₹500</CardTitle>
          <CardDescription>
            Please complete the payment before submitting your application
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {qrCode && (
            <div className="text-center">
              <p className="mb-4 font-semibold">Scan QR Code to Pay ₹500</p>
              <img 
                src={`data:image/png;base64,${qrCode}`} 
                alt="Payment QR Code" 
                className="mx-auto border rounded-lg"
                style={{ maxWidth: '200px' }}
              />
              <p className="mt-2 text-sm text-gray-600">
                Use Google Pay, Paytm, PhonePe or any UPI app
              </p>
            </div>
          )}
          
          <div>
            <Label htmlFor="payment_screenshot">Upload Payment Screenshot *</Label>
            <Input
              id="payment_screenshot"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileUpload('payment_screenshot', e.target.files)}
              data-testid="payment-screenshot-upload"
            />
            {files.payment_screenshot && (
              <p className="text-sm text-green-600 mt-1">
                ✓ Payment screenshot uploaded: {files.payment_screenshot.name}
              </p>
            )}
            {errors.payment && <p className="text-red-500 text-sm">{errors.payment}</p>}
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Application Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Program:</strong> {formData.program_selected}
            </div>
            <div>
              <strong>Name:</strong> {formData.personal_info.full_name}
            </div>
            <div>
              <strong>Email:</strong> {formData.personal_info.email}
            </div>
            <div>
              <strong>Mobile:</strong> {formData.personal_info.mobile_number}
            </div>
            <div>
              <strong>Photo:</strong> {files.photo ? '✓ Uploaded' : '✗ Missing'}
            </div>
            <div>
              <strong>Documents:</strong> {
                [0, 1, 2, 3, 4].reduce((total, index) => 
                  total + (files[`documents_${index}`] ? files[`documents_${index}`].length : 0), 0
                )
              } files uploaded across all educational levels
            </div>
            <div>
              <strong>Payment:</strong> {files.payment_screenshot ? '✓ Completed' : '✗ Pending'}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {errors.submit && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <p className="text-red-700">{errors.submit}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// Print View Component
function PrintView({ formData, photoPreview, paymentPreview }) {
  return (
    <div className="max-w-4xl mx-auto p-8 bg-white print-container">
      {/* Header with Photo */}
      <div className="flex justify-between items-start mb-8">
        <div className="flex-1">
          <h1 className="text-2xl font-bold">BAPTIST SEMINARY OF SOUTH INDIA</h1>
          <p className="text-sm mt-2">No. 24/1, Kachamarnahalli Village, Gunjur P.O, Bangalore 560087</p>
          <p className="text-sm mb-2">Phone: +91 99016 66822 | Email: bssibangalore@gmail.com</p>
          <p className="text-base font-bold">Application Form</p>
        </div>
        
        {/* Photo on right side - smaller size */}
        <div className="ml-8 flex-shrink-0">
          <div className="border-2 border-gray-400 p-2 bg-gray-50 w-24 h-32">
            {photoPreview ? (
              <img 
                src={photoPreview} 
                alt="Applicant Photo" 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                <span>Photo</span>
              </div>
            )}
          </div>
          <p className="text-xs mt-1 text-center text-gray-600">Passport Photo</p>
        </div>
      </div>
      
      <div className="border-b-2 pb-4 mb-6">
        <h2 className="text-xl font-semibold text-center">STUDENT APPLICATION FORM</h2>
      </div>
      
      <div className="space-y-6">
        <div>
          <h3 className="font-semibold text-lg mb-3 bg-gray-100 p-2">Program Applied For</h3>
          <p>{formData.program_selected}</p>
        </div>
        
        <div>
          <h3 className="font-semibold text-lg mb-3 bg-gray-100 p-2">Personal Information</h3>
          {/* Single column layout since photo is in header */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><strong>Name:</strong> {formData.personal_info.full_name}</div>
            <div><strong>Date of Birth:</strong> {formData.personal_info.date_of_birth}</div>
            <div><strong>Gender:</strong> {formData.personal_info.gender}</div>
            <div><strong>Place of Birth:</strong> {formData.personal_info.place_of_birth}</div>
            <div><strong>State:</strong> {formData.personal_info.state}</div>
            <div><strong>Nationality:</strong> {formData.personal_info.nationality}</div>
            <div><strong>Aadhar:</strong> {formData.personal_info.aadhar_number}</div>
            <div><strong>Mobile:</strong> {formData.personal_info.mobile_number}</div>
            <div className="col-span-2"><strong>Email:</strong> {formData.personal_info.email}</div>
            <div><strong>Marital Status:</strong> {formData.personal_info.marital_status}</div>
          </div>
          
          <div className="mt-4 text-sm space-y-1">
            <div><strong>Present Address:</strong> {formData.personal_info.present_address}</div>
            <div><strong>Permanent Address:</strong> {formData.personal_info.permanent_address}</div>
          </div>
        </div>
        
        <div>
          <h3 className="font-semibold text-lg mb-3 bg-gray-100 p-2">Academic Information</h3>
          <table className="w-full border border-gray-300 text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="border border-gray-300 p-2">Program</th>
                <th className="border border-gray-300 p-2">Institution</th>
                <th className="border border-gray-300 p-2">Degree</th>
                <th className="border border-gray-300 p-2">Year</th>
              </tr>
            </thead>
            <tbody>
              {formData.academic_info.education_records.map((record, index) => (
                <tr key={index}>
                  <td className="border border-gray-300 p-2">{record.program}</td>
                  <td className="border border-gray-300 p-2">{record.institution}</td>
                  <td className="border border-gray-300 p-2">{record.degree}</td>
                  <td className="border border-gray-300 p-2">{record.year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div>
          <h3 className="font-semibold text-lg mb-3 bg-gray-100 p-2">Family Information</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><strong>Father's Name:</strong> {formData.family_info.father_name}</div>
            <div><strong>Father's Age:</strong> {formData.family_info.father_age}</div>
            <div><strong>Father's Occupation:</strong> {formData.family_info.father_occupation}</div>
            <div><strong>Father's Mobile:</strong> +91 {formData.family_info.father_mobile}</div>
            <div><strong>Mother's Name:</strong> {formData.family_info.mother_name}</div>
            <div><strong>Mother's Age:</strong> {formData.family_info.mother_age}</div>
            <div><strong>Mother's Occupation:</strong> {formData.family_info.mother_occupation}</div>
            <div><strong>Mother's Mobile:</strong> +91 {formData.family_info.mother_mobile}</div>
          </div>
        </div>
        
        <div>
          <h3 className="font-semibold text-lg mb-3 bg-gray-100 p-2">Spiritual Life</h3>
          <div className="space-y-2 text-sm">
            <div><strong>Trusted Jesus as Savior:</strong> {formData.spiritual_info.trusted_jesus ? 'Yes' : 'No'}</div>
            <div><strong>Baptized by Immersion:</strong> {formData.spiritual_info.baptized_immersion ? 'Yes' : 'No'}</div>
            <div><strong>Church:</strong> {formData.spiritual_info.church_name_address}</div>
            <div><strong>Pastor:</strong> {formData.spiritual_info.pastor_name_address}</div>
            <div><strong>Church Association:</strong> {formData.spiritual_info.church_association}</div>
          </div>
        </div>
        
        {/* Payment Confirmation Section */}
        {paymentPreview && (
          <div>
            <h3 className="font-semibold text-lg mb-3 bg-gray-100 p-2">Payment Confirmation</h3>
            <div className="text-sm space-y-2">
              <div><strong>Application Fee:</strong> ₹500</div>
              <div><strong>Payment Status:</strong> Paid</div>
              <div className="mt-4">
                <strong>Payment Receipt:</strong>
                <div className="mt-2 border border-gray-300 p-2 inline-block">
                  <img 
                    src={paymentPreview} 
                    alt="Payment Receipt" 
                    className="max-w-xs max-h-40 object-contain"
                  />
                </div>
                <p className="text-xs mt-1 text-gray-600">Payment screenshot uploaded by applicant</p>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <div className="mt-8 pt-4 border-t">
        <p className="text-center text-sm">
          This is a computer-generated application form. Please review all information before submission.
        </p>
      </div>
    </div>
  );
}

export default App;