import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Settings as SettingsIcon, 
  Building2, 
  Clock, 
  MapPin, 
  Phone,
  Save,
  Loader2,
  ToggleLeft,
  MessageSquare,
  Bot,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Settings = () => {
  const [settings, setSettings] = useState({
    auto_reply_enabled: true,
    business_name: '',
    business_hours: '',
    business_location: '',
    business_phone: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testingAI, setTestingAI] = useState(false);
  const [aiTestResult, setAiTestResult] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/settings`, { withCredentials: true });
      setSettings(data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await axios.put(
        `${API_URL}/api/settings`,
        settings,
        { withCredentials: true }
      );
      setSaved(true);
      toast.success('Settings saved successfully');
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const testAIConnection = async () => {
    setTestingAI(true);
    setAiTestResult(null);
    
    try {
      const { data } = await axios.post(
        `${API_URL}/api/webhook/whatsapp`,
        {
          phone: '+1000000000',
          name: 'AI Test',
          message: 'What are your business hours?',
          channel: 'whatsapp'
        },
        { withCredentials: true }
      );
      
      setAiTestResult({
        success: true,
        response: data.response
      });
      toast.success('AI connection test successful');
    } catch (error) {
      console.error('AI test error:', error);
      setAiTestResult({
        success: false,
        error: error.message
      });
      toast.error('AI connection test failed');
    } finally {
      setTestingAI(false);
    }
  };

  const handleChange = (field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-pulse-soft text-zinc-500">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-zinc-50 font-['Outfit']">Settings</h1>
        <p className="text-sm text-zinc-500 mt-1">Configure your business concierge settings</p>
      </div>

      {/* Auto-reply Section */}
      <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h3 className="text-base font-medium text-zinc-100 font-['Outfit']">AI Auto-Reply</h3>
              <p className="text-sm text-zinc-500 mt-1">
                When enabled, the AI will automatically respond to incoming messages using your knowledge base.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={settings.auto_reply_enabled}
              onCheckedChange={(checked) => handleChange('auto_reply_enabled', checked)}
              data-testid="settings-auto-reply-toggle"
            />
            <span className={`text-xs px-2 py-0.5 rounded-full ${settings.auto_reply_enabled ? 'badge-success' : 'badge-warning'}`}>
              {settings.auto_reply_enabled ? 'ON' : 'OFF'}
            </span>
          </div>
        </div>
      </div>

      {/* Business Information */}
      <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-base font-medium text-zinc-100 font-['Outfit']">Business Information</h3>
            <p className="text-sm text-zinc-500">This information is used by the AI to answer customer questions</p>
          </div>
        </div>

        <div className="grid gap-5">
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-zinc-500" />
              Business Name
            </Label>
            <Input
              value={settings.business_name}
              onChange={(e) => handleChange('business_name', e.target.value)}
              placeholder="My Business"
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
              data-testid="settings-business-name"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-zinc-500" />
              Business Hours
            </Label>
            <Input
              value={settings.business_hours}
              onChange={(e) => handleChange('business_hours', e.target.value)}
              placeholder="Mon-Fri 9AM-6PM"
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
              data-testid="settings-business-hours"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-zinc-500" />
              Location
            </Label>
            <Input
              value={settings.business_location}
              onChange={(e) => handleChange('business_location', e.target.value)}
              placeholder="123 Main Street, City"
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
              data-testid="settings-business-location"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm flex items-center gap-2">
              <Phone className="w-4 h-4 text-zinc-500" />
              Phone Number
            </Label>
            <Input
              value={settings.business_phone}
              onChange={(e) => handleChange('business_phone', e.target.value)}
              placeholder="+1234567890"
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
              data-testid="settings-business-phone"
            />
          </div>
        </div>
      </div>

      {/* Integration Status */}
      <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
            <SettingsIcon className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-base font-medium text-zinc-100 font-['Outfit']">Integration Status</h3>
            <p className="text-sm text-zinc-500">Current status of connected services</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-zinc-800/50">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-[#25D366]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              <span className="text-sm text-zinc-300">WhatsApp (Twilio)</span>
            </div>
            <span className="text-xs badge-warning px-2 py-0.5 rounded-full">Mock Mode</span>
          </div>
          
          <div className="flex items-center justify-between py-2 border-b border-zinc-800/50">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-[#E1306C]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
              </svg>
              <span className="text-sm text-zinc-300">Instagram (Meta API)</span>
            </div>
            <span className="text-xs badge-warning px-2 py-0.5 rounded-full">Mock Mode</span>
          </div>
          
          <div className="flex items-center justify-between py-2 border-b border-zinc-800/50">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 002 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm-8 4H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"/>
              </svg>
              <span className="text-sm text-zinc-300">Google Calendar</span>
            </div>
            <span className="text-xs badge-warning px-2 py-0.5 rounded-full">Mock Mode</span>
          </div>
          
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-violet-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              </svg>
              <span className="text-sm text-zinc-300">Claude AI (Anthropic)</span>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded-full ${aiTestResult?.success ? 'badge-success' : aiTestResult?.success === false ? 'badge-error' : 'badge-warning'}`}>
              {aiTestResult?.success ? 'Connected' : aiTestResult?.success === false ? 'Not Connected' : 'Not Tested'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Button
            onClick={testAIConnection}
            disabled={testingAI}
            variant="outline"
            size="sm"
            className="border-violet-500/20 text-violet-400 hover:bg-violet-500/10"
            data-testid="test-ai-button"
          >
            {testingAI ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <Bot className="w-4 h-4 mr-2" />
                Test AI Connection
              </>
            )}
          </Button>
          
          {aiTestResult && (
            <div className={`flex items-center gap-2 text-sm ${aiTestResult.success ? 'text-emerald-400' : 'text-red-400'}`}>
              {aiTestResult.success ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              {aiTestResult.success ? 'AI responding correctly' : aiTestResult.error || 'Connection failed'}
            </div>
          )}
        </div>
        
        {aiTestResult?.success && (
          <div className="mt-3 p-3 bg-zinc-900/50 rounded-lg border border-zinc-800 animate-fadeIn">
            <p className="text-xs text-zinc-500 mb-1">AI Response Preview:</p>
            <p className="text-sm text-zinc-300">{aiTestResult.response}</p>
          </div>
        )}

        <p className="text-xs text-zinc-600 mt-4">
          Note: WhatsApp, Instagram, and Google Calendar are running in mock mode. 
          Connect real API credentials in production.
        </p>
      </div>

      {/* Save Button */}
      <div className="flex items-center justify-end gap-3">
        {saved && (
          <span className="text-sm text-emerald-400 animate-fadeIn">Settings saved!</span>
        )}
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-violet-600 hover:bg-violet-500"
          data-testid="save-settings-button"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default Settings;
