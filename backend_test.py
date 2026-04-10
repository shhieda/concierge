#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Concierge AI
Tests all endpoints with proper authentication and error handling
"""

import requests
import sys
import json
from datetime import datetime, timedelta
import uuid

class ConciergeAPITester:
    def __init__(self, base_url="https://appointment-brain-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_credentials = {
            "email": "admin@concierge.ai",
            "password": "admin123"
        }

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        return success

    def make_request(self, method, endpoint, data=None, params=None, expect_status=200):
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=headers, params=params)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=headers)
            
            success = response.status_code == expect_status
            return success, response.json() if response.content else {}, response.status_code
            
        except Exception as e:
            return False, {"error": str(e)}, 0

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication Endpoints...")
        
        # Test login with correct credentials
        success, data, status = self.make_request(
            'POST', 'auth/login', 
            self.admin_credentials, 
            expect_status=200
        )
        self.log_test("Admin Login", success, f"Status: {status}")
        
        if not success:
            print("❌ Cannot proceed without authentication")
            return False
        
        # Test get current user
        success, data, status = self.make_request('GET', 'auth/me')
        self.log_test("Get Current User", success, f"Status: {status}")
        
        # Test refresh token
        success, data, status = self.make_request('POST', 'auth/refresh')
        self.log_test("Refresh Token", success, f"Status: {status}")
        
        return True

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoint"""
        print("\n📊 Testing Dashboard Stats...")
        
        success, data, status = self.make_request('GET', 'dashboard/stats')
        if success and isinstance(data, dict):
            required_keys = ['total_conversations', 'pending_handoffs', 'upcoming_appointments', 'active_conversations']
            has_all_keys = all(key in data for key in required_keys)
            self.log_test("Dashboard Stats Structure", has_all_keys, f"Missing keys: {[k for k in required_keys if k not in data]}")
        else:
            self.log_test("Dashboard Stats", False, f"Status: {status}")

    def test_settings_endpoints(self):
        """Test settings management"""
        print("\n⚙️ Testing Settings Endpoints...")
        
        # Get settings
        success, settings_data, status = self.make_request('GET', 'settings')
        self.log_test("Get Settings", success, f"Status: {status}")
        
        if success:
            # Update settings
            update_data = {
                "auto_reply_enabled": not settings_data.get("auto_reply_enabled", True),
                "business_name": "Test Business Updated"
            }
            success, data, status = self.make_request('PUT', 'settings', update_data)
            self.log_test("Update Settings", success, f"Status: {status}")

    def test_knowledge_base_endpoints(self):
        """Test knowledge base CRUD operations"""
        print("\n📚 Testing Knowledge Base Endpoints...")
        
        # Get knowledge base
        success, kb_data, status = self.make_request('GET', 'knowledge-base')
        self.log_test("Get Knowledge Base", success, f"Status: {status}")
        
        # Create new KB item
        new_item = {
            "question": "Test Question from API Test",
            "answer": "Test Answer from API Test",
            "category": "general"
        }
        success, created_item, status = self.make_request('POST', 'knowledge-base', new_item, expect_status=200)
        self.log_test("Create KB Item", success, f"Status: {status}")
        
        if success and 'id' in created_item:
            item_id = created_item['id']
            
            # Update KB item
            update_data = {
                "question": "Updated Test Question",
                "answer": "Updated Test Answer",
                "category": "services"
            }
            success, updated_item, status = self.make_request('PUT', f'knowledge-base/{item_id}', update_data)
            self.log_test("Update KB Item", success, f"Status: {status}")
            
            # Delete KB item
            success, data, status = self.make_request('DELETE', f'knowledge-base/{item_id}')
            self.log_test("Delete KB Item", success, f"Status: {status}")

    def test_conversations_endpoints(self):
        """Test conversations management"""
        print("\n💬 Testing Conversations Endpoints...")
        
        # Get conversations
        success, conversations, status = self.make_request('GET', 'conversations')
        self.log_test("Get Conversations", success, f"Status: {status}")
        
        if success and conversations:
            # Get specific conversation
            conv_id = conversations[0]['id']
            success, conv_detail, status = self.make_request('GET', f'conversations/{conv_id}')
            self.log_test("Get Conversation Detail", success, f"Status: {status}")
            
            # Send message
            message_data = {
                "conversation_id": conv_id,
                "content": "Test message from API test",
                "sender": "admin"
            }
            success, data, status = self.make_request('POST', f'conversations/{conv_id}/messages', message_data)
            self.log_test("Send Message", success, f"Status: {status}")
            
            # Toggle handoff
            success, data, status = self.make_request('PUT', f'conversations/{conv_id}/handoff', params={'needs_handoff': True})
            self.log_test("Toggle Handoff", success, f"Status: {status}")

    def test_appointments_endpoints(self):
        """Test appointments CRUD operations"""
        print("\n📅 Testing Appointments Endpoints...")
        
        # Get appointments
        success, appointments, status = self.make_request('GET', 'appointments')
        self.log_test("Get Appointments", success, f"Status: {status}")
        
        # Create new appointment
        future_date = (datetime.now() + timedelta(days=1)).isoformat()
        new_appointment = {
            "customer_name": "Test Customer API",
            "customer_phone": "+1234567999",
            "customer_email": "test@api.com",
            "channel": "manual",
            "service": "Consultation",
            "scheduled_at": future_date,
            "notes": "Created via API test"
        }
        success, created_apt, status = self.make_request('POST', 'appointments', new_appointment, expect_status=200)
        self.log_test("Create Appointment", success, f"Status: {status}")
        
        if success and 'id' in created_apt:
            apt_id = created_apt['id']
            
            # Update appointment status
            success, data, status = self.make_request('PUT', f'appointments/{apt_id}/status', params={'status': 'completed'})
            self.log_test("Update Appointment Status", success, f"Status: {status}")
            
            # Cancel appointment
            success, data, status = self.make_request('DELETE', f'appointments/{apt_id}')
            self.log_test("Cancel Appointment", success, f"Status: {status}")

    def test_webhook_endpoints(self):
        """Test mock webhook endpoints"""
        print("\n🔗 Testing Webhook Endpoints...")
        
        # Test WhatsApp webhook
        whatsapp_msg = {
            "phone": "+1234567888",
            "name": "Test User WhatsApp",
            "message": "Hello from WhatsApp test",
            "channel": "whatsapp"
        }
        success, data, status = self.make_request('POST', 'webhook/whatsapp', whatsapp_msg)
        self.log_test("WhatsApp Webhook", success, f"Status: {status}")
        
        # Test Instagram webhook
        instagram_msg = {
            "phone": "+1234567777",
            "name": "Test User Instagram",
            "message": "Hello from Instagram test",
            "channel": "instagram"
        }
        success, data, status = self.make_request('POST', 'webhook/instagram', instagram_msg)
        self.log_test("Instagram Webhook", success, f"Status: {status}")

    def test_calendar_endpoints(self):
        """Test mock calendar endpoints"""
        print("\n📆 Testing Calendar Endpoints...")
        
        # Get available slots
        success, data, status = self.make_request('GET', 'calendar/slots', params={'date': '2024-12-20'})
        self.log_test("Get Calendar Slots", success, f"Status: {status}")

    def test_logout(self):
        """Test logout functionality"""
        print("\n🚪 Testing Logout...")
        
        success, data, status = self.make_request('POST', 'auth/logout')
        self.log_test("Logout", success, f"Status: {status}")

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting Concierge AI Backend API Tests")
        print(f"🌐 Testing against: {self.base_url}")
        
        # Authentication is required for most endpoints
        if not self.test_auth_endpoints():
            return False
        
        # Test all other endpoints
        self.test_dashboard_stats()
        self.test_settings_endpoints()
        self.test_knowledge_base_endpoints()
        self.test_conversations_endpoints()
        self.test_appointments_endpoints()
        self.test_webhook_endpoints()
        self.test_calendar_endpoints()
        self.test_logout()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"   Tests Run: {self.tests_run}")
        print(f"   Tests Passed: {self.tests_passed}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = ConciergeAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())